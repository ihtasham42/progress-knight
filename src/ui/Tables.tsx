import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from 'cn';
import type { ReactNode } from 'react';
import {
    descriptionFor, displayName, hasRequirement, headerRowColors, isJob, isProperty, itemBaseData, itemCategories,
    jobCategories, requirements, skillBaseData, type RequirementId, type TaskId,
} from '../game/catalog.ts';
import { income, isItemActive, itemExpense, skillEffect, xpGain, xpRequired } from '../game/engine.ts';
import { bestLevelFor, trainingFor, type GameState } from '../game/state.ts';
import type { GameView } from '../game/useGame.ts';
import { Coins, formatNumber } from './format.tsx';

type ProgressBarProps = {
    label: string;
    progress: number;
    active: boolean;
} & ({ id: TaskId; onClick: () => void } | { id?: never; onClick?: never });

export function ProgressBar({ label, progress, active, id, onClick }: ProgressBarProps) {
    const fill = <>
        <span className={cn('absolute inset-y-0 left-0', active ? 'bg-progress-active' : 'bg-progress-fill')}
            style={{ width: Math.max(0, Math.min(100, progress)) + '%' }} aria-hidden="true" />
        <span className="relative z-1 truncate px-2 text-shadow-[0_1px_2px_#000]">{label}</span>
    </>;
    if (!onClick) return <div className="relative flex h-8 w-full max-w-58 items-center overflow-hidden rounded-sm bg-progress-track text-sm text-white">
        {fill}
    </div>;
    return <Tooltip>
        <TooltipTrigger asChild>
            <Button type="button" variant="ghost" onClick={onClick} aria-label={label} aria-pressed={active}
                className="relative h-8 w-50 justify-start overflow-hidden rounded-sm bg-progress-track p-0 text-white hover:bg-progress-track/85 hover:text-white dark:hover:bg-progress-track/85">
                {fill}
            </Button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8} className="max-w-60">{descriptionFor(id)}</TooltipContent>
    </Tooltip>;
}

function CategoryHeader({ category, children }: { category: string; children: ReactNode }) {
    return (
        <TableRow className="[&_th]:font-semibold [&_th]:text-white" style={{ backgroundColor: `color-mix(in srgb, ${headerRowColors[category]} 76%, black)` }}>
            <TableHead scope="col" className="w-62.5">{category}</TableHead>
            {children}
        </TableRow>
    );
}

function RequirementRow({ id, state, columns }: { id?: RequirementId; state: GameState; columns: number }) {
    const rule = id && requirements[id];
    if (!rule) return null;
    let description;
    if (rule.type === 'task') {
        description = rule.levels
            .filter(([task, needed]) => trainingFor(state, task).level < needed)
            .map(([task, needed]) => displayName(task) + ' level ' + formatNumber(trainingFor(state, task).level) + '/' + formatNumber(needed))
            .join(', ');
    } else if (rule.type === 'evil') {
        description = <span className="text-destructive">{formatNumber(rule.value)} evil</span>;
    } else if (rule.type === 'age') {
        description = 'Age ' + formatNumber(rule.value);
    } else {
        description = <Coins value={rule.value} />;
    }
    return <TableRow><TableCell className="pl-4 whitespace-normal text-muted-foreground" colSpan={columns}>
        Required: {description}
    </TableCell></TableRow>;
}

function TaskRow({ id, game, showMax, showSkip }: {
    id: TaskId;
    game: GameView;
    showMax: boolean;
    showSkip: boolean;
}) {
    const { state, automation } = game;
    const { level, xp } = trainingFor(state, id);
    const required = xpRequired(state, id);
    const job = isJob(id);
    const current = job ? state.life.job : state.life.skill;
    return (
        <TableRow>
            <TableCell><ProgressBar label={displayName(id)} progress={xp / required * 100} active={id === current}
                id={id} onClick={() => job ? game.selectJob(id) : game.selectSkill(id)} /></TableCell>
            <TableCell>{level}</TableCell>
            <TableCell>{job ? <Coins value={income(state, id)} /> :
                'x' + skillEffect(state, id).toFixed(2) + ' ' + skillBaseData[id].description}</TableCell>
            <TableCell>{formatNumber(xpGain(state, id))}</TableCell>
            <TableCell>{formatNumber(Math.round(required - xp))}</TableCell>
            {showMax && <TableCell>{bestLevelFor(state, id)}</TableCell>}
            {!job && showSkip && <TableCell><Checkbox aria-label={'Skip ' + displayName(id)}
                checked={automation.skippedSkills.includes(id)} onCheckedChange={(checked) => game.skipSkill(id, checked === true)} />
            </TableCell>}
        </TableRow>
    );
}

export function TaskTable({ game, categories }: { game: GameView; categories: Record<string, readonly TaskId[]> }) {
    const { state, automation } = game;
    const jobs = categories === jobCategories;
    const showMax = state.legacy.rebirths.eye > 0;
    const showSkip = !jobs && automation.autoLearn;
    return (
        <Table className="min-w-125 tabular-nums" aria-label={jobs ? 'Jobs' : 'Skills'}>
            {Object.entries(categories).map(([category, ids]) => {
                if (hasRequirement(category) && !state.unlocked[category]) return null;
                return <TableBody key={category}>
                    <CategoryHeader category={category}>
                        <TableHead scope="col">Level</TableHead>
                        <TableHead scope="col">{jobs ? 'Income/day' : 'Effect'}</TableHead>
                        <TableHead scope="col">Xp/day</TableHead>
                        <TableHead scope="col">Xp left</TableHead>
                        {showMax && <TableHead scope="col">Max level</TableHead>}
                        {showSkip && <TableHead scope="col">Skip</TableHead>}
                    </CategoryHeader>
                    {ids.filter((id) => state.unlocked[id]).map((id) =>
                        <TaskRow key={id} {...{ id, game, showMax, showSkip }} />)}
                    <RequirementRow id={ids.find((id) => !state.unlocked[id])} state={state}
                        columns={5 + Number(showMax) + Number(showSkip)} />
                </TableBody>;
            })}
        </Table>
    );
}

export function Shop({ game }: { game: GameView }) {
    const { state } = game;
    return (
        <Table className="min-w-120 tabular-nums" aria-label="Shop">
            {Object.entries(itemCategories).map(([category, ids]) => <TableBody key={category}>
                <CategoryHeader category={category}>
                    <TableHead scope="col" className="w-25">Active</TableHead>
                    <TableHead scope="col" className="w-62.5">Effect</TableHead>
                    <TableHead scope="col">Expense/day</TableHead>
                </CategoryHeader>
                {ids.filter((id) => state.unlocked[id]).map((id) => {
                    const price = itemExpense(state, id);
                    const disabled = state.life.coins < price;
                    const active = isItemActive(state, id);
                    const property = isProperty(id);
                    const { effect, description } = itemBaseData[id];
                    return <TableRow key={id}>
                        <TableCell>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <span className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-ring"
                                        tabIndex={disabled ? 0 : undefined}>
                                        <Button variant="outline" className="w-50" aria-label={displayName(id)}
                                            aria-pressed={active} disabled={disabled}
                                            onClick={() => property ? game.selectProperty(id) : game.toggleMisc(id)}>
                                            {displayName(id)}
                                        </Button>
                                    </span>
                                </TooltipTrigger>
                                <TooltipContent side="right" sideOffset={8} className="max-w-60">{descriptionFor(id)}</TooltipContent>
                            </Tooltip>
                        </TableCell>
                        <TableCell>
                            <span role="img" aria-label={active ? 'Active' : 'Inactive'}
                                className="inline-flex size-8 items-center justify-center rounded-full border border-input">
                                <span className="size-4 rounded-full"
                                    style={{ backgroundColor: active ? headerRowColors[category] : undefined }} />
                            </span>
                        </TableCell>
                        <TableCell>x{effect.toFixed(1)} {description}</TableCell>
                        <TableCell><Coins value={price} /></TableCell>
                    </TableRow>;
                })}
                <RequirementRow id={ids.find((id) => !state.unlocked[id])} state={state} columns={4} />
            </TableBody>)}
        </Table>
    );
}
