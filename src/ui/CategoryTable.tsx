import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from 'cn';
import type { CSSProperties, ReactNode } from 'react';
import { headerRowColors } from '../game/catalog.ts';

export interface CategoryColumn {
    label: string;
    widthClass?: string;
}

export function CategoryTable({ category, label = category, columns, children }: {
    category: string;
    label?: string;
    columns: readonly CategoryColumn[];
    children: ReactNode;
}) {
    return <Table role="table" className="task-table tabular-nums md:table-fixed" aria-label={label}>
        <TableHeader role="rowgroup" className="task-group task-table-header [&_tr]:border-b-0">
            <TableRow role="row" className="task-group-heading border-0"
                style={{ '--task-category-color': headerRowColors[category], backgroundColor: 'var(--task-header-background)' } as CSSProperties}>
                {columns.map(({ label: heading, widthClass }, index) => <TableHead key={heading} scope="col" role="columnheader"
                    className={cn(index === 0 ? 'px-3 font-semibold text-white md:h-11' : 'text-xs font-medium whitespace-normal text-white/95', widthClass)}>
                    {heading}
                </TableHead>)}
            </TableRow>
        </TableHeader>
        <TableBody role="rowgroup" className="task-group">{children}</TableBody>
    </Table>;
}
