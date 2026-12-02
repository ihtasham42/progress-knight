import { Button } from '@/components/ui/button';
import { Info } from 'lucide-react';
import { Popover } from 'radix-ui';
import { descriptionFor, displayName, type ItemId, type TaskId } from '../game/catalog.ts';

export function EntryDetails({ id, className }: { id: TaskId | ItemId; className?: string }) {
    const name = displayName(id);
    return <Popover.Root>
        <Popover.Trigger asChild>
            <Button type="button" variant="ghost" size="icon" className={className} aria-label={'About ' + name}>
                <Info aria-hidden="true" />
            </Button>
        </Popover.Trigger>
        <Popover.Portal>
            <Popover.Content sideOffset={6} collisionPadding={12} align="end" aria-label={name}
                className="z-50 w-60 rounded-md border bg-card p-3 text-sm text-foreground shadow-md">
                {descriptionFor(id)}
            </Popover.Content>
        </Popover.Portal>
    </Popover.Root>;
}
