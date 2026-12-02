import { Button } from '@/components/ui/button';
import { cn } from 'cn';
import { Info } from 'lucide-react';
import { Popover } from 'radix-ui';
import type { ReactNode } from 'react';
import { descriptionFor, displayName, type ItemId, type TaskId } from '../game/catalog.ts';

export function EntryDetails({ id, className, children }: { id: TaskId | ItemId; className?: string; children?: ReactNode }) {
    const name = displayName(id);
    return <Popover.Root>
        <Popover.Trigger asChild>
            <Button type="button" variant="ghost" size="icon" className={className} aria-label={'About ' + name}>
                <Info aria-hidden="true" />
            </Button>
        </Popover.Trigger>
        <Popover.Portal>
            <Popover.Content sideOffset={6} collisionPadding={12} align="end" aria-label={name}
                className={cn('z-50 max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1.5rem)] overflow-auto rounded-md border bg-card p-3 text-sm text-foreground shadow-md', children ? 'w-76' : 'w-60')}>
                {children && <h2 className="mb-1 font-semibold">{name}</h2>}
                <p className={children ? 'text-muted-foreground' : undefined}>{descriptionFor(id)}</p>
                {children}
            </Popover.Content>
        </Popover.Portal>
    </Popover.Root>;
}
