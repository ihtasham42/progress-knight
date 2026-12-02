import { displayName, hasRequirement, itemIds, jobCategories, jobIds, skillCategories, skillIds, type RequirementId } from '../game/catalog.ts';

const amuletLabels = {
    'Rebirth tab': 'A strange amulet',
    'Rebirth note 1': 'The etching',
    'Rebirth note 2': 'The eye opens',
    'Rebirth note 3': 'The amulet speaks',
} as const;
const sectionUnlocks = {
    Jobs: new Set<RequirementId>([...Object.keys(jobCategories).filter(hasRequirement), ...jobIds]),
    Skills: new Set<RequirementId>([...Object.keys(skillCategories).filter(hasRequirement), ...skillIds]),
    Shop: new Set<RequirementId>(['Shop', ...itemIds]),
    Amulet: new Set<RequirementId>(Object.keys(amuletLabels).filter(hasRequirement)),
    Settings: new Set<RequirementId>(),
};

const names = new Map<RequirementId, string>([['Shop', 'Shop opens']]);
for (const id of [...jobIds, ...skillIds, ...itemIds]) names.set(id, displayName(id));
for (const id of Object.keys(amuletLabels) as (keyof typeof amuletLabels)[]) names.set(id, amuletLabels[id]);

export function noticesFor(section: keyof typeof sectionUnlocks, unseen: readonly RequirementId[]) {
    return unseen.filter((id) => sectionUnlocks[section].has(id));
}

export function unlockLabels(ids: readonly RequirementId[]) {
    return ids.map((id) => names.get(id) ?? id).join(', ');
}
