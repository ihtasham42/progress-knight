import {
    Anvil, Award, BookOpen, Brain, BriefcaseBusiness, Crown, Droplet, Droplets, Dumbbell, Eye, Fish, Flame,
    FlaskConical, Flower2, Focus, Gauge, Gem, HandCoins, Handshake, HeartPulse, Infinity, Landmark, LockKeyhole, Map, Orbit,
    Pickaxe, Shield, ShieldCheck, ShieldPlus, Skull, Store, Sun, Sword, Swords, TimerReset, Wand, WandSparkles, Wheat,
    type LucideIcon,
} from 'lucide-react';
import { isJob, jobBaseData, skillBaseData, type TaskId } from '../game/catalog.ts';
import type { JobDefinition, JobIcon, SkillDefinition, SkillIcon } from '../game/definitions.ts';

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
    focus: Focus,
    gauge: Gauge,
    handshake: Handshake,
    flower: Flower2,
    dumbbell: Dumbbell,
    map: Map,
    brain: Brain,
    droplet: Droplet,
    infinity: Infinity,
    'timer-reset': TimerReset,
    'heart-pulse': HeartPulse,
    eye: Eye,
    lock: LockKeyhole,
    skull: Skull,
    flame: Flame,
    droplets: Droplets,
    gem: Gem,
} satisfies Record<JobIcon | SkillIcon, LucideIcon>;

export function TaskIcon({ id }: { id: TaskId }) {
    const entry: JobDefinition | SkillDefinition = isJob(id) ? jobBaseData[id] : skillBaseData[id];
    const Icon = entry.icon ? icons[entry.icon] : isJob(id) ? BriefcaseBusiness : BookOpen;
    return <Icon aria-hidden="true" className="size-4 shrink-0" />;
}
