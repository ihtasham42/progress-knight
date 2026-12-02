import { age, coins, evil, levels, type Category, type Requirement, type Unlock } from './definitions.ts';
import { jobBaseData } from './content/jobs.ts';
import { skillBaseData } from './content/skills.ts';
import { itemBaseData } from './content/items.ts';

export { itemBaseData, jobBaseData, skillBaseData };

const jobGroups = {
    "Common work": { color: "#55a630" },
    "Military": { color: "#e63946" },
    "The Arcane Association": { color: "#C71585", unlock: { requirement: levels(["Concentration", 200], ["Meditation", 200]) } },
} satisfies Record<string, Category>;

const skillGroups = {
    "Fundamentals": { color: "#4a4e69" },
    "Combat": { color: "#ff704d" },
    "Magic": { color: "#875F9A" },
    "Dark magic": { color: "#73000f", unlock: { requirement: evil(1) } },
} satisfies Record<string, Category>;

const itemGroups = {
    "Properties": { color: "#219ebc" },
    "Misc": { color: "#b56576" },
} satisfies Record<string, Category>;

export const eyeRebirthRequirement = age(65, 55);

const featureUnlocks = {
    "Shop": { requirement: coins(itemBaseData["Tent"].expense * 50), permanent: true },
    "Rebirth tab": { requirement: age(25) },
    "Rebirth note 1": { requirement: age(45) },
    "Rebirth note 2": { requirement: eyeRebirthRequirement },
    "Rebirth note 3": { requirement: age(200) },
    "Evil info": { requirement: evil(1) },
    "Time warping info": { requirement: levels(["Mage", 10]) },
    "Automation": { requirement: age(20), permanent: true },
    "Quick task display": { requirement: age(20), permanent: true },
} satisfies Record<string, Unlock>;

export type JobId = keyof typeof jobBaseData;
export type SkillId = keyof typeof skillBaseData;
export type TaskId = JobId | SkillId;
export type ItemId = keyof typeof itemBaseData;
type ItemIn<Slot extends string> = {
    [Id in ItemId]: typeof itemBaseData[Id]['slot'] extends Slot ? Id : never
}[ItemId];
export type PropertyId = ItemIn<'property'>;
export type MiscId = ItemIn<'equipment'>;
export type RequirementId = TaskId | ItemId | keyof typeof featureUnlocks |
    keyof typeof jobGroups | keyof typeof skillGroups | keyof typeof itemGroups;

function keys<T extends object>(object: T) {
    return Object.keys(object) as (keyof T & string)[];
}

function groupMembers<Id extends string, Group extends string>(
    groups: Record<Group, Category>,
    entries: Record<Id, { category: NoInfer<Group> }>,
): Record<Group, Id[]> {
    const result = Object.fromEntries(keys(groups).map((group) => [group, [] as Id[]])) as Record<Group, Id[]>;
    for (const id of keys(entries)) result[entries[id].category].push(id);
    return result;
}

const groups = { ...jobGroups, ...skillGroups, ...itemGroups };
export const jobCategories = groupMembers(jobGroups, jobBaseData);
export const skillCategories = groupMembers(skillGroups, skillBaseData);
export const itemCategories = groupMembers(itemGroups, itemBaseData);
export const headerRowColors = Object.fromEntries(Object.entries(groups).map(([id, group]) => [id, group.color]));

export const jobIds = keys(jobBaseData);
export const skillIds = keys(skillBaseData);
export const taskIds: readonly TaskId[] = [...jobIds, ...skillIds];
export const itemIds = keys(itemBaseData);
export const propertyIds = itemIds.filter(isProperty);
export const equipmentIds = itemIds.filter((id): id is MiscId => !isProperty(id));
const entities = { ...jobBaseData, ...skillBaseData, ...itemBaseData };

function contentUnlock(entry: { name: string; unlock?: Unlock; expense?: number; savingsDays?: number }): Unlock {
    return entry.unlock ?? {
        requirement: entry.expense === undefined ? levels() : coins(entry.expense * (entry.savingsDays ?? 0)),
    };
}

const unlocks: Partial<Record<RequirementId, Unlock>> = { ...featureUnlocks };
for (const id of keys(groups)) {
    const group: Category = groups[id];
    if (group.unlock) unlocks[id] = group.unlock;
}
for (const id of keys(entities)) unlocks[id] = contentUnlock(entities[id]);

function validRequirement(rule: Requirement): rule is Requirement<TaskId> {
    return rule.type !== 'task' || rule.levels.every(([id]) => isTask(id));
}

export const requirementIds = keys(unlocks);
export const requirements: Partial<Record<RequirementId, Requirement<TaskId>>> = {};
export const permanentUnlocks: RequirementId[] = [];
for (const id of requirementIds) {
    const unlock = unlocks[id];
    if (!unlock) continue;
    const { requirement, permanent } = unlock;
    if (!validRequirement(requirement)) throw new Error('Unknown prerequisite for ' + id);
    requirements[id] = requirement;
    if (permanent) permanentUnlocks.push(id);
}

const legacyNames = new Map<string, TaskId | ItemId>();
const originalNames = new Map<string, string>();
for (const id of keys(entities)) {
    const entry: { name: string; legacyId?: string } = entities[id];
    if (!entry.legacyId) continue;
    legacyNames.set(entry.legacyId, id);
    originalNames.set(id, entry.legacyId);
}

export function currentId(id: string) {
    return legacyNames.get(id) ?? id;
}

export function previousId(id: string) {
    return originalNames.get(id);
}

export function displayName(id: TaskId | ItemId) {
    return entities[id].name;
}

export function descriptionFor(id: TaskId | ItemId) {
    return entities[id].tooltip;
}

export function isTask(id: string): id is TaskId {
    return Object.hasOwn(jobBaseData, id) || Object.hasOwn(skillBaseData, id);
}

export function isJob(id: TaskId): id is JobId {
    return Object.hasOwn(jobBaseData, id);
}

export function isProperty(id: ItemId): id is PropertyId {
    return itemBaseData[id].slot === 'property';
}

export function hasRequirement(id: string): id is RequirementId {
    return Object.hasOwn(requirements, id);
}

export function isTaskCategory(id: string) {
    return Object.hasOwn(jobGroups, id) || Object.hasOwn(skillGroups, id);
}
