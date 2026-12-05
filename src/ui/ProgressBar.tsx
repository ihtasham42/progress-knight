import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from 'cn';
import { useState, type CSSProperties } from 'react';
import { descriptionFor, type TaskId } from '../game/catalog.ts';
import { TaskIcon } from './TaskIcon.tsx';

interface ProgressBarProps {
    id: TaskId;
    label: string;
    level: number;
    progress: number;
    active: boolean;
    onClick?: () => void;
}

export function ProgressBar({ id, label, level, progress, active, onClick }: ProgressBarProps) {
    const [position, setPosition] = useState({ id, level, wraps: 0 });
    let wraps = position.wraps;
    if (position.id !== id || position.level !== level) {
        wraps = position.id === id && level > position.level ? position.wraps + 1 : 0;
        setPosition({ id, level, wraps });
    }
    const percent = Math.max(0, Math.min(100, progress));
    const ratio = percent / 100;
    const fillStyle = {
        '--fill-ratio': ratio,
        '--fill-position': wraps + Math.min(ratio, 0.999999),
    } as CSSProperties;
    const fill = <>
        <span key={id} data-slot="progress-fill" aria-hidden="true"
            className={cn('task-progress-fill absolute inset-0 origin-left',
                active ? 'bg-progress-active' : 'bg-progress-fill')}
            style={fillStyle} />
        <span className="task-progress-label relative z-1 mx-1 flex min-w-0 items-center gap-1.5 rounded-sm px-1.5 py-0.5 font-medium">
            <TaskIcon id={id} />
            <span className="truncate">{label}</span>
        </span>
    </>;
    if (!onClick) return <div role="progressbar" aria-label={label} aria-valuenow={Math.round(percent)}
        className="relative flex h-8 w-full items-center overflow-hidden rounded-sm bg-progress-track text-sm text-white">
        {fill}
    </div>;
    return <Tooltip>
        <TooltipTrigger asChild>
            <Button type="button" variant="ghost" onClick={onClick} aria-label={label} aria-pressed={active}
                className="relative h-10 w-full min-w-0 justify-start overflow-hidden rounded-sm bg-progress-track p-0 text-white hover:bg-progress-track/85 hover:text-white md:h-8 dark:hover:bg-progress-track/85">
                {fill}
            </Button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8} className="hidden max-w-60 md:block">{descriptionFor(id)}</TooltipContent>
    </Tooltip>;
}
