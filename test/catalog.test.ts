import assert from 'node:assert/strict';
import { test } from 'node:test';
import { headerRowColors, itemCategories, itemIds, jobCategories, jobIds, requirements, skillCategories, skillIds } from '../src/game/catalog.ts';
import { expense, happiness, income, tick, updateUnlocks, xpGain } from '../src/game/engine.ts';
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
