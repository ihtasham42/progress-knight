import { currentId, equipmentIds, jobIds, previousId, propertyIds, requirementIds, requirements, skillIds, taskIds } from './catalog.ts';
import type { GameState } from './state.ts';

export const SAVE_VERSION = 2;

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
    return typeof id === 'string' ? currentId(id) : id;
}

function legacyEntry(entries: Record<string, unknown>, id: string) {
    if (Object.hasOwn(entries, id)) return entries[id];
    const previous = previousId(id);
    if (previous) return entries[previous];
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
        const old = legacyEntry(raw.requirements, id) ?? (id === 'Rebirth tab' ? raw.requirements.Behelit : undefined);
        if (!record(old) || old.completed !== true) continue;
        const usedEvilForTimeWarping = old.type === 'evil' && (id === 'Time warping' || id === 'Time warping info');
        if (old.type === requirements[id]?.type || usedEvilForTimeWarping) unlocked[id] = true;
    }

    return {
        version: 1,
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

function fields(value: unknown, name: string) {
    return record(value) ? value : invalid(name);
}

function upgradeVersionOne(data: Record<string, unknown>) {
    const oldTasks = fields(data.tasks, 'tasks');
    if (!Object.hasOwn(oldTasks, 'Beggar')) invalid('progress');
    const training: Record<string, unknown> = {};
    const bestLevels: Record<string, unknown> = {};
    for (const id of taskIds) {
        if (!Object.hasOwn(oldTasks, id)) continue;
        const old = fields(oldTasks[id], id);
        training[id] = { level: old.level, xp: old.xp };
        bestLevels[id] = old.maxLevel;
    }
    return {
        life: {
            coins: data.coins, days: data.days, job: data.currentJob, skill: data.currentSkill,
            property: data.currentProperty, items: data.currentMisc, training,
        },
        legacy: {
            evil: data.evil, rebirths: { eye: data.rebirthOneCount, evil: data.rebirthTwoCount }, bestLevels,
        },
        settings: { paused: data.paused, timeWarp: data.timeWarpingEnabled },
        unlocked: data.unlocked,
    };
}

function decodeProgress(progress: unknown): GameState {
    const data = fields(progress, 'progress');
    const life = fields(data.life, 'life');
    const legacy = fields(data.legacy, 'rebirth history');
    const rebirths = fields(legacy.rebirths, 'rebirth counts');
    const settings = fields(data.settings, 'settings');
    const unlocked = fields(data.unlocked, 'unlocks');
    const training = fields(life.training, 'training');
    const bestLevels = fields(legacy.bestLevels, 'best levels');
    if (!Array.isArray(life.items)) invalid('active items');

    const state: GameState = {
        life: {
            coins: number(life.coins, 'coins'),
            days: number(life.days, 'age'),
            job: selection(life.job, jobIds, 'active job'),
            skill: selection(life.skill, skillIds, 'active skill'),
            property: selection(life.property, propertyIds, 'active property'),
            items: [...new Set(life.items.map((id) => selection(id, equipmentIds, 'active item')))],
            training: {},
        },
        legacy: {
            evil: number(legacy.evil, 'evil'),
            rebirths: {
                eye: number(rebirths.eye, 'first rebirth count', true),
                evil: number(rebirths.evil, 'second rebirth count', true),
            },
            bestLevels: {},
        },
        settings: {
            paused: boolean(settings.paused, 'pause'),
            timeWarp: boolean(settings.timeWarp, 'time warp'),
        },
        unlocked: {},
    };

    for (const id of taskIds) {
        if (Object.hasOwn(training, id)) {
            const entry = fields(training[id], id);
            const level = number(entry.level, id + ' level', true);
            const xp = number(entry.xp, id + ' XP');
            if (level > 0 || xp > 0) state.life.training[id] = { level, xp };
        }
        if (Object.hasOwn(bestLevels, id)) {
            const level = number(bestLevels[id], id + ' best level', true);
            if (level > 0) state.legacy.bestLevels[id] = level;
        }
    }
    for (const id of requirementIds) {
        if (unlocked[id] === true) state.unlocked[id] = true;
    }
    return state;
}

export function migrateSave(raw: unknown): GameState {
    const data = fields(raw, 'save');
    switch (data.version) {
        case undefined: return decodeProgress(upgradeVersionOne(upgradeLegacy(data)));
        case 1: return decodeProgress(upgradeVersionOne(data));
        case SAVE_VERSION: return decodeProgress(data.progress);
        default: throw new Error('This save version is unsupported.');
    }
}

export function serializeSave(state: GameState, legacyFingerprint?: string) {
    return JSON.stringify({ version: SAVE_VERSION, progress: state, legacyFingerprint });
}

export function readSave(text: string) {
    const data: unknown = JSON.parse(text);
    const versioned = record(data) && data.version === SAVE_VERSION;
    const legacyFingerprint = versioned && typeof data.legacyFingerprint === 'string' ? data.legacyFingerprint : undefined;
    return { state: migrateSave(data), needsUpgrade: !versioned, legacyFingerprint };
}

export function deserializeSave(text: string) {
    return readSave(text).state;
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
