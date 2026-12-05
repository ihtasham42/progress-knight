import assert from 'node:assert/strict';
import { test } from 'node:test';
import { itemBaseData, jobBaseData, requirements, skillBaseData, taskIds } from '../src/game/catalog.ts';
import { nextAutoSkill, rebirth, tick, updateUnlocks } from '../src/game/engine.ts';
import { bestLevelFor, newGame, trainingFor } from '../src/game/state.ts';
import {
    deserializeSave, exportSave, importSave, migrateSave, serializeSave,
} from '../src/game/save.ts';
import { LEGACY_KEY, openSave, SAVE_KEY, type SaveStorage } from '../src/game/storage.ts';

function originalSave() {
    const definitions = { ...jobBaseData, ...skillBaseData };
    const taskData = Object.fromEntries(taskIds.map(
        (id) => [id, { level: 0, maxLevel: 0, xp: 0, baseData: definitions[id], name: String(definitions[id].name), xpMultipliers: [null] }],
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

function browserSaves(entries: [string, string][]) {
    const data = new Map(entries);
    const storage: SaveStorage = {
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => { data.set(key, value); },
        removeItem: (key) => { data.delete(key); },
    };
    return { data, storage };
}

test('migrates original exports, preserving progress and dropping static metadata', () => {
    const legacy = originalSave();
    const migrated = importSave(btoa(JSON.stringify(legacy)));
    assert.deepEqual(trainingFor(migrated, 'Knight'), { level: 19, xp: 121.25 });
    assert.equal(bestLevelFor(migrated, 'Knight'), 37);
    assert.deepEqual(migrated.life, {
        coins: legacy.coins, days: legacy.days, job: 'Knight', skill: 'Time warping',
        property: 'Cottage', items: ['Book', 'Steel longsword'], training: { Knight: { level: 19, xp: 121.25 } },
    });
    assert.equal(migrated.legacy.evil, legacy.evil);
    assert.deepEqual(migrated.legacy.rebirths, { eye: legacy.rebirthOneCount, evil: legacy.rebirthTwoCount });
    assert.deepEqual(migrated.settings, { paused: legacy.paused, timeWarp: legacy.timeWarpingEnabled });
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
    assert.equal(save.life.job, 'Master wizard');
    assert.deepEqual(trainingFor(save, 'Master wizard'), { level: 12, xp: 101 });
    assert.equal(bestLevelFor(save, 'Master wizard'), 30);
    assert(save.unlocked['Master wizard']);
    assert.equal(save.legacy.evil, 0);
    assert.equal(save.legacy.rebirths.evil, 0);
    assert.equal(save.settings.timeWarp, true);
    assert.deepEqual(trainingFor(save, 'Time warping'), { level: 0, xp: 0 });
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
    assert.equal(session.initial.source, 'upgrade');
    const saved = session.initial.state;
    const advanced = { ...saved, life: { ...saved.life, coins: 200000 } };
    session.autosave(advanced);
    assert.equal(data.get(LEGACY_KEY), original);
    assert.deepEqual(openSave(storage).initial.state, advanced);
    assert.equal(openSave(storage).getLegacyUpdate(), undefined);
    assert.throws(() => importSave(btoa('{}')), /Invalid save/);
});

test('backs up malformed and unsupported current saves before restoring a readable classic save', () => {
    const original = JSON.stringify(originalSave());
    const expected = deserializeSave(original);
    for (const unreadable of ['{broken', '{"version":99}']) {
        const { data, storage } = browserSaves([[SAVE_KEY, unreadable], [LEGACY_KEY, original]]);
        const recovery = openSave(storage);
        assert.equal(recovery.initial.source, 'upgrade');
        assert.equal(recovery.initial.recovered, true);
        assert.deepEqual(recovery.initial.state, expected);
        assert(recovery.autosave(expected));
        assert.deepEqual(openSave(storage).initial.state, expected);
        assert.equal(openSave(storage).getLegacyUpdate(), undefined);
        assert.equal(data.get(LEGACY_KEY), original);
        assert.deepEqual([...data].filter(([key]) => key.startsWith(SAVE_KEY + '.backup.')).map(([, text]) => text), [unreadable]);
    }
});

test('preserves unreadable progress when no classic save or backup storage is available', () => {
    const original = JSON.stringify(originalSave());
    const invalid = '{"version":99}';
    const { data, storage } = browserSaves([[SAVE_KEY, invalid], [LEGACY_KEY, '{broken']]);
    const unreadable = openSave(storage);
    assert.equal(unreadable.initial.source, 'unreadable');
    assert.match(unreadable.initial.error ?? '', /unsupported/);
    assert.equal(unreadable.autosave(newGame()), false);
    data.set(LEGACY_KEY, original);
    const recovery = openSave({ ...storage, setItem: () => { throw new Error('Storage quota'); } });
    assert.equal(recovery.initial.source, 'upgrade');
    assert.throws(() => recovery.autosave(deserializeSave(original)), /Storage quota/);
    assert.equal(data.get(SAVE_KEY), invalid);
    assert.equal(data.get(LEGACY_KEY), original);
});

test('detects classic tab updates across reloads and preserves both saves through either choice', () => {
    const raw = originalSave();
    const { data, storage } = browserSaves([[LEGACY_KEY, JSON.stringify(raw)]]);
    const initial = openSave(storage);
    assert(initial.initial.state);
    const current = { ...initial.initial.state, life: { ...initial.initial.state.life, coins: 400000 } };
    initial.autosave(current);
    data.set(LEGACY_KEY, JSON.stringify({ ...raw, coins: 250000 }));
    assert.equal(initial.getLegacyUpdate()?.state.life.coins, 250000);
    const reloaded = openSave(storage);
    assert.deepEqual(reloaded.initial.state, current);
    const choice = reloaded.getLegacyUpdate();
    assert(choice);
    reloaded.resolveLegacyUpdate(choice, current);
    assert.equal(openSave(storage).getLegacyUpdate(), undefined);
    assert.equal(deserializeSave(storage.getItem(LEGACY_KEY)!).life.coins, 250000);

    data.set(LEGACY_KEY, JSON.stringify({ ...raw, coins: 300000 }));
    const newChoice = reloaded.getLegacyUpdate();
    assert(newChoice);
    data.set(LEGACY_KEY, JSON.stringify({ ...raw, coins: 350000 }));
    assert.throws(() => reloaded.resolveLegacyUpdate(newChoice, newChoice.state, current), /changed again/);
    const latest = reloaded.getLegacyUpdate();
    assert(latest);
    reloaded.resolveLegacyUpdate(latest, latest.state, current);
    assert.equal(openSave(storage).initial.state?.life.coins, 350000);
    assert.equal(openSave(storage).getLegacyUpdate(), undefined);
    const backup = [...data].find(([key]) => key.startsWith(SAVE_KEY + '.backup.'));
    assert(backup);
    assert.deepEqual(deserializeSave(backup[1]), current);
});

test('offers a classic save alongside a current save that predates tracking', () => {
    const current = newGame();
    const original = JSON.stringify(originalSave());
    const { storage } = browserSaves([[SAVE_KEY, serializeSave(current)], [LEGACY_KEY, original]]);
    const saves = openSave(storage);
    assert.deepEqual(saves.initial.state, current);
    assert.deepEqual(saves.getLegacyUpdate()?.state, deserializeSave(original));
});

test('ticks retain job and skill XP, promotion, shop expense and bankruptcy order', () => {
    let state = tick(newGame());
    assert.equal(state.life.days, 5110.2);
    assert.equal(trainingFor(state, 'Beggar').xp, 2);
    assert.equal(trainingFor(state, 'Concentration').xp, 2);
    assert.equal(state.life.coins, 1);
    state.life.training.Beggar = { level: 10, xp: 0 };
    state.life.items = ['Book'];
    state = tick(state, { autoPromote: true, autoLearn: true, autoSkill: 'Strength' });
    assert.equal(state.life.job, 'Farmer');
    assert.equal(state.life.skill, 'Strength');
    assert.equal(trainingFor(state, 'Farmer').xp, 2);
    assert.equal(trainingFor(state, 'Strength').xp, 3);
    state.life.coins = 0;
    state.life.property = 'Grand palace';
    state = tick(state);
    assert.equal(state.life.coins, 0);
    assert.equal(state.life.property, 'Homeless');
    assert.deepEqual(state.life.items, []);
    assert.equal(nextAutoSkill(state, ['Concentration']), 'Strength');
});

test('both rebirths preserve their intended unlocks and rewards', () => {
    const state = newGame();
    state.life.days = 200 * 365;
    state.life.coins = 10000;
    state.life.training.Beggar = { level: 50, xp: 0 };
    state.legacy.bestLevels.Strength = 103;
    state.life.training['Evil control'] = { level: 50, xp: 0 };
    state.life.training['Blood meditation'] = { level: 100, xp: 0 };
    const eligible = updateUnlocks(state);
    const first = rebirth(eligible, false);
    assert.equal(first.life.days, 14 * 365);
    assert.equal(first.life.coins, 0);
    assert.deepEqual(trainingFor(first, 'Beggar'), { level: 0, xp: 0 });
    assert.equal(bestLevelFor(first, 'Beggar'), 50);
    assert.equal(bestLevelFor(first, 'Strength'), 103);
    assert.equal(first.legacy.rebirths.eye, 1);
    assert(first.unlocked.Shop);
    assert(!first.unlocked['Rebirth tab']);
    const second = rebirth(eligible, true);
    assert.equal(second.legacy.evil, 3);
    assert.equal(second.legacy.rebirths.evil, 1);
    assert.deepEqual(second.legacy.bestLevels, {});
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

    const otherTab = serializeSave({ ...state, life: { ...state.life, coins: 20 } });
    data.set(SAVE_KEY, otherTab);
    assert.throws(() => session.autosave({ ...state, life: { ...state.life, coins: 50 } }), /another tab/);
    assert.throws(() => session.replace(state), /another tab/);
    assert.equal(data.get(SAVE_KEY), otherTab);
});

test('version 1 saves upgrade in place with sparse current training and separate best levels', () => {
    const old = originalSave();
    const versionOne = {
        version: 1,
        coins: 23.75, days: 7811.125, currentJob: 'Knight', currentSkill: 'Time warping',
        currentProperty: 'Cottage', currentMisc: ['Book', 'Steel longsword'],
        evil: 9, rebirthOneCount: 11, rebirthTwoCount: 2, paused: true, timeWarpingEnabled: false,
        tasks: old.taskData, unlocked: { Shop: true },
    };
    const text = JSON.stringify(versionOne);
    const browser = new Map([[SAVE_KEY, text]]);
    const repository = openSave({
        getItem: (key) => browser.get(key) ?? null,
        setItem: (key, value) => { browser.set(key, value); },
        removeItem: (key) => { browser.delete(key); },
    });
    assert(repository.initial.source === 'upgrade');
    const save = repository.initial.state;
    repository.autosave(save);
    const upgraded = browser.get(SAVE_KEY);
    assert(upgraded);
    assert.equal(JSON.parse(upgraded).version, 2);
    assert.deepEqual(importSave(btoa(text)), save);
    assert.deepEqual(deserializeSave(upgraded), save);
    assert.deepEqual(save.life.training, { Knight: { level: 19, xp: 121.25 } });
    assert.deepEqual(save.legacy.bestLevels, { Knight: 37 });
    assert.deepEqual(save.settings, { paused: true, timeWarp: false });
    assert.equal(save.life.days, versionOne.days);
    assert.equal(save.life.coins, versionOne.coins);
});
