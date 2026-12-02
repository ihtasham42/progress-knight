import { TICK_MS } from './engine.js';

export function startClock(tick, updateAutoSkill) {
    function fallback() {
        const tickId = setInterval(tick, TICK_MS);
        const skillId = setInterval(updateAutoSkill, 1000);
        return () => {
            clearInterval(tickId);
            clearInterval(skillId);
        };
    }

    if (typeof Worker === 'undefined') return fallback();
    let worker;
    try {
        worker = new Worker(new URL('./clock.worker.js', import.meta.url), { type: 'module' });
    } catch {
        return fallback();
    }

    let stop = () => worker.terminate();
    worker.onmessage = ({ data }) => {
        if (data === 'tick') tick();
        if (data === 'autoSkill') updateAutoSkill();
    };
    worker.onerror = () => {
        worker.terminate();
        stop = fallback();
    };
    return () => stop();
}
