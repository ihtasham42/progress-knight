import type { JobId, MiscId, PropertyId, RequirementId, SkillId, TaskId } from './catalog.ts';

export const DAYS_PER_YEAR = 365;

export interface Training {
    level: number;
    xp: number;
}

interface Life {
    days: number;
    coins: number;
    job: JobId;
    skill: SkillId;
    property: PropertyId;
    items: MiscId[];
    training: Partial<Record<TaskId, Training>>;
}

interface Legacy {
    evil: number;
    rebirths: { eye: number; evil: number };
    bestLevels: Partial<Record<TaskId, number>>;
}

export interface GameState {
    life: Life;
    legacy: Legacy;
    settings: { paused: boolean; timeWarp: boolean };
    unlocked: Partial<Record<RequirementId, true>>;
}

const untrained: Readonly<Training> = { level: 0, xp: 0 };

export function trainingFor(state: GameState, id: TaskId): Readonly<Training> {
    return state.life.training[id] ?? untrained;
}

export function bestLevelFor(state: GameState, id: TaskId) {
    return state.legacy.bestLevels[id] ?? 0;
}

export function newGame(): GameState {
    return {
        life: {
            coins: 0,
            days: 14 * DAYS_PER_YEAR,
            job: 'Beggar',
            skill: 'Concentration',
            property: 'Homeless',
            items: [],
            training: {},
        },
        legacy: { evil: 0, rebirths: { eye: 0, evil: 0 }, bestLevels: {} },
        settings: { paused: false, timeWarp: true },
        unlocked: {},
    };
}
