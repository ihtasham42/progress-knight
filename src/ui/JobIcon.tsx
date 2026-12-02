import {
    Anvil, Award, BookOpen, BriefcaseBusiness, Crown, Fish, FlaskConical, HandCoins, Landmark, Orbit,
    Pickaxe, Shield, ShieldCheck, ShieldPlus, Store, Sun, Sword, Swords, Wand, WandSparkles, Wheat,
    type LucideIcon,
} from 'lucide-react';
import { jobBaseData, type JobId } from '../game/catalog.ts';
import type { JobDefinition, JobIcon as JobIconName } from '../game/definitions.ts';

const icons = {
    'hand-coins': HandCoins,
    wheat: Wheat,
    fish: Fish,
    pickaxe: Pickaxe,
    anvil: Anvil,
    store: Store,
    shield: Shield,
    sword: Sword,
    swords: Swords,
    'shield-check': ShieldCheck,
    'shield-plus': ShieldPlus,
    award: Award,
    sun: Sun,
    crown: Crown,
    'book-open': BookOpen,
    'flask-conical': FlaskConical,
    wand: Wand,
    'wand-sparkles': WandSparkles,
    orbit: Orbit,
    landmark: Landmark,
} satisfies Record<JobIconName, LucideIcon>;

export function JobIcon({ id }: { id: JobId }) {
    const { icon }: JobDefinition = jobBaseData[id];
    const Icon = icon ? icons[icon] : BriefcaseBusiness;
    return <Icon aria-hidden="true" className="size-4 shrink-0" />;
}
