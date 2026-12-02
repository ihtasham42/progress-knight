import { Button } from '@/components/ui/button';
import { cn } from 'cn';
import { Info } from 'lucide-react';
import { Popover } from 'radix-ui';
import type { ReactNode } from 'react';

export function InfoPopover({ label, className, contentClassName, children }: {
    label: string;
    className?: string;
    contentClassName?: string;
    children: ReactNode;
}) {
    return <Popover.Root>
        <Popover.Trigger asChild>
            <Button type="button" variant="ghost" size="icon" className={className} aria-label={label}>
                <Info aria-hidden="true" />
            </Button>
        </Popover.Trigger>
        <Popover.Portal>
            <Popover.Content sideOffset={6} collisionPadding={12} align="end" aria-label={label}
                className={cn('z-50 w-60 max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1.5rem)] overflow-auto rounded-md border bg-card p-3 text-sm text-foreground shadow-md', contentClassName)}>
                {children}
            </Popover.Content>
        </Popover.Portal>
    </Popover.Root>;
}
