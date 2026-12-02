import { useEffect, useRef, useState } from 'react';
import { startClock } from './clock.js';
import { newGame, nextAutoSkill, rebirth, tick, updateUnlocks } from './engine.js';
import { exportSave, importSave, LEGACY_KEY, readStoredSave, SAVE_KEY, writeStoredSave } from './save.js';

const storage = {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
    removeItem: (key) => window.localStorage.removeItem(key),
};

export const defaultAutomation = { autoPromote: false, autoLearn: false, skippedSkills: [] };
const conflictError = 'The save changed in another tab. Reload this page before saving again.';

export function useGame() {
    const [initial] = useState(() => readStoredSave(storage));
    const [state, setState] = useState(() => updateUnlocks(initial.state));
    const [automation, setAutomation] = useState(defaultAutomation);
    const [saveError, setSaveError] = useState(initial.error);
    const latest = useRef(state);
    const options = useRef(automation);
    const autoSkill = useRef(undefined);
    const stored = useRef(initial.saved);
    const persisted = useRef(initial.saved === null ? null : state);
    const blocked = useRef(Boolean(initial.error));

    function replace(next) {
        if (next === latest.current) return;
        latest.current = next;
        setState(next);
    }

    function save(next, allowRecovery = false) {
        try {
            if (storage.getItem(SAVE_KEY) !== stored.current) throw new Error(conflictError);
            if (blocked.current && !allowRecovery) return;
            stored.current = writeStoredSave(storage, next);
            persisted.current = next;
            blocked.current = false;
            setSaveError(undefined);
        } catch (error) {
            setSaveError('Progress could not be saved. ' + error.message);
            if (allowRecovery) throw error;
        }
    }

    useEffect(() => {
        function runTick() {
            const previous = latest.current;
            const { autoPromote, autoLearn } = options.current;
            if (previous.paused && !autoPromote && !autoLearn) return;
            replace(tick(previous, { autoPromote, autoLearn, autoSkill: autoSkill.current }));
        }

        function autosave() {
            if (blocked.current || latest.current === persisted.current) return;
            save(latest.current);
        }

        if (initial.migrated) autosave();
        runTick();
        const stop = startClock(runTick, () => {
            autoSkill.current = nextAutoSkill(latest.current, options.current.skippedSkills);
        });
        const timer = setInterval(autosave, 3000);
        window.addEventListener('pagehide', autosave);
        return () => {
            stop();
            clearInterval(timer);
            window.removeEventListener('pagehide', autosave);
        };
    }, [initial.migrated]);

    function configure(patch) {
        options.current = { ...options.current, ...patch };
        setAutomation(options.current);
    }

    return {
        state,
        automation,
        saveError,
        configure,
        selectJob: (id) => replace({ ...latest.current, currentJob: id }),
        selectSkill: (id) => replace({ ...latest.current, currentSkill: id }),
        selectProperty: (id) => replace({ ...latest.current, currentProperty: id }),
        togglePause: () => replace({ ...latest.current, paused: !latest.current.paused }),
        toggleWarp: () => replace({ ...latest.current, timeWarpingEnabled: !latest.current.timeWarpingEnabled }),
        toggleMisc(id) {
            const list = latest.current.currentMisc;
            const next = list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
            replace({ ...latest.current, currentMisc: next });
        },
        skipSkill(id, skip) {
            const list = options.current.skippedSkills;
            configure({ skippedSkills: skip ? [...list, id] : list.filter((item) => item !== id) });
        },
        rebirth(embraceEvil) {
            replace(rebirth(latest.current, embraceEvil));
        },
        exportProgress: () => exportSave(latest.current),
        importProgress(text) {
            const next = updateUnlocks(importSave(text));
            save(next, true);
            replace(next);
            autoSkill.current = undefined;
            configure(defaultAutomation);
        },
        reset() {
            try {
                if (storage.getItem(SAVE_KEY) !== stored.current) throw new Error(conflictError);
                const next = updateUnlocks(newGame());
                save(next, true);
                replace(next);
                autoSkill.current = undefined;
                configure(defaultAutomation);
                storage.removeItem(LEGACY_KEY);
            } catch (error) {
                setSaveError('Progress could not be reset. ' + error.message);
            }
        },
    };
}
