import type { ReactNode } from 'react';
import { descriptionFor, displayName, type ItemId, type TaskId } from '../game/catalog.ts';
import { InfoPopover } from './InfoPopover.tsx';

export function EntryDetails({ id, className, triggerLabel, children }: {
    id: TaskId | ItemId;
    className?: string;
    triggerLabel?: string;
    children?: ReactNode;
}) {
    return <InfoPopover label={triggerLabel ?? 'About ' + displayName(id)} className={className}
        contentClassName={children ? 'w-56 p-2.5' : undefined}>
        {children ?? <p>{descriptionFor(id)}</p>}
    </InfoPopover>;
}
