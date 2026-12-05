import {
    itemBaseData, jobBaseData, jobCategories, permanentUnlocks, requirementIds, requirements,
    skillBaseData, skillIds, taskIds,
    type ItemId, type JobId, type RequirementId, type SkillId, type TaskId,
} from './catalog.ts';
import type { AgeRequirement } from './definitions.ts';
import { globalMultiplier, happinessModifierDetails, incomeMultiplier, xpModifierDetails, xpMultiplier } from './modifiers.ts';
import { bestLevelFor, DAYS_PER_YEAR, newGame, trainingFor, type GameState } from './state.ts';

export { isItemActive, skillEffect } from './modifiers.ts';

export const TICK_MS = 50;
const updatesPerSecond = 1000 / TICK_MS;
const baseLifespan = 70 * DAYS_PER_YEAR;
const baseXpPerDay = 10;
const taskData = { ...jobBaseData, ...skillBaseData };

interface TickOptions {
    autoPromote?: boolean;
    autoLearn?: boolean;
    autoSkill?: SkillId;
}

export function happiness(state: GameState) {
    return globalMultiplier(state, 'happiness');
}

export function evilGain(state: GameState) {
    return globalMultiplier(state, 'evilGain');
}

export function lifespan(state: GameState) {
    return globalMultiplier(state, 'lifespan', baseLifespan);
}

export function timeWarpMultiplier(state: GameState) {
    return globalMultiplier(state, 'timeWarp');
}

export function ageInYears(days: number) {
    return Math.floor(days / DAYS_PER_YEAR);
}

export function requiredAge(state: GameState, rule: AgeRequirement) {
    if (rule.firstLifeValue === undefined) return rule.value;
    const { rebirths, evil, bestLevels } = state.legacy;
    return rebirths.eye > 0 || rebirths.evil > 0 || evil > 0 || Object.keys(bestLevels).length > 0
        ? rule.value
        : rule.firstLifeValue;
}

export function xpRequired(state: GameState, id: TaskId) {
    const { level } = trainingFor(state, id);
    return Math.round(taskData[id].maxXp * (level + 1) * Math.pow(1.01, level));
}

export function xpGain(state: GameState, id: TaskId) {
    const initial = rebirthXpMultiplier(state, id) * happiness(state);
    return Math.round(baseXpPerDay * xpMultiplier(state, id, initial));
}

function rebirthXpMultiplier(state: GameState, id: TaskId) {
    return 1 + bestLevelFor(state, id) / 10;
}

export function xpBreakdown(state: GameState, id: TaskId) {
    return {
        base: baseXpPerDay,
        rebirth: rebirthXpMultiplier(state, id),
        happiness: happiness(state),
        happinessSources: happinessModifierDetails(state),
        modifiers: xpModifierDetails(state, id),
        total: xpGain(state, id),
    };
}

export function income(state: GameState, id: JobId = state.life.job) {
    const initial = 1 + Math.log10(trainingFor(state, id).level + 1);
    return Math.round(jobBaseData[id].income * incomeMultiplier(state, id, initial));
}

export function itemExpense(state: GameState, id: ItemId) {
    return Math.round(itemBaseData[id].expense * globalMultiplier(state, 'expense'));
}

export function expense(state: GameState) {
    return state.life.items.reduce(
        (total, id) => total + itemExpense(state, id),
        itemExpense(state, state.life.property),
    );
}

export function meetsRequirement(state: GameState, id: RequirementId) {
    const rule = requirements[id];
    if (!rule || state.unlocked[id]) return true;
    switch (rule.type) {
        case 'age':
            return ageInYears(state.life.days) >= requiredAge(state, rule);
        case 'evil':
            return state.legacy.evil >= rule.value;
        case 'coins':
            return state.life.coins >= rule.value;
        case 'task':
            return rule.levels.every(([task, level]) => trainingFor(state, task).level >= level);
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
        if (!lowest || trainingFor(state, id).level < trainingFor(state, lowest).level) lowest = id;
    }
    return lowest;
}

function nextJob(state: GameState) {
    const path = jobCategories[jobBaseData[state.life.job].category];
    const next = path[path.indexOf(state.life.job) + 1];
    return next && meetsRequirement(state, next) ? next : state.life.job;
}

function speed(state: GameState) {
    return state.settings.paused || state.life.days >= lifespan(state) ? 0 :
        4 * (state.settings.timeWarp ? timeWarpMultiplier(state) : 1);
}

function train(state: GameState, id: TaskId, rate: number) {
    if (rate === 0) return;
    const current = trainingFor(state, id);
    const xp = current.xp + xpGain(state, id) * rate / updatesPerSecond;
    if (xp === 0 && current.level === 0) return;
    const task = { level: current.level, xp };
    state.life.training[id] = task;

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
    const state: GameState = { ...previous, life: { ...previous.life, training: { ...previous.life.training } } };
    state.life.days = Math.min(state.life.days + speed(state) / updatesPerSecond, lifespan(state));
    if (autoPromote) state.life.job = nextJob(state);
    if (autoLearn && autoSkill && meetsRequirement(state, autoSkill)) state.life.skill = autoSkill;

    train(state, state.life.job, speed(state));
    state.life.coins += income(state) * speed(state) / updatesPerSecond;
    train(state, state.life.skill, speed(state));
    state.life.coins -= expense(state) * speed(state) / updatesPerSecond;
    if (state.life.coins < 0) {
        state.life.coins = 0;
        state.life.property = 'Homeless';
        state.life.items = [];
    }
    state.life.days = Math.min(state.life.days, lifespan(state));
    return updateUnlocks(state);
}

export function rebirth(state: GameState, embraceEvil: boolean) {
    const rule = embraceEvil ? 'Rebirth note 3' : 'Rebirth note 2';
    if (!meetsRequirement(state, rule)) return state;
    const fresh = newGame();
    if (!embraceEvil) {
        for (const id of taskIds) {
            const best = Math.max(trainingFor(state, id).level, bestLevelFor(state, id));
            if (best > 0) fresh.legacy.bestLevels[id] = best;
        }
    }
    fresh.unlocked = Object.fromEntries(
        permanentUnlocks.filter((id) => state.unlocked[id]).map((id) => [id, true]),
    );
    fresh.settings = state.settings;
    fresh.legacy.rebirths = {
        eye: state.legacy.rebirths.eye + Number(!embraceEvil),
        evil: state.legacy.rebirths.evil + Number(embraceEvil),
    };
    fresh.legacy.evil = state.legacy.evil + (embraceEvil ? evilGain(state) : 0);
    return updateUnlocks(fresh);
}
