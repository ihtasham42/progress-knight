import { itemCategories, jobBaseData, requirements, skillBaseData, taskIds } from './catalog.js';
import { newGame } from './engine.js';

export const SAVE_VERSION = 1;

const renamedJob = { from: 'Divine wizard', to: 'Master wizard' };
const jobIds = Object.keys(jobBaseData);
const skillIds = Object.keys(skillBaseData);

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

function selection(id, ids, field) {
    if (!ids.includes(id)) invalid(field);
    return id;
}

function legacyId(entity) {
    const id = record(entity) ? entity.name : entity;
    return id === renamedJob.from ? renamedJob.to : id;
}

function legacyEntry(entries, id) {
    if (Object.hasOwn(entries, id)) return entries[id];
    if (id === renamedJob.to) return entries[renamedJob.from];
}

function upgradeLegacy(raw) {
    if (!record(raw.taskData) || !record(raw.requirements)) invalid('progress');

    const tasks = {};
    for (const id of taskIds) {
        const task = legacyEntry(raw.taskData, id);
        if (task !== undefined) {
            if (!record(task)) invalid(id);
            tasks[id] = { level: task.level, maxLevel: task.maxLevel ?? 0, xp: task.xp };
        }
    }
    const unlocked = {};
    for (const [id, rule] of Object.entries(requirements)) {
        const old = legacyEntry(raw.requirements, id);
        if (old?.type === rule.type && old.completed === true) unlocked[id] = true;
    }

    return {
        version: SAVE_VERSION,
        coins: raw.coins,
        days: raw.days,
        evil: raw.evil ?? 0,
        rebirthOneCount: raw.rebirthOneCount ?? 0,
        rebirthTwoCount: raw.rebirthTwoCount ?? 0,
        paused: raw.paused ?? false,
        timeWarpingEnabled: raw.timeWarpingEnabled ?? true,
        currentJob: legacyId(raw.currentJob),
        currentSkill: legacyId(raw.currentSkill),
        currentProperty: legacyId(raw.currentProperty),
        currentMisc: Array.isArray(raw.currentMisc) ? raw.currentMisc.map(legacyId) : raw.currentMisc,
        tasks,
        unlocked,
    };
}

export function migrateSave(raw) {
    if (!record(raw)) invalid('save');
    const data = Object.hasOwn(raw, 'version') ? raw : upgradeLegacy(raw);
    if (data.version !== SAVE_VERSION) throw new Error('This save version is unsupported.');
    if (!record(data.tasks) || !record(data.unlocked) || !Object.hasOwn(data.tasks, 'Beggar')) invalid('progress');
    if (!Array.isArray(data.currentMisc)) invalid('active items');

    const state = {
        ...newGame(),
        coins: number(data.coins, 'coins'),
        days: number(data.days, 'age'),
        evil: number(data.evil, 'evil'),
        rebirthOneCount: number(data.rebirthOneCount, 'first rebirth count', true),
        rebirthTwoCount: number(data.rebirthTwoCount, 'second rebirth count', true),
        paused: boolean(data.paused, 'pause'),
        timeWarpingEnabled: boolean(data.timeWarpingEnabled, 'time warp'),
        currentJob: selection(data.currentJob, jobIds, 'active job'),
        currentSkill: selection(data.currentSkill, skillIds, 'active skill'),
        currentProperty: selection(data.currentProperty, itemCategories.Properties, 'active property'),
        currentMisc: [...new Set(data.currentMisc.map((id) => selection(id, itemCategories.Misc, 'active item')))],
    };

    for (const id of taskIds) {
        if (!Object.hasOwn(data.tasks, id)) continue;
        const task = data.tasks[id];
        if (!record(task)) invalid(id);
        state.tasks[id] = {
            level: number(task.level, id + ' level', true),
            maxLevel: number(task.maxLevel, id + ' max level', true),
            xp: number(task.xp, id + ' XP'),
        };
    }
    for (const id of Object.keys(requirements)) {
        if (data.unlocked[id] === true) state.unlocked[id] = true;
    }
    return state;
}

export function serializeSave(state) {
    return JSON.stringify({ version: SAVE_VERSION, ...state });
}

export function deserializeSave(text) {
    return migrateSave(JSON.parse(text));
}

export function exportSave(state) {
    const bytes = new TextEncoder().encode(serializeSave(state));
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
}

export function importSave(text) {
    const binary = atob(text.trim());
    let json;
    try {
        json = new TextDecoder('utf-8', { fatal: true }).decode(
            Uint8Array.from(binary, (character) => character.charCodeAt(0)),
        );
    } catch {
        json = binary;
    }
    return deserializeSave(json);
}
