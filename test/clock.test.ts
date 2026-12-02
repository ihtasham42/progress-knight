import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClock } from '../src/game/clock.ts';
import { nextAutoSkill, tick, updateUnlocks, xpRequired } from '../src/game/engine.ts';
import { newGame } from '../src/game/state.ts';
import { exportSave, importSave, serializeSave } from '../src/game/save.ts';
import { createGameSession } from '../src/game/session.ts';
import { SAVE_KEY } from '../src/game/storage.ts';

function fixture(state = newGame()) {
    let time = 0;
    const data = new Map([[SAVE_KEY, serializeSave(state)]]);
    const game = createGameSession({
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => { data.set(key, value); },
        removeItem: (key) => { data.delete(key); },
    }, () => time);
    return {
        game,
        elapse: (ms: number) => { time += ms; },
        progress: () => importSave(game.exportProgress()),
    };
}

test('the elapsed clock consumes complete ticks once and starts fresh after page restoration', () => {
    let time = 0;
    const batches: number[] = [];
    const clock = createClock((ticks) => batches.push(ticks), () => time);
    time = 49;
    clock.sync();
    time = 75;
    clock.sync();
    time = 175;
    clock.sync();
    clock.sync();
    assert.deepEqual(batches, [1, 2]);

    time = 50000;
    clock.reset();
    clock.sync();
    time += 50;
    clock.sync();
    assert.deepEqual(batches, [1, 2, 1]);
});

test('a throttled tab runs the same ticks and automation decisions when it wakes', () => {
    const startingState = newGame();
    startingState.life.days = 365 * 20;
    startingState.life.training.Beggar = { level: 10, xp: 0 };
    const { game, elapse, progress } = fixture(startingState);
    game.configure({ autoPromote: true, autoLearn: true, skippedSkills: ['Concentration'] });
    elapse(7750);

    let expected = updateUnlocks(startingState);
    let autoSkill;
    for (let step = 1; step <= 155; step++) {
        expected = tick(expected, { autoPromote: true, autoLearn: true, autoSkill });
        if (step % 20 === 0) autoSkill = nextAutoSkill(expected, ['Concentration']);
    }
    assert.deepEqual(progress(), expected);
    assert.deepEqual(progress(), expected);
});

test('elapsed progress uses the settings that were active before pause and resume', () => {
    const { game, elapse, progress } = fixture();
    elapse(1000);
    game.togglePause();
    const paused = progress();
    assert.equal(paused.settings.paused, true);
    assert(paused.life.days > 365 * 14);
    elapse(60000);
    assert.deepEqual(progress(), paused);
    game.togglePause();
    elapse(100);
    const next = progress();
    assert.deepEqual(next, tick(tick({ ...paused, settings: { ...paused.settings, paused: false } })));
});

test('new unlocks can be acknowledged separately and loading a save starts with a clean slate', () => {
    const state = newGame();
    state.life.days = 25 * 365 - 1;
    state.life.coins = 749;
    state.life.training.Beggar = { level: 9, xp: 0 };
    state.life.training.Beggar.xp = xpRequired(state, 'Beggar') - 1;
    const { game, elapse, progress } = fixture(state);
    assert.deepEqual(game.getSnapshot().unseenUnlocks, []);

    elapse(1000);
    const saved = progress();
    assert.deepEqual(game.getSnapshot().unseenUnlocks, ['Shop', 'Rebirth tab', 'Farmer']);
    game.acknowledgeUnlocks(new Set(['Farmer']));
    assert.deepEqual(game.getSnapshot().unseenUnlocks, ['Shop', 'Rebirth tab']);
    elapse(1000);
    progress();
    assert.deepEqual(game.getSnapshot().unseenUnlocks, ['Shop', 'Rebirth tab']);

    game.importProgress(exportSave(saved));
    assert.deepEqual(game.getSnapshot().unseenUnlocks, []);
    assert(game.getSnapshot().state.unlocked.Farmer);
});
