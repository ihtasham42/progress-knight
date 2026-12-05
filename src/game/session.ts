import type { JobId, MiscId, PropertyId, SkillId } from './catalog.ts';
import { createClock, startBrowserClock } from './clock.ts';
import { lifespan, meetsRequirement, nextAutoSkill, rebirth, tick, TICK_MS, updateUnlocks } from './engine.ts';
import { newGame, type GameState } from './state.ts';
import { exportSave, importSave } from './save.ts';
import { openSave, type LegacyUpdate, type SaveStorage } from './storage.ts';

interface Automation {
    autoPromote: boolean;
    autoLearn: boolean;
    skippedSkills: readonly SkillId[];
}

interface SessionSnapshot {
    state: GameState;
    automation: Automation;
    saveError: string | undefined;
    saveNotice: string | undefined;
    legacyUpdate: LegacyUpdate | undefined;
    lifeRevision: number;
}

const defaultAutomation: Automation = { autoPromote: false, autoLearn: false, skippedSkills: [] };
const ticksPerSecond = 1000 / TICK_MS;

function prepareProgress(progress: GameState): GameState {
    const state = updateUnlocks(progress);
    return meetsRequirement(state, state.life.skill)
        ? state
        : { ...state, life: { ...state.life, skill: 'Concentration' } };
}

export function createGameSession(storage: SaveStorage, now = () => performance.now()) {
    const saves = openSave(storage);
    const { initial } = saves;
    const listeners = new Set<() => void>();
    let snapshot: SessionSnapshot = {
        state: prepareProgress(initial.state ?? newGame()),
        automation: defaultAutomation,
        saveError: initial.error && 'The browser save could not be loaded. ' + initial.error,
        saveNotice: initial.recovered ? 'Loaded your classic save because the current browser save could not be read.' : undefined,
        legacyUpdate: undefined,
        lifeRevision: 0,
    };
    let autoSkill: SkillId | undefined;
    let ticksToScan = ticksPerSecond;

    function publish(patch: Partial<SessionSnapshot>) {
        const next = { ...snapshot, ...patch };
        if (next.state === snapshot.state && next.automation === snapshot.automation && next.saveError === snapshot.saveError &&
            next.saveNotice === snapshot.saveNotice && next.legacyUpdate === snapshot.legacyUpdate &&
            next.lifeRevision === snapshot.lifeRevision) return;
        snapshot = next;
        for (const listener of listeners) listener();
    }

    function advance(ticks: number) {
        const { automation } = snapshot;
        let state = snapshot.state;
        while (ticks > 0) {
            if (!automation.autoPromote && !automation.autoLearn && (state.settings.paused || state.life.days === lifespan(state))) {
                if (ticks >= ticksToScan) {
                    autoSkill = nextAutoSkill(state, automation.skippedSkills);
                    ticksToScan = ticksPerSecond - (ticks - ticksToScan) % ticksPerSecond;
                } else {
                    ticksToScan -= ticks;
                }
                break;
            }

            state = tick(state, { autoPromote: automation.autoPromote, autoLearn: automation.autoLearn, autoSkill });
            ticks--;
            ticksToScan--;
            if (ticksToScan === 0) {
                autoSkill = nextAutoSkill(state, automation.skippedSkills);
                ticksToScan = ticksPerSecond;
            }
        }
        publish({ state });
    }

    const clock = createClock(advance, now);

    function change(update: (state: GameState) => GameState) {
        clock.sync();
        publish({ state: update(snapshot.state) });
    }

    function configure(patch: Partial<Automation>) {
        clock.sync();
        publish({ automation: { ...snapshot.automation, ...patch } });
    }

    function persist(shouldSave = true) {
        try {
            const legacyUpdate = saves.getLegacyUpdate();
            const saved = shouldSave && saves.autosave(snapshot.state);
            publish({ legacyUpdate, saveError: saved ? undefined : snapshot.saveError });
        } catch (error) {
            publish({ saveError: 'Progress could not be saved. ' + (error instanceof Error ? error.message : String(error)) });
        }
    }

    function resetSession(state: GameState) {
        clock.reset();
        autoSkill = undefined;
        ticksToScan = ticksPerSecond;
        publish({ state, automation: defaultAutomation, saveError: undefined, lifeRevision: snapshot.lifeRevision + 1 });
    }

    function replaceProgress(progress: GameState) {
        const state = prepareProgress(progress);
        saves.replace(state);
        resetSession(state);
    }

    return {
        getSnapshot: () => snapshot,
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        start() {
            persist(initial.source === 'upgrade');
            return startBrowserClock(clock, () => persist(), now);
        },
        configure,
        selectJob: (id: JobId) => change((state) => ({ ...state, life: { ...state.life, job: id } })),
        selectSkill: (id: SkillId) => change((state) => ({ ...state, life: { ...state.life, skill: id } })),
        selectProperty: (id: PropertyId) => change((state) => ({ ...state, life: { ...state.life, property: id } })),
        togglePause: () => change((state) => ({ ...state, settings: { ...state.settings, paused: !state.settings.paused } })),
        toggleWarp: () => change((state) => ({ ...state, settings: { ...state.settings, timeWarp: !state.settings.timeWarp } })),
        toggleMisc: (id: MiscId) => change((state) => ({
            ...state,
            life: {
                ...state.life,
                items: state.life.items.includes(id)
                    ? state.life.items.filter((item) => item !== id)
                    : [...state.life.items, id],
            },
        })),
        skipSkill(id: SkillId, skip: boolean) {
            const { skippedSkills } = snapshot.automation;
            configure({ skippedSkills: skip ? [...skippedSkills, id] : skippedSkills.filter((item) => item !== id) });
        },
        rebirth(embraceEvil: boolean) {
            clock.sync();
            const state = rebirth(snapshot.state, embraceEvil);
            if (state === snapshot.state) return;
            autoSkill = undefined;
            ticksToScan = ticksPerSecond;
            publish({ state, lifeRevision: snapshot.lifeRevision + 1 });
        },
        resolveLegacyUpdate(useClassicSave: boolean) {
            const { legacyUpdate } = snapshot;
            if (!legacyUpdate) return false;
            try {
                clock.sync();
                const current = snapshot.state;
                const state = useClassicSave ? prepareProgress(legacyUpdate.state) : current;
                saves.resolveLegacyUpdate(legacyUpdate, state, useClassicSave ? current : undefined);
                if (useClassicSave) resetSession(state);
                publish({ legacyUpdate: undefined, saveError: undefined, saveNotice: useClassicSave ? 'Classic save restored.' : undefined });
                return true;
            } catch (error) {
                persist(false);
                publish({ saveError: 'The save choice could not be applied. ' + (error instanceof Error ? error.message : String(error)) });
                return false;
            }
        },
        exportProgress() {
            clock.sync();
            return exportSave(snapshot.state);
        },
        importProgress: (text: string) => replaceProgress(importSave(text)),
        reset() {
            try {
                replaceProgress(newGame());
                saves.removeLegacy();
                publish({ legacyUpdate: undefined, saveNotice: undefined });
            } catch (error) {
                publish({ saveError: 'Progress could not be reset. ' + (error instanceof Error ? error.message : String(error)) });
                return false;
            }
            return true;
        },
    };
}
