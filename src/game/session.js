import { createClock, startBrowserClock } from './clock.js';
import { lifespan, newGame, nextAutoSkill, rebirth, tick, TICK_MS, updateUnlocks } from './engine.js';
import { exportSave, importSave } from './save.js';
import { openSave } from './storage.js';

const defaultAutomation = { autoPromote: false, autoLearn: false, skippedSkills: [] };
const ticksPerSecond = 1000 / TICK_MS;

export function createGameSession(storage, now = () => performance.now()) {
    const saves = openSave(storage);
    const { initial } = saves;
    const listeners = new Set();
    let snapshot = {
        state: updateUnlocks(initial.state ?? newGame()),
        automation: defaultAutomation,
        saveError: initial.error && 'The browser save could not be loaded. ' + initial.error,
    };
    let autoSkill;
    let ticksToScan = ticksPerSecond;

    function publish(patch) {
        if (Object.entries(patch).every(([key, value]) => snapshot[key] === value)) return;
        snapshot = { ...snapshot, ...patch };
        for (const listener of listeners) listener();
    }

    function advance(ticks) {
        const { automation } = snapshot;
        let state = snapshot.state;
        while (ticks > 0) {
            if (!automation.autoPromote && !automation.autoLearn && (state.paused || state.days === lifespan(state))) {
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

    function change(update) {
        clock.sync();
        publish({ state: update(snapshot.state) });
    }

    function configure(patch) {
        clock.sync();
        publish({ automation: { ...snapshot.automation, ...patch } });
    }

    function persist() {
        try {
            if (saves.autosave(snapshot.state)) publish({ saveError: undefined });
        } catch (error) {
            publish({ saveError: 'Progress could not be saved. ' + error.message });
        }
    }

    function replaceProgress(progress) {
        const state = updateUnlocks(progress);
        saves.replace(state);
        clock.reset();
        autoSkill = undefined;
        ticksToScan = ticksPerSecond;
        publish({ state, automation: defaultAutomation, saveError: undefined });
    }

    return {
        getSnapshot: () => snapshot,
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        start() {
            if (initial.source === 'legacy') persist();
            return startBrowserClock(clock, persist, now);
        },
        configure,
        selectJob: (id) => change((state) => ({ ...state, currentJob: id })),
        selectSkill: (id) => change((state) => ({ ...state, currentSkill: id })),
        selectProperty: (id) => change((state) => ({ ...state, currentProperty: id })),
        togglePause: () => change((state) => ({ ...state, paused: !state.paused })),
        toggleWarp: () => change((state) => ({ ...state, timeWarpingEnabled: !state.timeWarpingEnabled })),
        toggleMisc: (id) => change((state) => ({
            ...state,
            currentMisc: state.currentMisc.includes(id)
                ? state.currentMisc.filter((item) => item !== id)
                : [...state.currentMisc, id],
        })),
        skipSkill(id, skip) {
            const { skippedSkills } = snapshot.automation;
            configure({ skippedSkills: skip ? [...skippedSkills, id] : skippedSkills.filter((item) => item !== id) });
        },
        rebirth: (embraceEvil) => change((state) => rebirth(state, embraceEvil)),
        exportProgress() {
            clock.sync();
            return exportSave(snapshot.state);
        },
        importProgress: (text) => replaceProgress(importSave(text)),
        reset() {
            try {
                replaceProgress(newGame());
                saves.removeLegacy();
            } catch (error) {
                publish({ saveError: 'Progress could not be reset. ' + error.message });
                return false;
            }
            return true;
        },
    };
}
