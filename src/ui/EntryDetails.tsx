import { Button } from '@/components/ui/button';
import { cn } from 'cn';
import { Info } from 'lucide-react';
import { Popover } from 'radix-ui';
import type { ReactNode } from 'react';
import { descriptionFor, displayName, type ItemId, type TaskId } from '../game/catalog.ts';

export function EntryDetails({ id, className, triggerLabel, children }: {
    id: TaskId | ItemId;
    className?: string;
    triggerLabel?: string;
    children?: ReactNode;
}) {
    const name = displayName(id);
    return <Popover.Root>
        <Popover.Trigger asChild>
            <Button type="button" variant="ghost" size="icon" className={className} aria-label={triggerLabel ?? 'About ' + name}>
                <Info aria-hidden="true" />
            </Button>
        </Popover.Trigger>
        <Popover.Portal>
            <Popover.Content sideOffset={6} collisionPadding={12} align="end" aria-label={triggerLabel ?? name}
                className={cn('z-50 max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1.5rem)] overflow-auto rounded-md border bg-card text-sm text-foreground shadow-md', children ? 'w-56 p-2.5' : 'w-60 p-3')}>
                {children ?? <p>{descriptionFor(id)}</p>}
            </Popover.Content>
        </Popover.Portal>
    </Popover.Root>;
}
