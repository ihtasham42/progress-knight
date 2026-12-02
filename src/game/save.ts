import { itemCategories, jobIds, requirementIds, requirements, skillIds, taskIds } from './catalog.ts';
import { newGame, type GameState } from './engine.ts';

export const SAVE_VERSION = 1;

const renamedJob = { from: 'Divine wizard', to: 'Master wizard' };

function record(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function invalid(field: string): never {
    throw new Error('Invalid save field: ' + field);
}

function number(value: unknown, field: string, integer = false) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || (integer && !Number.isSafeInteger(value))) invalid(field);
    return value;
}

function boolean(value: unknown, field: string) {
    if (typeof value !== 'boolean') invalid(field);
    return value;
}

function selection<Id extends string>(id: unknown, ids: readonly Id[], field: string): Id {
    return ids.find((candidate) => candidate === id) ?? invalid(field);
}

function legacyId(entity: unknown) {
    const id = record(entity) ? entity.name : entity;
    return id === renamedJob.from ? renamedJob.to : id;
}

function legacyEntry(entries: Record<string, unknown>, id: string) {
    if (Object.hasOwn(entries, id)) return entries[id];
    if (id === renamedJob.to) return entries[renamedJob.from];
}

function upgradeLegacy(raw: Record<string, unknown>) {
    if (!record(raw.taskData) || !record(raw.requirements)) invalid('progress');

    const tasks: Record<string, unknown> = {};
    for (const id of taskIds) {
        const task = legacyEntry(raw.taskData, id);
        if (task !== undefined) {
            if (!record(task)) invalid(id);
            tasks[id] = { level: task.level, maxLevel: task.maxLevel ?? 0, xp: task.xp };
        }
    }
    const unlocked: Record<string, true> = {};
    for (const id of requirementIds) {
        const old = legacyEntry(raw.requirements, id);
        if (record(old) && old.type === requirements[id].type && old.completed === true) unlocked[id] = true;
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

export function migrateSave(raw: unknown): GameState {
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
    for (const id of requirementIds) {
        if (data.unlocked[id] === true) state.unlocked[id] = true;
    }
    return state;
}

export function serializeSave(state: GameState) {
    return JSON.stringify({ version: SAVE_VERSION, ...state });
}

export function deserializeSave(text: string) {
    const data: unknown = JSON.parse(text);
    return migrateSave(data);
}

export function exportSave(state: GameState) {
    const bytes = new TextEncoder().encode(serializeSave(state));
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
}

export function importSave(text: string) {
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
