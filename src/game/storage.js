import { deserializeSave, serializeSave } from './save.js';

export const SAVE_KEY = 'progressKnight.save';
export const LEGACY_KEY = 'gameDataSave';

export function openSave(storage) {
    let originalText;
    let persisted;
    let initial = { source: 'empty' };

    try {
        originalText = storage.getItem(SAVE_KEY);
        if (originalText !== null) {
            persisted = deserializeSave(originalText);
            initial = { source: 'current', state: persisted };
        } else {
            const legacy = storage.getItem(LEGACY_KEY);
            if (legacy !== null) initial = { source: 'legacy', state: deserializeSave(legacy) };
        }
    } catch (error) {
        initial = { source: 'unreadable', error: error.message };
    }

    let needsRecovery = initial.source === 'unreadable';

    function commit(state) {
        const storedText = storage.getItem(SAVE_KEY);
        if (storedText !== originalText && !(needsRecovery && originalText === undefined && storedText === null)) {
            throw new Error('The save changed in another tab. Reload this page before saving again.');
        }

        const text = serializeSave(state);
        if (text !== storedText) storage.setItem(SAVE_KEY, text);
        originalText = text;
        persisted = state;
        needsRecovery = false;
    }

    return {
        initial,
        autosave(state) {
            if (needsRecovery) return false;
            if (state !== persisted) commit(state);
            return true;
        },
        replace: commit,
        removeLegacy() {
            storage.removeItem(LEGACY_KEY);
        },
    };
}
