import { TICK_MS } from './engine.ts';

export function createClock(advance: (ticks: number) => void, now = () => performance.now()) {
    let lastTick = now();

    return {
        sync() {
            const ticks = Math.floor((now() - lastTick) / TICK_MS);
            if (ticks < 1) return;
            lastTick += ticks * TICK_MS;
            advance(ticks);
        },
        reset() {
            lastTick = now();
        },
    };
}

const autosaveMs = 3000;
const foregroundRefreshMs = 500;

export function startBrowserClock(clock: ReturnType<typeof createClock>, save: () => void, now: () => number) {
    let timer: number | undefined;
    let nextSave = now() + autosaveMs;
    let suspended = false;
    clock.reset();

    function wake(saveNow = false) {
        clock.sync();
        if (saveNow || now() >= nextSave) {
            save();
            nextSave = now() + autosaveMs;
        }
    }

    function schedule() {
        timer = window.setTimeout(() => {
            wake();
            schedule();
        }, document.hidden ? 1000 : foregroundRefreshMs);
    }

    function onVisibilityChange() {
        if (suspended) return;
        clearTimeout(timer);
        wake(true);
        schedule();
    }

    function onPageHide() {
        suspended = true;
        clearTimeout(timer);
        wake(true);
    }

    function onPageShow() {
        // A restored page resumes from its saved session time.
        if (!suspended) return;
        suspended = false;
        clock.reset();
        nextSave = now() + autosaveMs;
        schedule();
    }

    schedule();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);

    return () => {
        clearTimeout(timer);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('pagehide', onPageHide);
        window.removeEventListener('pageshow', onPageShow);
    };
}
