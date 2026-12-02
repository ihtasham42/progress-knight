import { itemCategories, jobBaseData, requirements, skillBaseData, taskIds } from './catalog.js';
import { newGame } from './engine.js';

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'progressKnight.save';
export const LEGACY_KEY = 'gameDataSave';

const legacyNames = new Map([['Divine wizard', 'Master wizard']]);
const previousIds = new Map(Array.from(legacyNames, ([oldId, id]) => [id, oldId]));

function record(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function invalid(field) {
    throw new Error('Invalid save field: ' + field);
}

function number(value, field, integer = false) {
    if (!Number.isFinite(value) || value < 0 || (integer && !Number.isSafeInteger(value))) invalid(field);
    return value;
}

function boolean(value, field) {
    if (typeof value !== 'boolean') invalid(field);
    return value;
}

function selection(value, ids, field, legacy) {
    const name = legacy && record(value) ? value.name : value;
    const id = legacy ? legacyNames.get(name) ?? name : name;
    if (!ids.includes(id)) invalid(field);
    return id;
}

export function migrateSave(raw) {
    if (!record(raw)) invalid('save');
    const legacy = !Object.hasOwn(raw, 'version');
    if (!legacy && raw.version !== SAVE_VERSION) throw new Error('This save version is unsupported.');

    const tasks = legacy ? raw.taskData : raw.tasks;
    const unlocks = legacy ? raw.requirements : raw.unlocked;
    if (!record(tasks) || !record(unlocks) || !Object.hasOwn(tasks, 'Beggar')) invalid('progress');
    const state = newGame();

    state.coins = number(raw.coins, 'coins');
    state.days = number(raw.days, 'age');
    state.evil = number(raw.evil ?? (legacy ? 0 : undefined), 'evil');
    state.rebirthOneCount = number(raw.rebirthOneCount ?? (legacy ? 0 : undefined), 'first rebirth count', true);
    state.rebirthTwoCount = number(raw.rebirthTwoCount ?? (legacy ? 0 : undefined), 'second rebirth count', true);
    state.paused = boolean(raw.paused ?? (legacy ? false : undefined), 'pause');
    state.timeWarpingEnabled = boolean(raw.timeWarpingEnabled ?? (legacy ? true : undefined), 'time warp');

    state.currentJob = selection(raw.currentJob, Object.keys(jobBaseData), 'active job', legacy);
    state.currentSkill = selection(raw.currentSkill, Object.keys(skillBaseData), 'active skill', legacy);
    state.currentProperty = selection(raw.currentProperty, itemCategories.Properties, 'active property', legacy);
    if (!Array.isArray(raw.currentMisc)) invalid('active items');
    state.currentMisc = [...new Set(raw.currentMisc.map(
        (item) => selection(item, itemCategories.Misc, 'active item', legacy),
    ))];

    for (const id of taskIds) {
        const key = legacy && !Object.hasOwn(tasks, id) ? previousIds.get(id) : id;
        if (!key || !Object.hasOwn(tasks, key)) continue;
        const task = tasks[key];
        if (!record(task)) invalid(id);
        state.tasks[id] = {
            level: number(task.level, id + ' level', true),
            maxLevel: number(task.maxLevel ?? (legacy ? 0 : undefined), id + ' max level', true),
            xp: number(task.xp, id + ' XP'),
        };
    }

    for (const [id, rule] of Object.entries(requirements)) {
        const key = legacy && !Object.hasOwn(unlocks, id) ? previousIds.get(id) : id;
        if (!key || !Object.hasOwn(unlocks, key)) continue;
        const unlock = unlocks[key];
        if (legacy ? unlock?.type === rule.type && unlock.completed === true : unlock === true) {
            state.unlocked[id] = true;
        }
    }
    return state;
}

export function serializeSave(state) {
    return JSON.stringify({ version: SAVE_VERSION, ...state });
}

export function exportSave(state) {
    return btoa(serializeSave(state));
}

export function importSave(text) {
    return migrateSave(JSON.parse(atob(text.trim())));
}

export function readStoredSave(storage) {
    let saved = null;
    try {
        saved = storage.getItem(SAVE_KEY);
        if (saved !== null) return { state: migrateSave(JSON.parse(saved)), saved };
        const original = storage.getItem(LEGACY_KEY);
        if (original !== null) return { state: migrateSave(JSON.parse(original)), saved, migrated: true };
        return { state: newGame(), saved };
    } catch (error) {
        return { state: newGame(), saved, error: 'The browser save could not be loaded. ' + error.message };
    }
}

export function writeStoredSave(storage, state) {
    const serialized = serializeSave(state);
    storage.setItem(SAVE_KEY, serialized);
    return serialized;
}
