import { TableCell } from '@/components/ui/table';
import type { ReactNode } from 'react';
import { displayName, requirements, type RequirementId } from '../game/catalog.ts';
import { requiredAge } from '../game/engine.ts';
import { trainingFor, type GameState } from '../game/state.ts';
import { Coins, formatNumber } from './format.tsx';

export function RequirementText({ id, state }: { id: RequirementId; state: GameState }) {
    const rule = requirements[id];
    if (!rule) return null;
    let description: ReactNode;
    if (rule.type === 'task') {
        description = rule.levels
            .filter(([task, needed]) => trainingFor(state, task).level < needed)
            .map(([task, needed]) => displayName(task) + ' level ' + formatNumber(trainingFor(state, task).level) + '/' + formatNumber(needed))
            .join(', ');
    } else if (rule.type === 'evil') {
        description = <span className="text-destructive">{formatNumber(rule.value)} evil</span>;
    } else if (rule.type === 'age') {
        description = 'Age ' + formatNumber(requiredAge(state, rule));
    } else {
        description = <Coins value={rule.value} />;
    }
    return <>Required: {description}</>;
}

export function ValueCell({ label, children }: { label: string; children: ReactNode }) {
    return <TableCell role="cell" className="task-value whitespace-normal">
        <span className="block text-xs text-muted-foreground md:hidden">{label}</span>
        {children}
    </TableCell>;
}
