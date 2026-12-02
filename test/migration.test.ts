import assert from 'node:assert/strict';
import { test } from 'node:test';
import { itemBaseData, jobBaseData, requirements, skillBaseData, taskIds } from '../src/game/catalog.ts';
import { newGame, nextAutoSkill, rebirth, tick, updateUnlocks } from '../src/game/engine.ts';
import {
    deserializeSave, exportSave, importSave, migrateSave, serializeSave,
} from '../src/game/save.ts';
import { LEGACY_KEY, openSave, SAVE_KEY, type SaveStorage } from '../src/game/storage.ts';

function originalSave() {
    const state = newGame();
    const definitions = { ...jobBaseData, ...skillBaseData };
    const taskData = Object.fromEntries(taskIds.map(
        (id) => [id, { ...state.tasks[id], baseData: definitions[id], name: definitions[id].name, xpMultipliers: [null] }],
    ));
    taskData.Knight = { ...taskData.Knight, level: 19, maxLevel: 37, xp: 121.25 };
    return {
        coins: 167834.25,
        days: 365 * 67 + 41.5,
        evil: 12.5,
        paused: true,
        timeWarpingEnabled: false,
        rebirthOneCount: 5,
        rebirthTwoCount: 2,
        taskData,
        itemData: itemBaseData,
        currentJob: taskData.Knight,
        currentSkill: taskData['Time warping'],
        currentProperty: itemBaseData.Cottage,
        currentMisc: [itemBaseData.Book, itemBaseData['Steel longsword']],
        requirements: Object.fromEntries(Object.entries(requirements).map(([id, rule]) => [id, {
            type: rule.type,
            completed: ['Shop', 'Automation', 'Knight', 'Quick task display'].includes(id),
            elements: [{}],
            requirements: [],
        }])),
    };
}

test('migrates original exports, preserving progress and dropping static metadata', () => {
    const legacy = originalSave();
    const migrated = importSave(btoa(JSON.stringify(legacy)));
    assert.deepEqual(migrated.tasks.Knight, { level: 19, maxLevel: 37, xp: 121.25 });
    for (const field of ['coins', 'days', 'evil', 'paused', 'timeWarpingEnabled', 'rebirthOneCount', 'rebirthTwoCount'] as const) {
        assert.equal(migrated[field], legacy[field]);
    }
    assert.equal(migrated.currentJob, 'Knight');
    assert.equal(migrated.currentSkill, 'Time warping');
    assert.equal(migrated.currentProperty, 'Cottage');
    assert.deepEqual(migrated.currentMisc, ['Book', 'Steel longsword']);
    assert.deepEqual(migrated.unlocked, { Shop: true, Automation: true, 'Quick task display': true, Knight: true });
    assert.deepEqual(importSave(exportSave(migrated)), migrated);
    const serialized = atob(exportSave(migrated));
    assert(!/baseData|expenseMultipliers|xpMultipliers|elements|description|itemData/.test(serialized));
    assert(serialized.length < JSON.stringify(legacy).length);
});

test('migrates the earlier Divine wizard release before evil and time warp existed', () => {
    const { evil: _evil, rebirthTwoCount: _rebirths, timeWarpingEnabled: _warp, ...legacy } = originalSave();
    const wizard = legacy.taskData['Master wizard'];
    delete legacy.taskData['Master wizard'];
    delete legacy.taskData['Time warping'];
    legacy.currentSkill = legacy.taskData.Concentration;
    legacy.taskData['Divine wizard'] = { ...wizard, name: 'Divine wizard', level: 12, maxLevel: 30, xp: 101 };
    legacy.currentJob = legacy.taskData['Divine wizard'];
    delete legacy.requirements['Master wizard'];
    legacy.requirements['Divine wizard'] = { type: 'task', completed: true, elements: [], requirements: [] };

    const save = migrateSave(legacy);
    assert.equal(save.currentJob, 'Master wizard');
    assert.deepEqual(save.tasks['Master wizard'], { level: 12, maxLevel: 30, xp: 101 });
    assert(save.unlocked['Master wizard']);
    assert.equal(save.evil, 0);
    assert.equal(save.rebirthTwoCount, 0);
    assert.equal(save.timeWarpingEnabled, true);
    assert.deepEqual(save.tasks['Time warping'], { level: 0, maxLevel: 0, xp: 0 });
});

test('autosave migration keeps the original separate and gives versioned progress precedence', () => {
    const original = JSON.stringify(originalSave());
    const data = new Map([[LEGACY_KEY, original]]);
    const storage: SaveStorage = {
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => { data.set(key, value); },
        removeItem: (key) => { data.delete(key); },
    };
    const session = openSave(storage);
    assert.equal(session.initial.source, 'legacy');
    const advanced = { ...session.initial.state, coins: 200000 };
    session.autosave(advanced);
    assert.equal(data.get(LEGACY_KEY), original);
    assert.deepEqual(openSave(storage).initial.state, advanced);

    data.set(SAVE_KEY, '{"version":99}');
    const recovery = openSave(storage);
    assert(recovery.initial.source === 'unreadable');
    assert.match(recovery.initial.error, /unsupported/);
    assert.equal(recovery.autosave(advanced), false);
    assert.equal(data.get(SAVE_KEY), '{"version":99}');
    recovery.replace(advanced);
    const replacement = data.get(SAVE_KEY);
    assert(replacement);
    assert.deepEqual(deserializeSave(replacement), advanced);
    assert.throws(() => importSave(btoa('{}')), /Invalid save/);
});

test('ticks retain job and skill XP, promotion, shop expense and bankruptcy order', () => {
    let state = tick(newGame());
    assert.equal(state.days, 5110.2);
    assert.equal(state.tasks.Beggar.xp, 2);
    assert.equal(state.tasks.Concentration.xp, 2);
    assert.equal(state.coins, 1);
    state.tasks.Beggar.level = 10;
    state.currentMisc = ['Book'];
    state = tick(state, { autoPromote: true, autoLearn: true, autoSkill: 'Strength' });
    assert.equal(state.currentJob, 'Farmer');
    assert.equal(state.currentSkill, 'Strength');
    assert.equal(state.tasks.Farmer.xp, 2);
    assert.equal(state.tasks.Strength.xp, 3);
    state.coins = 0;
    state.currentProperty = 'Grand palace';
    state = tick(state);
    assert.equal(state.coins, 0);
    assert.equal(state.currentProperty, 'Homeless');
    assert.deepEqual(state.currentMisc, []);
    assert.equal(nextAutoSkill(state, ['Concentration']), 'Strength');
});

test('both rebirths preserve their intended unlocks and rewards', () => {
    const state = newGame();
    state.days = 200 * 365;
    state.coins = 10000;
    state.tasks.Beggar.level = 50;
    state.tasks.Strength.maxLevel = 103;
    state.tasks['Evil control'].level = 50;
    state.tasks['Blood meditation'].level = 100;
    const eligible = updateUnlocks(state);
    const first = rebirth(eligible, false);
    assert.equal(first.days, 14 * 365);
    assert.equal(first.coins, 0);
    assert.deepEqual(first.tasks.Beggar, { level: 0, maxLevel: 50, xp: 0 });
    assert.equal(first.tasks.Strength.maxLevel, 103);
    assert.equal(first.rebirthOneCount, 1);
    assert(first.unlocked.Shop);
    assert(!first.unlocked['Rebirth tab']);
    const second = rebirth(eligible, true);
    assert.equal(second.evil, 3);
    assert.equal(second.rebirthTwoCount, 1);
    assert(Object.values(second.tasks).every((task) => task.maxLevel === 0));
    assert(second.unlocked['Dark magic']);
});

test('unchanged saves are skipped and another tab’s progress is preserved', () => {
    const state = newGame();
    const data = new Map([[SAVE_KEY, serializeSave(state)]]);
    let writes = 0;
    const storage: SaveStorage = {
        getItem: (key) => data.get(key) ?? null,
        setItem(key, value) {
            writes += 1;
            data.set(key, value);
        },
        removeItem: (key) => { data.delete(key); },
    };
    const session = openSave(storage);
    assert(session.initial.source === 'current');
    session.autosave(session.initial.state);
    session.autosave({ ...session.initial.state });
    assert.equal(writes, 0);

    const otherTab = serializeSave({ ...state, coins: 20 });
    data.set(SAVE_KEY, otherTab);
    assert.throws(() => session.autosave({ ...state, coins: 50 }), /another tab/);
    assert.throws(() => session.replace(state), /another tab/);
    assert.equal(data.get(SAVE_KEY), otherTab);
});
