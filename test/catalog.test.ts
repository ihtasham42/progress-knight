import assert from 'node:assert/strict';
import { test } from 'node:test';
import { headerRowColors, itemCategories, itemIds, jobCategories, jobIds, requirements, skillCategories, skillIds } from '../src/game/catalog.ts';
import { expense, happiness, income, tick, updateUnlocks, xpBreakdown, xpGain } from '../src/game/engine.ts';
import { newGame } from '../src/game/state.ts';

test('the catalog supplies one group, style, and unlock rule for each entry', () => {
    for (const [ids, groups] of [[jobIds, jobCategories], [skillIds, skillCategories], [itemIds, itemCategories]] as const) {
        assert.deepEqual(Object.values(groups).flat(), ids);
        for (const group of Object.keys(groups)) assert.match(headerRowColors[group], /^#[a-f0-9]{6}$/i);
        for (const id of ids) assert(requirements[id]);
    }
});

test('catalog modifiers honor their target and equipped item slot', () => {
    const state = newGame();
    state.life.training.Strength = { level: 100, xp: 0 };
    state.life.training['Battle tactics'] = { level: 100, xp: 0 };
    state.life.training.Bargaining = { level: 6, xp: 0 };
    state.life.property = 'Tent';
    state.life.items = ['Book', 'Steel longsword'];

    assert.equal(happiness(state), 1.4);
    assert.equal(income(state, 'Beggar'), 5);
    assert.equal(income(state, 'Squire'), 10);
    assert.equal(xpGain(state, 'Beggar'), 14);
    assert.equal(xpGain(state, 'Squire'), 56);
    assert.equal(xpGain(state, 'Concentration'), 21);
    assert.equal(expense(state), 14 + 9 + 900);
    state.life.items = [];
    assert.equal(xpGain(state, 'Concentration'), 14);
    assert.equal(xpGain(state, 'Squire'), 28);
});

test('category order drives promotion and saves continue to use stable IDs', () => {
    const state = newGame();
    state.life.training.Beggar = { level: 10, xp: 0 };
    const next = tick(updateUnlocks(state), { autoPromote: true });
    assert.equal(next.life.job, jobCategories['Common work'][1]);
    assert(next.unlocked.Farmer);
});

test('the XP breakdown reports only the applicable sources and matches earned XP', () => {
    const state = newGame();
    assert.deepEqual(xpBreakdown(state, 'Beggar'), {
        base: 10, bestLevel: 0, rebirth: 1, happiness: 1, happinessSources: [], modifiers: [], total: 10,
    });

    state.legacy.bestLevels.Squire = 30;
    state.legacy.evil = 3;
    state.life.property = 'Tent';
    state.life.items = ['Book', 'Steel longsword'];
    state.life.training['Battle tactics'] = { level: 100, xp: 0 };

    const squire = xpBreakdown(state, 'Squire');
    assert.equal(squire.rebirth, 4);
    assert.deepEqual(squire.happinessSources, [{ name: 'Tent', multiplier: 1.4 }]);
    assert.deepEqual(squire.modifiers.map(({ name }) => name), ['Battle tactics', 'Steel longsword']);
    assert.equal(squire.total, 224);
    assert.deepEqual(xpBreakdown(state, 'Beggar').modifiers, []);
    assert.deepEqual(xpBreakdown(state, 'Concentration').modifiers, [{ name: 'Book', multiplier: 1.5 }]);
    assert(xpBreakdown(state, 'Dark influence').modifiers.some(({ name, multiplier }) => name === 'Evil' && multiplier === 3));
});
