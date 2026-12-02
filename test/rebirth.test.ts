import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rebirth, tick, updateUnlocks } from '../src/game/engine.ts';
import { serializeSave } from '../src/game/save.ts';
import { createGameSession } from '../src/game/session.ts';
import { bestLevelFor, DAYS_PER_YEAR, newGame } from '../src/game/state.ts';
import { SAVE_KEY } from '../src/game/storage.ts';

test('the first Eye rebirth opens at 55 and remains optional', () => {
    const state = newGame();
    state.life.days = 55 * DAYS_PER_YEAR - 0.1;
    state.life.training.Beggar = { level: 30, xp: 0 };
    assert.equal(rebirth(state, false), state);

    const eligible = tick(state);
    assert(eligible.unlocked['Rebirth note 2']);
    assert(!eligible.unlocked['Rebirth note 3']);
    assert(tick(eligible).life.days > eligible.life.days);

    const nextLife = rebirth(eligible, false);
    assert.equal(nextLife.legacy.rebirths.eye, 1);
    assert.equal(bestLevelFor(nextLife, 'Beggar'), 30);
    nextLife.life.days = 65 * DAYS_PER_YEAR - 0.1;
    assert.equal(rebirth(nextLife, false), nextLife);
    assert(tick(nextLife).unlocked['Rebirth note 2']);
});

test('an existing first-life save over 55 gains access to the Eye when loaded', () => {
    const state = newGame();
    state.life.days = 58 * DAYS_PER_YEAR;
    state.life.coins = 5000;
    const data = new Map([[SAVE_KEY, serializeSave(state)]]);
    const game = createGameSession({
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => { data.set(key, value); },
        removeItem: (key) => { data.delete(key); },
    });
    assert.deepEqual(game.getSnapshot().state.life, state.life);
    assert(game.getSnapshot().state.unlocked['Rebirth note 2']);
});

test('prior evil rebirths and legacy best levels are treated as later lives', () => {
    const state = newGame();
    state.life.days = 58 * DAYS_PER_YEAR;
    state.legacy.rebirths.evil = 1;
    assert(!updateUnlocks(state).unlocked['Rebirth note 2']);

    state.legacy.rebirths.evil = 0;
    state.legacy.bestLevels.Beggar = 30;
    assert(!updateUnlocks(state).unlocked['Rebirth note 2']);
});
