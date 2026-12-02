import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { CSSProperties } from 'react';
import {
    displayName, hasRequirement, headerRowColors, isJob, jobCategories, skillBaseData, type TaskId,
} from '../game/catalog.ts';
import type { SkillDefinition } from '../game/definitions.ts';
import { income, skillEffect, xpGain, xpRequired } from '../game/engine.ts';
import { bestLevelFor, trainingFor } from '../game/state.ts';
import type { GameView } from '../game/useGame.ts';
import { EntryDetails } from './EntryDetails.tsx';
import { ProgressBar } from './ProgressBar.tsx';
import { StatIcon } from './StatIcon.tsx';
import { RequirementText, ValueCell } from './TaskValues.tsx';
import { Coins, formatNumber } from './format.tsx';

const columns = {
    level: 'Level',
    income: 'Pay / day',
    effect: 'Effect',
    xp: 'XP / day',
    remaining: 'XP to next level',
    best: 'Best level',
    skip: 'Skip auto-learn',
};

function SkillEffect({ id, game }: { id: keyof typeof skillBaseData; game: GameView }) {
    const skill: SkillDefinition = skillBaseData[id];
    return <span className="inline-flex items-center gap-1.5">
        <StatIcon stat={skill.modifiers[0]?.stat} />
        <span>×{skillEffect(game.state, id).toFixed(2)} {skill.description}</span>
    </span>;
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
    const name = displayName(id);
    return (
        <TableRow role="row" className="task-entry">
            <TableCell role="cell" className="task-action">
                <div className="flex items-center gap-1">
                    <ProgressBar label={name} level={level} progress={xp / required * 100} active={id === current}
                        id={id} onClick={() => job ? game.selectJob(id) : game.selectSkill(id)} />
                    <EntryDetails id={id} className="size-10 md:hidden" />
                </div>
            </TableCell>
            <ValueCell label={columns.level}>{level}</ValueCell>
            <ValueCell label={job ? columns.income : columns.effect}>
                {job ? <Coins value={income(state, id)} /> : <SkillEffect id={id} game={game} />}
            </ValueCell>
            <ValueCell label={columns.xp}>{formatNumber(xpGain(state, id))}</ValueCell>
            <ValueCell label={columns.remaining}>{formatNumber(Math.round(required - xp))}</ValueCell>
            {showMax && <ValueCell label={columns.best}>{bestLevelFor(state, id)}</ValueCell>}
            {!job && showSkip && <ValueCell label={columns.skip}><Checkbox aria-label={'Skip ' + name}
                className="my-1"
                checked={automation.skippedSkills.includes(id)} onCheckedChange={(checked) => game.skipSkill(id, checked === true)} />
            </ValueCell>}
        </TableRow>
    );
}

export function TaskTable({ game, categories }: { game: GameView; categories: Record<string, readonly TaskId[]> }) {
    const { state, automation } = game;
    const jobs = categories === jobCategories;
    const showMax = state.legacy.rebirths.eye > 0;
    const showSkip = !jobs && automation.autoLearn;
    const headings = [
        columns.level, jobs ? columns.income : columns.effect,
        columns.xp, columns.remaining, ...(showMax ? [columns.best] : []), ...(showSkip ? [columns.skip] : []),
    ];
    const columnCount = headings.length + 1;
    return (
        <div className="space-y-4">
            {Object.entries(categories).map(([category, ids]) => {
                if (hasRequirement(category) && !state.unlocked[category]) return null;
                const nextLocked = ids.find((id) => !state.unlocked[id]);
                return <Table key={category} role="table" className="task-table tabular-nums md:table-fixed" aria-label={category}>
                    <TableHeader role="rowgroup" className="task-group task-table-header [&_tr]:border-b-0">
                        <TableRow role="row" className="task-group-heading border-0"
                            style={{ '--task-category-color': headerRowColors[category], backgroundColor: 'var(--task-header-background)' } as CSSProperties}>
                            <TableHead scope="col" role="columnheader" className="px-3 font-semibold text-white md:h-11 md:w-48">
                                {category}
                            </TableHead>
                            {headings.map((heading) => <TableHead key={heading} scope="col" role="columnheader"
                                className="text-xs font-medium whitespace-normal text-white/95">
                                {heading}
                            </TableHead>)}
                        </TableRow>
                    </TableHeader>
                    <TableBody role="rowgroup" className="task-group">
                        {ids.filter((id) => state.unlocked[id]).map((id) =>
                            <TaskRow key={id} {...{ id, game, showMax, showSkip }} />)}
                        {nextLocked && <TableRow role="row" className="task-requirement">
                            <TableCell role="cell" colSpan={columnCount} className="whitespace-normal text-muted-foreground">
                                <RequirementText id={nextLocked} state={state} />
                            </TableCell>
                        </TableRow>}
                    </TableBody>
                </Table>;
            })}
        </div>
    );
}
