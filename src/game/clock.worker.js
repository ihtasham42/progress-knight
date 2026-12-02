import { TICK_MS } from './engine.js';

setInterval(() => postMessage('tick'), TICK_MS);
setInterval(() => postMessage('autoSkill'), 1000);
