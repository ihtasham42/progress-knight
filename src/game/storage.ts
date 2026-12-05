import type { GameState } from './state.ts';
import { deserializeSave, readSave, serializeSave } from './save.ts';

export const SAVE_KEY = 'progressKnight.save';
export const LEGACY_KEY = 'gameDataSave';

export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

type LoadedSave =
    | { source: 'current' | 'upgrade'; state: GameState; error?: never; recovered?: boolean }
    | { source: 'empty'; state?: never; error?: never; recovered?: never }
    | { source: 'unreadable'; state?: never; error: string; recovered?: never };

export interface LegacyUpdate {
    state: GameState;
    text: string;
}

function fingerprint(text: string) {
    let hash = 0x811c9dc5;
    for (let index = 0; index < text.length; index++) {
        hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
    }
    return text.length + '-' + (hash >>> 0).toString(16);
}

export function openSave(storage: SaveStorage) {
    let originalText: string | null | undefined;
    let persisted: GameState | undefined;
    let legacyFingerprint: string | undefined;
    let unreadableText: string | undefined;
    let initial: LoadedSave = { source: 'empty' };

    try {
        originalText = storage.getItem(SAVE_KEY);
        if (originalText !== null) {
            try {
                const { state, needsUpgrade, legacyFingerprint: savedFingerprint } = readSave(originalText);
                legacyFingerprint = savedFingerprint;
                if (!needsUpgrade) persisted = state;
                initial = { source: needsUpgrade ? 'upgrade' : 'current', state };
            } catch (error) {
                unreadableText = originalText;
                initial = { source: 'unreadable', error: error instanceof Error ? error.message : String(error) };
            }
        }
        if (originalText === null || unreadableText !== undefined) {
            const legacy = storage.getItem(LEGACY_KEY);
            if (legacy !== null) {
                const state = deserializeSave(legacy);
                legacyFingerprint = fingerprint(legacy);
                initial = { source: 'upgrade', state, recovered: unreadableText !== undefined };
            }
        }
    } catch (error) {
        if (initial.source !== 'unreadable') {
            initial = { source: 'unreadable', error: error instanceof Error ? error.message : String(error) };
        }
    }

    let needsRecovery = initial.source === 'unreadable';
    let checkedLegacyText: string | null | undefined;
    let legacyUpdate: LegacyUpdate | undefined;

    function getLegacyUpdate() {
        const text = storage.getItem(LEGACY_KEY);
        if (text === checkedLegacyText) return legacyUpdate;
        checkedLegacyText = text;
        legacyUpdate = undefined;
        if (text !== null && fingerprint(text) !== legacyFingerprint) {
            try {
                legacyUpdate = { state: deserializeSave(text), text };
            } catch {
                // A classic save that cannot be read is unavailable for recovery.
            }
        }
        return legacyUpdate;
    }

    function backUp(text: string) {
        storage.setItem(SAVE_KEY + '.backup.' + fingerprint(text), text);
    }

    function commit(state: GameState, nextFingerprint = legacyFingerprint, previousProgress?: GameState) {
        const storedText = storage.getItem(SAVE_KEY);
        if (storedText !== originalText && !(needsRecovery && originalText === undefined && storedText === null)) {
            throw new Error('The save changed in another tab. Reload this page before saving again.');
        }

        const text = serializeSave(state, nextFingerprint);
        if (text !== storedText) {
            if (unreadableText !== undefined) backUp(unreadableText);
            if (previousProgress) backUp(serializeSave(previousProgress, legacyFingerprint));
            storage.setItem(SAVE_KEY, text);
        }
        originalText = text;
        persisted = state;
        legacyFingerprint = nextFingerprint;
        unreadableText = undefined;
        needsRecovery = false;
    }

    return {
        initial,
        getLegacyUpdate,
        autosave(state: GameState) {
            if (needsRecovery) return false;
            if (state !== persisted) commit(state);
            return true;
        },
        replace(state: GameState) {
            commit(state);
        },
        resolveLegacyUpdate(update: LegacyUpdate, state: GameState, previousProgress?: GameState) {
            if (getLegacyUpdate() !== update) {
                throw new Error('The classic save changed again. Close the classic game tab and review the latest save.');
            }
            commit(state, fingerprint(update.text), previousProgress);
            checkedLegacyText = undefined;
            legacyUpdate = undefined;
        },
        removeLegacy() {
            storage.removeItem(LEGACY_KEY);
        },
    };
}
