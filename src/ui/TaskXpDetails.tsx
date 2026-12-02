import type { ReactNode } from 'react';
import type { TaskId } from '../game/catalog.ts';
import { xpBreakdown } from '../game/engine.ts';
import type { GameState } from '../game/state.ts';
import { formatNumber } from './format.tsx';

const multiplierFormat = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 4 });

function BreakdownRow({ label, value }: { label: string; value: ReactNode }) {
    return <div className="flex items-baseline justify-between gap-3">
        <dt>{label}</dt>
        <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>;
}

export function TaskXpDetails({ id, state }: { id: TaskId; state: GameState }) {
    const { base, rebirth, happiness, happinessSources, modifiers, total } = xpBreakdown(state, id);
    const multiplier = (value: number) => '×' + multiplierFormat.format(value);

    return <>
        <h2 className="mb-1 font-semibold">XP breakdown</h2>
        <dl className="space-y-0.5 text-xs">
            <BreakdownRow label="Base XP / day" value={base} />
            {rebirth !== 1 && <BreakdownRow label="Rebirth" value={multiplier(rebirth)} />}
            {(happiness !== 1 || happinessSources.length > 0) && <BreakdownRow label="Happiness" value={multiplier(happiness)} />}
            {happinessSources.length > 0 && <div className="border-l pl-2 text-muted-foreground">
                {happinessSources.map(({ name, multiplier: value }) =>
                    <BreakdownRow key={name} label={name} value={multiplier(value)} />)}
            </div>}
            {modifiers.map(({ name, multiplier: value }) =>
                <BreakdownRow key={name} label={name} value={multiplier(value)} />)}
            <div className="mt-1 border-t pt-1 font-semibold">
                <BreakdownRow label="Total XP / day" value={<span title={String(total)}>{formatNumber(total)}</span>} />
            </div>
        </dl>
    </>;
}
