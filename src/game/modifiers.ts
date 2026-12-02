import {
    displayName, isJob, isProperty, isTask, isTaskCategory, itemBaseData, itemIds, jobBaseData, jobIds, skillBaseData, skillIds, taskIds,
    type ItemId, type JobId, type SkillId, type TaskId,
} from './catalog.ts';
import type { GlobalStat, Modifier, SkillDefinition } from './definitions.ts';
import { trainingFor, type GameState } from './state.ts';

type Source =
    | { kind: 'skill'; id: SkillId }
    | { kind: 'item'; id: ItemId }
    | { kind: 'evil' };

type AppliedModifier = { source: Source; effect: Modifier };

function fromSource(source: Source, effects: readonly Modifier[]): AppliedModifier[] {
    return effects.map((effect) => ({ source, effect }));
}

const modifiers = [
    ...skillIds.flatMap((id) => fromSource({ kind: 'skill', id }, skillBaseData[id].modifiers)),
    ...itemIds.flatMap((id) => fromSource({ kind: 'item', id }, itemBaseData[id].modifiers)),
    ...fromSource({ kind: 'evil' }, [{ stat: 'xp', target: { category: 'Dark magic' }, order: 70 }]),
].sort((a, b) => (a.effect.order ?? 100) - (b.effect.order ?? 100));

for (const { effect } of modifiers) {
    if (!('target' in effect) || !effect.target) continue;
    const target = effect.target;
    if (('task' in target && !isTask(target.task)) ||
        ('category' in target && !isTaskCategory(target.category))) {
        throw new Error('Unknown modifier target: ' + JSON.stringify(target));
    }
}

function matches(effect: Modifier, id: TaskId) {
    if (!('target' in effect) || !effect.target) return true;
    const target = effect.target;
    if ('task' in target) return target.task === id;
    if ('kind' in target) return target.kind === (isJob(id) ? 'job' : 'skill');
    const category = isJob(id) ? jobBaseData[id].category : skillBaseData[id].category;
    return target.category === category;
}

const xpModifiers = new Map(taskIds.map((id) =>
    [id, modifiers.filter(({ effect }) => effect.stat === 'xp' && matches(effect, id))]));
const incomeModifiers = new Map(jobIds.map((id) =>
    [id, modifiers.filter(({ effect }) => effect.stat === 'income' && matches(effect, id))]));
const globalStats = ['expense', 'happiness', 'evilGain', 'lifespan', 'timeWarp'] as const;
const globalModifiers = new Map(globalStats.map((stat) =>
    [stat, modifiers.filter(({ effect }) => effect.stat === stat)]));

export function skillEffect(state: GameState, id: SkillId) {
    const { effect }: SkillDefinition = skillBaseData[id];
    const { level } = trainingFor(state, id);
    if (effect.type === 'linear') return 1 + effect.perLevel * level;
    const scaled = Math.log(level + 1) / Math.log(effect.base);
    return Math.max(effect.minimum, 1 + scaled / effect.divisor);
}

export function isItemActive(state: GameState, id: ItemId) {
    return isProperty(id) ? state.life.property === id : state.life.items.includes(id);
}

function sourceMultiplier(state: GameState, source: Source) {
    switch (source.kind) {
        case 'skill': return skillEffect(state, source.id);
        case 'item': return isItemActive(state, source.id) ? itemBaseData[source.id].effect : 1;
        case 'evil': return state.legacy.evil;
    }
}

function product(state: GameState, active: readonly AppliedModifier[] = [], initial = 1) {
    return active.reduce((value, { source }) => value * sourceMultiplier(state, source), initial);
}

export function xpMultiplier(state: GameState, task: TaskId, initial: number) {
    return product(state, xpModifiers.get(task), initial);
}

function describeModifiers(state: GameState, active: readonly AppliedModifier[] = []) {
    return active.map(({ source }) => ({
        name: source.kind === 'evil' ? 'Evil' : displayName(source.id),
        multiplier: sourceMultiplier(state, source),
    })).filter(({ multiplier }) => multiplier !== 1);
}

export function xpModifierDetails(state: GameState, task: TaskId) {
    return describeModifiers(state, xpModifiers.get(task));
}

export function happinessModifierDetails(state: GameState) {
    return describeModifiers(state, globalModifiers.get('happiness'));
}

export function incomeMultiplier(state: GameState, job: JobId, initial: number) {
    return product(state, incomeModifiers.get(job), initial);
}

export function globalMultiplier(state: GameState, stat: GlobalStat, initial = 1) {
    return product(state, globalModifiers.get(stat), initial);
}
