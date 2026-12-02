import { CircleDot, Flame, HeartPulse, ReceiptText, Smile, TimerReset, Zap } from 'lucide-react';
import type { Modifier } from '../game/definitions.ts';

type Stat = Modifier['stat'] | 'evil';

const icons = {
    xp: [Zap, 'text-net'],
    income: [CircleDot, 'text-income'],
    expense: [ReceiptText, 'text-orange-800 dark:text-orange-300'],
    happiness: [Smile, 'text-happiness'],
    evilGain: [Flame, 'text-destructive'],
    evil: [Flame, 'text-destructive'],
    lifespan: [HeartPulse, 'text-income'],
    timeWarp: [TimerReset, 'text-net'],
} as const;

export function StatIcon({ stat }: { stat?: Stat }) {
    if (!stat) return null;
    const [Icon, color] = icons[stat];
    return <Icon aria-hidden="true" className={color + ' size-4 shrink-0'} />;
}
