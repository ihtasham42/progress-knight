import { useEffect, useState, useSyncExternalStore } from 'react';
import { createGameSession } from './session.ts';
import type { SaveStorage } from './storage.ts';

const browserStorage: SaveStorage = {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
    removeItem: (key) => window.localStorage.removeItem(key),
};

export function useGame() {
    const [session] = useState(() => createGameSession(browserStorage));
    const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
    useEffect(session.start, [session]);
    return { ...session, ...snapshot };
}

export type GameView = ReturnType<typeof useGame>;
