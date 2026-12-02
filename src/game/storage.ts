import type { GameState } from './state.ts';
import { deserializeSave, readSave, serializeSave } from './save.ts';

export const SAVE_KEY = 'progressKnight.save';
export const LEGACY_KEY = 'gameDataSave';

export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

type LoadedSave =
    | { source: 'current' | 'upgrade'; state: GameState; error?: never }
    | { source: 'empty'; state?: never; error?: never }
    | { source: 'unreadable'; state?: never; error: string };

export function openSave(storage: SaveStorage) {
    let originalText: string | null | undefined;
    let persisted: GameState | undefined;
    let initial: LoadedSave = { source: 'empty' };

    try {
        originalText = storage.getItem(SAVE_KEY);
        if (originalText !== null) {
            const { state, needsUpgrade } = readSave(originalText);
            if (!needsUpgrade) persisted = state;
            initial = { source: needsUpgrade ? 'upgrade' : 'current', state };
        } else {
            const legacy = storage.getItem(LEGACY_KEY);
            if (legacy !== null) initial = { source: 'upgrade', state: deserializeSave(legacy) };
        }
    } catch (error) {
        initial = { source: 'unreadable', error: error instanceof Error ? error.message : String(error) };
    }

    let needsRecovery = initial.source === 'unreadable';

    function commit(state: GameState) {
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
        autosave(state: GameState) {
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
