import assert from 'node:assert/strict';
import { test } from 'node:test';
import { meetsRequirement, rebirth, tick, updateUnlocks } from '../src/game/engine.ts';
import { exportSave, importSave, serializeSave } from '../src/game/save.ts';
import { createGameSession } from '../src/game/session.ts';
import { bestLevelFor, DAYS_PER_YEAR, newGame, trainingFor, type GameState } from '../src/game/state.ts';
import { SAVE_KEY } from '../src/game/storage.ts';

function sessionWith(state: GameState) {
    const data = new Map([[SAVE_KEY, serializeSave(state)]]);
    let now = 0;
    const game = createGameSession({
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => { data.set(key, value); },
        removeItem: (key) => { data.delete(key); },
    }, () => now);
    return { game, advance(ms: number) { now += ms; return importSave(game.exportProgress()); } };
}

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

test('both rebirths invalidate the Auto-learn choice before the first tick of the next life', () => {
    for (const embraceEvil of [true, false]) {
        const state = newGame();
        state.life.days = 200 * DAYS_PER_YEAR;
        state.settings.paused = true;
        state.life.training = {
            Concentration: { level: 30, xp: 0 },
            Productivity: { level: 20, xp: 0 },
            Mage: { level: 10, xp: 0 },
            Immortality: { level: 1000, xp: 0 },
        };
        const { game, advance } = sessionWith(state);
        game.configure({ autoLearn: true, skippedSkills: ['Concentration', 'Productivity', 'Bargaining', 'Meditation', 'Strength', 'Battle tactics'] });
        assert.equal(advance(1050).life.skill, 'Time warping');
        game.rebirth(embraceEvil);
        game.togglePause();
        const fresh = advance(50);
        assert(game.getSnapshot().automation.autoLearn);
        assert(!meetsRequirement(fresh, 'Time warping'));
        assert.equal(fresh.life.skill, 'Concentration');
        assert.equal(fresh.life.training['Time warping'], undefined);
        assert.equal(tick(fresh, { autoLearn: true, autoSkill: 'Time warping' }).life.skill, 'Concentration');
        game.configure({ autoLearn: false });
        assert.equal(advance(60_000).life.training['Time warping'], undefined);
    }
});

test('loading or importing repairs a locked active skill while retaining earned levels', () => {
    const state = newGame();
    state.life.skill = 'Time warping';
    state.life.training['Time warping'] = { level: 3, xp: 12 };
    const { game, advance } = sessionWith(state);
    assert.equal(game.getSnapshot().state.life.skill, 'Concentration');
    assert.deepEqual(trainingFor(advance(50), 'Time warping'), { level: 3, xp: 12 });
    game.importProgress(exportSave(state));
    assert.equal(game.getSnapshot().state.life.skill, 'Concentration');

    state.unlocked['Time warping'] = true;
    game.importProgress(exportSave(state));
    assert.equal(game.getSnapshot().state.life.skill, 'Time warping');
});
