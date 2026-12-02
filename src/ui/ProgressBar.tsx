import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from 'cn';
import type { CSSProperties } from 'react';
import { descriptionFor, isJob, type TaskId } from '../game/catalog.ts';
import { JobIcon } from './JobIcon.tsx';

interface ProgressBarProps {
    id: TaskId;
    label: string;
    level: number;
    progress: number;
    active: boolean;
    onClick?: () => void;
}

export function ProgressBar({ id, label, level, progress, active, onClick }: ProgressBarProps) {
    const percent = Math.max(0, Math.min(100, progress));
    const fillStyle = { '--fill-ratio': percent / 100 } as CSSProperties;
    const track = active ?
        'border-progress-selected-edge bg-progress-selected-track hover:bg-progress-selected-track dark:hover:bg-progress-selected-track' :
        'border-transparent bg-progress-track hover:bg-progress-track/85 dark:hover:bg-progress-track/85';
    const fill = <>
        <span key={id + ':' + level} data-slot="progress-fill" aria-hidden="true"
            className={cn('task-progress-fill absolute inset-0 origin-left transition-transform duration-[850ms] ease-linear motion-reduce:transition-none',
                active ? 'bg-progress-active' : 'bg-progress-fill')}
            style={fillStyle} />
        <span className="relative z-1 flex min-w-0 items-center gap-1.5 px-2 text-shadow-[0_1px_2px_#000]">
            {isJob(id) && <JobIcon id={id} />}
            <span className="truncate">{label}</span>
        </span>
    </>;
    if (!onClick) return <div role="progressbar" aria-label={label} aria-valuenow={Math.round(percent)}
        className={cn('relative flex h-8 w-full items-center overflow-hidden rounded-sm border text-sm text-white', track)}>
        {fill}
    </div>;
    return <Tooltip>
        <TooltipTrigger asChild>
            <Button type="button" variant="ghost" onClick={onClick} aria-label={label} aria-pressed={active}
                className={cn('relative h-10 w-full min-w-0 justify-start overflow-hidden rounded-sm border p-0 text-white hover:text-white md:h-8 md:w-44',
                    track)}>
                {fill}
            </Button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8} className="hidden max-w-60 md:block">{descriptionFor(id)}</TooltipContent>
    </Tooltip>;
}
