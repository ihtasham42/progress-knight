import {
    itemBaseData, jobBaseData, jobCategories, permanentUnlocks, requirementIds, requirements,
    skillBaseData, skillCategories, skillIds, taskIds,
    type ItemId, type JobId, type MiscId, type PropertyId, type RequirementId, type SkillId, type TaskId,
} from './catalog.ts';

export const TICK_MS = 50;
export const DAYS_PER_YEAR = 365;
const updatesPerSecond = 1000 / TICK_MS;
const startingAge = 14 * DAYS_PER_YEAR;
const baseLifespan = 70 * DAYS_PER_YEAR;
const taskData = { ...jobBaseData, ...skillBaseData };

interface TaskProgress {
    level: number;
    maxLevel: number;
    xp: number;
}

export interface GameState {
    coins: number;
    days: number;
    evil: number;
    paused: boolean;
    timeWarpingEnabled: boolean;
    rebirthOneCount: number;
    rebirthTwoCount: number;
    currentJob: JobId;
    currentSkill: SkillId;
    currentProperty: PropertyId;
    currentMisc: MiscId[];
    tasks: Record<TaskId, TaskProgress>;
    unlocked: Partial<Record<RequirementId, true>>;
}

interface TickOptions {
    autoPromote?: boolean;
    autoLearn?: boolean;
    autoSkill?: SkillId;
}

export function newGame(): GameState {
    return {
        coins: 0,
        days: startingAge,
        evil: 0,
        paused: false,
        timeWarpingEnabled: true,
        rebirthOneCount: 0,
        rebirthTwoCount: 0,
        currentJob: 'Beggar',
        currentSkill: 'Concentration',
        currentProperty: 'Homeless',
        currentMisc: [],
        tasks: Object.fromEntries(taskIds.map((id) => [id, { level: 0, maxLevel: 0, xp: 0 }])) as GameState['tasks'],
        unlocked: {},
    };
}

export function skillEffect(state: GameState, id: SkillId) {
    const { level } = state.tasks[id];
    switch (id) {
        case 'Bargaining':
        case 'Intimidation':
            return Math.max(0.1, 1 - Math.log(level + 1) / Math.log(7) / 10);
        case 'Time warping':
            return 1 + Math.log(level + 1) / Math.log(13);
        case 'Immortality':
            return 1 + Math.log(level + 1) / Math.log(33);
        default:
            return 1 + skillBaseData[id].effect * level;
    }
}

export function isItemActive(state: GameState, id: ItemId) {
    return state.currentProperty === id || state.currentMisc.some((item) => item === id);
}

function itemEffect(state: GameState, id: ItemId) {
    return isItemActive(state, id) ? itemBaseData[id].effect : 1;
}

export function happiness(state: GameState) {
    return skillEffect(state, 'Meditation') * itemEffect(state, 'Butler') *
        itemEffect(state, state.currentProperty);
}

export function evilGain(state: GameState) {
    return skillEffect(state, 'Evil control') * skillEffect(state, 'Blood meditation');
}

export function lifespan(state: GameState) {
    return baseLifespan * skillEffect(state, 'Immortality') * skillEffect(state, 'Super immortality');
}

export function ageInYears(days: number) {
    return Math.floor(days / DAYS_PER_YEAR);
}

export function xpRequired(state: GameState, id: TaskId) {
    const { level } = state.tasks[id];
    return Math.round(taskData[id].maxXp * (level + 1) * Math.pow(1.01, level));
}

export function xpGain(state: GameState, id: TaskId) {
    let multiplier = (1 + state.tasks[id].maxLevel / 10) * happiness(state) *
        skillEffect(state, 'Dark influence') * skillEffect(state, 'Demon training');

    if (Object.hasOwn(jobBaseData, id)) {
        multiplier *= skillEffect(state, 'Productivity');
        multiplier *= itemEffect(state, 'Personal squire');
    } else {
        multiplier *= skillEffect(state, 'Concentration');
        multiplier *= itemEffect(state, 'Book');
        multiplier *= itemEffect(state, 'Study desk');
        multiplier *= itemEffect(state, 'Library');
    }

    if (jobCategories.Military.some((member) => member === id)) {
        multiplier *= skillEffect(state, 'Battle tactics');
        multiplier *= itemEffect(state, 'Steel longsword');
    } else if (id === 'Strength') {
        multiplier *= skillEffect(state, 'Muscle memory');
        multiplier *= itemEffect(state, 'Dumbbells');
    } else if (skillCategories.Magic.some((member) => member === id)) {
        multiplier *= itemEffect(state, 'Sapphire charm');
    } else if (jobCategories['The Arcane Association'].some((member) => member === id)) {
        multiplier *= skillEffect(state, 'Mana control');
    } else if (skillCategories['Dark magic'].some((member) => member === id)) {
        multiplier *= state.evil;
    }
    return Math.round(10 * multiplier);
}

export function income(state: GameState, id: JobId = state.currentJob) {
    let multiplier = (1 + Math.log10(state.tasks[id].level + 1)) * skillEffect(state, "Demon's wealth");
    if (jobCategories.Military.some((member) => member === id)) multiplier *= skillEffect(state, 'Strength');
    return Math.round(jobBaseData[id].income * multiplier);
}

export function itemExpense(state: GameState, id: ItemId) {
    return Math.round(itemBaseData[id].expense *
        (skillEffect(state, 'Bargaining') * skillEffect(state, 'Intimidation')));
}

export function expense(state: GameState) {
    return state.currentMisc.reduce(
        (total, id) => total + itemExpense(state, id),
        itemExpense(state, state.currentProperty),
    );
}

export function meetsRequirement(state: GameState, id: RequirementId) {
    const rule = requirements[id];
    if (!rule || state.unlocked[id]) return true;
    switch (rule.type) {
        case 'age':
            return ageInYears(state.days) >= rule.value;
        case 'evil':
            return state.evil >= rule.value;
        case 'coins':
            return state.coins >= rule.value;
        case 'task':
            return rule.levels.every(([task, level]) => state.tasks[task].level >= level);
    }
}

export function updateUnlocks(state: GameState) {
    const newUnlocks = requirementIds.filter((id) => !state.unlocked[id] && meetsRequirement(state, id));
    if (newUnlocks.length === 0) return state;
    return { ...state, unlocked: { ...state.unlocked, ...Object.fromEntries(newUnlocks.map((id) => [id, true])) } };
}

export function nextAutoSkill(state: GameState, skippedSkills: readonly SkillId[]) {
    let lowest: SkillId | undefined;
    for (const id of skillIds) {
        if (!meetsRequirement(state, id) || skippedSkills.includes(id)) continue;
        if (!lowest || state.tasks[id].level < state.tasks[lowest].level) lowest = id;
    }
    return lowest;
}

function nextJob(state: GameState) {
    const path = Object.values(jobCategories).find((ids) => ids.includes(state.currentJob));
    const next = path?.[path.indexOf(state.currentJob) + 1];
    return next && meetsRequirement(state, next) ? next : state.currentJob;
}

function speed(state: GameState) {
    return state.paused || state.days >= lifespan(state) ? 0 :
        4 * (state.timeWarpingEnabled ? skillEffect(state, 'Time warping') : 1);
}

function train(state: GameState, id: TaskId, rate: number) {
    if (rate === 0) return;
    const task = { ...state.tasks[id], xp: state.tasks[id].xp + xpGain(state, id) * rate / updatesPerSecond };
    state.tasks[id] = task;

    let target = xpRequired(state, id);
    if (task.xp < target) return;
    let excess = task.xp - target;
    while (excess >= 0) {
        task.level += 1;
        target = xpRequired(state, id);
        if (!Number.isFinite(target)) {
            task.xp = excess;
            return;
        }
        excess -= target;
    }
    task.xp = target + excess;
}

export function tick(previous: GameState, { autoPromote = false, autoLearn = false, autoSkill }: TickOptions = {}) {
    const state = { ...previous, tasks: { ...previous.tasks } };
    state.days = Math.min(state.days + speed(state) / updatesPerSecond, lifespan(state));
    if (autoPromote) state.currentJob = nextJob(state);
    if (autoLearn && autoSkill) state.currentSkill = autoSkill;

    train(state, state.currentJob, speed(state));
    state.coins += income(state) * speed(state) / updatesPerSecond;
    train(state, state.currentSkill, speed(state));
    state.coins -= expense(state) * speed(state) / updatesPerSecond;
    if (state.coins < 0) {
        state.coins = 0;
        state.currentProperty = 'Homeless';
        state.currentMisc = [];
    }
    state.days = Math.min(state.days, lifespan(state));
    return updateUnlocks(state);
}

export function rebirth(state: GameState, embraceEvil: boolean) {
    const rule = embraceEvil ? 'Rebirth note 3' : 'Rebirth note 2';
    if (!meetsRequirement(state, rule)) return state;
    const fresh = newGame();
    for (const id of taskIds) {
        const { level, maxLevel } = state.tasks[id];
        fresh.tasks[id].maxLevel = embraceEvil ? 0 : Math.max(level, maxLevel);
    }
    fresh.unlocked = Object.fromEntries(
        permanentUnlocks.filter((id) => state.unlocked[id]).map((id) => [id, true]),
    );
    fresh.paused = state.paused;
    fresh.timeWarpingEnabled = state.timeWarpingEnabled;
    fresh.rebirthOneCount = state.rebirthOneCount + Number(!embraceEvil);
    fresh.rebirthTwoCount = state.rebirthTwoCount + Number(embraceEvil);
    fresh.evil = state.evil + (embraceEvil ? evilGain(state) : 0);
    return updateUnlocks(fresh);
}
