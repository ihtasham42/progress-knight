import type { ReactNode } from 'react';
import type { TaskId } from '../game/catalog.ts';
import { xpBreakdown } from '../game/engine.ts';
import type { GameState } from '../game/state.ts';
import { formatNumber } from './format.tsx';

const multiplierFormat = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 4 });

function BreakdownRow({ label, value }: { label: ReactNode; value: ReactNode }) {
    return <div className="flex items-baseline justify-between gap-3">
        <dt>{label}</dt>
        <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>;
}

export function TaskXpDetails({ id, state }: { id: TaskId; state: GameState }) {
    const { base, bestLevel, rebirth, happiness, happinessSources, modifiers, total } = xpBreakdown(state, id);
    const multiplier = (value: number) => '×' + multiplierFormat.format(value);

    return <section className="mt-3 space-y-2 border-t pt-3" aria-label="XP breakdown">
        <h3 className="font-semibold">XP breakdown</h3>
        <dl className="space-y-1">
            <BreakdownRow label="Base XP / day" value={base} />
            <BreakdownRow label={<>Rebirth <span className="text-xs text-muted-foreground">(best level {bestLevel})</span></>}
                value={multiplier(rebirth)} />
            <BreakdownRow label="Happiness" value={multiplier(happiness)} />
            {happinessSources.length > 0 && <div className="border-l pl-2 text-xs text-muted-foreground">
                {happinessSources.map(({ name, multiplier: value }) =>
                    <BreakdownRow key={name} label={name} value={multiplier(value)} />)}
            </div>}
            {modifiers.map(({ name, multiplier: value }) =>
                <BreakdownRow key={name} label={name} value={multiplier(value)} />)}
            <div className="mt-2 border-t pt-2 font-semibold">
                <BreakdownRow label="Total XP / day" value={<span title={String(total)}>{formatNumber(total)}</span>} />
            </div>
        </dl>
        <p className="text-xs text-muted-foreground">Multiply the base rate by each bonus, then round once. The indented sources are already included in Happiness.</p>
    </section>;
}
