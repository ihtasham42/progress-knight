export type AgeRequirement = { type: 'age'; value: number; firstLifeValue?: number };

export type Requirement<Task extends string = string> =
    | { type: 'task'; levels: readonly (readonly [Task, number])[] }
    | AgeRequirement
    | { type: 'coins' | 'evil'; value: number };

export const levels = <Task extends string>(...levels: readonly (readonly [Task, number])[]) =>
    ({ type: 'task', levels } as const);
export const age = (value: number, firstLifeValue?: number): AgeRequirement => ({ type: 'age', value, firstLifeValue });
export const coins = (value: number) => ({ type: 'coins', value } as const);
export const evil = (value: number) => ({ type: 'evil', value } as const);

export interface Unlock {
    requirement: Requirement;
    permanent?: boolean;
}

export interface Category {
    color: string;
    unlock?: Unlock;
}

export type GlobalStat = 'expense' | 'happiness' | 'evilGain' | 'lifespan' | 'timeWarp';

type Target =
    | { kind: 'job' | 'skill' }
    | { category: string }
    | { task: string };

export type Modifier =
    | { stat: 'xp' | 'income'; order?: number; target?: Target }
    | { stat: GlobalStat; order?: number };

interface ContentDefinition {
    name: string;
    category: string;
    tooltip: string;
    unlock?: Unlock;
    legacyId?: string;
}

export type JobIcon =
    | 'hand-coins' | 'wheat' | 'fish' | 'pickaxe' | 'anvil' | 'store'
    | 'shield' | 'sword' | 'swords' | 'shield-check' | 'shield-plus' | 'award' | 'sun' | 'crown'
    | 'book-open' | 'flask-conical' | 'wand' | 'wand-sparkles' | 'orbit' | 'landmark';

export interface JobDefinition extends ContentDefinition {
    icon?: JobIcon;
    maxXp: number;
    income: number;
}

export const linear = (perLevel: number) => ({ type: 'linear', perLevel } as const);
export const logarithmic = (base: number, divisor = 1, minimum = 0) =>
    ({ type: 'logarithmic', base, divisor, minimum } as const);

export type SkillIcon =
    | 'focus' | 'gauge' | 'handshake' | 'flower' | 'dumbbell' | 'map' | 'brain'
    | 'droplet' | 'infinity' | 'timer-reset' | 'heart-pulse' | 'eye' | 'lock' | 'skull'
    | 'flame' | 'droplets' | 'gem';

export interface SkillDefinition extends ContentDefinition {
    icon?: SkillIcon;
    maxXp: number;
    effect: ReturnType<typeof linear> | ReturnType<typeof logarithmic>;
    description: string;
    modifiers: readonly Modifier[];
}

export interface ItemDefinition extends ContentDefinition {
    slot: 'property' | 'equipment';
    expense: number;
    savingsDays?: number;
    effect: number;
    description: string;
    modifiers: readonly Modifier[];
}
