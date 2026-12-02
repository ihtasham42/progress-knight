import { requirementIds, type JobId, type MiscId, type PropertyId, type RequirementId, type SkillId } from './catalog.ts';
import { createClock, startBrowserClock } from './clock.ts';
import { lifespan, nextAutoSkill, rebirth, tick, TICK_MS, updateUnlocks } from './engine.ts';
import { newGame, type GameState } from './state.ts';
import { exportSave, importSave } from './save.ts';
import { openSave, type SaveStorage } from './storage.ts';

interface Automation {
    autoPromote: boolean;
    autoLearn: boolean;
    skippedSkills: readonly SkillId[];
}

interface SessionSnapshot {
    state: GameState;
    automation: Automation;
    saveError: string | undefined;
    lifeRevision: number;
    unseenUnlocks: readonly RequirementId[];
}

const defaultAutomation: Automation = { autoPromote: false, autoLearn: false, skippedSkills: [] };
const ticksPerSecond = 1000 / TICK_MS;

export function createGameSession(storage: SaveStorage, now = () => performance.now()) {
    const saves = openSave(storage);
    const { initial } = saves;
    const listeners = new Set<() => void>();
    let snapshot: SessionSnapshot = {
        state: updateUnlocks(initial.state ?? newGame()),
        automation: defaultAutomation,
        saveError: initial.error && 'The browser save could not be loaded. ' + initial.error,
        lifeRevision: 0,
        unseenUnlocks: [],
    };
    let autoSkill: SkillId | undefined;
    let ticksToScan = ticksPerSecond;

    function publish(patch: Partial<SessionSnapshot>) {
        const next = { ...snapshot, ...patch };
        if (patch.unseenUnlocks === undefined && next.state.unlocked !== snapshot.state.unlocked) {
            const unlocked = next.state.unlocked;
            next.unseenUnlocks = [
                ...snapshot.unseenUnlocks.filter((id) => unlocked[id]),
                ...requirementIds.filter((id) => unlocked[id] && !snapshot.state.unlocked[id]),
            ];
        }
        if (next.state === snapshot.state && next.automation === snapshot.automation && next.saveError === snapshot.saveError &&
            next.lifeRevision === snapshot.lifeRevision && next.unseenUnlocks === snapshot.unseenUnlocks) return;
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

    function persist() {
        try {
            if (saves.autosave(snapshot.state)) publish({ saveError: undefined });
        } catch (error) {
            publish({ saveError: 'Progress could not be saved. ' + (error instanceof Error ? error.message : String(error)) });
        }
    }

    function replaceProgress(progress: GameState) {
        const state = updateUnlocks(progress);
        saves.replace(state);
        clock.reset();
        autoSkill = undefined;
        ticksToScan = ticksPerSecond;
        publish({ state, automation: defaultAutomation, saveError: undefined, lifeRevision: snapshot.lifeRevision + 1, unseenUnlocks: [] });
    }

    return {
        getSnapshot: () => snapshot,
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        start() {
            if (initial.source === 'upgrade') persist();
            return startBrowserClock(clock, persist, now);
        },
        configure,
        acknowledgeUnlocks(ids: ReadonlySet<RequirementId>) {
            publish({ unseenUnlocks: snapshot.unseenUnlocks.filter((id) => !ids.has(id)) });
        },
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
            if (state !== snapshot.state) publish({ state, lifeRevision: snapshot.lifeRevision + 1 });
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
            } catch (error) {
                publish({ saveError: 'Progress could not be reset. ' + (error instanceof Error ? error.message : String(error)) });
                return false;
            }
            return true;
        },
    };
}
