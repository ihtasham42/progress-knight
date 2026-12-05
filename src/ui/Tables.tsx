import { Checkbox } from '@/components/ui/checkbox';
import { TableCell, TableRow } from '@/components/ui/table';
import {
    displayName, hasRequirement, isJob, jobCategories, skillBaseData, type TaskId,
} from '../game/catalog.ts';
import type { SkillDefinition } from '../game/definitions.ts';
import { income, skillEffect, xpGain, xpRequired } from '../game/engine.ts';
import { bestLevelFor, trainingFor } from '../game/state.ts';
import type { GameView } from '../game/useGame.ts';
import { CategoryTable, type CategoryColumn } from './CategoryTable.tsx';
import { EntryDetails } from './EntryDetails.tsx';
import { ProgressBar } from './ProgressBar.tsx';
import { StatIcon } from './StatIcon.tsx';
import { RequirementText, ValueCell } from './TaskValues.tsx';
import { Coins, formatNumber } from './format.tsx';
import { TaskXpDetails } from './TaskXpDetails.tsx';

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
        <span><span className="whitespace-nowrap">×{skillEffect(game.state, id).toFixed(2)}</span> {skill.description}</span>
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
                <ProgressBar key={game.lifeRevision} label={name} level={level} progress={xp / required * 100} active={id === current}
                    id={id} onClick={() => job ? game.selectJob(id) : game.selectSkill(id)} />
            </TableCell>
            <ValueCell label={columns.level}>{level}</ValueCell>
            <ValueCell label={job ? columns.income : columns.effect}>
                {job ? <Coins value={income(state, id)} /> : <SkillEffect id={id} game={game} />}
            </ValueCell>
            <ValueCell label={columns.xp}>
                <div className="flex items-center gap-1 whitespace-nowrap">
                    <span>{formatNumber(xpGain(state, id))}</span>
                    <EntryDetails id={id} triggerLabel={'XP breakdown for ' + name}
                        className="size-9 text-muted-foreground md:size-7">
                        <TaskXpDetails id={id} state={state} />
                    </EntryDetails>
                </div>
            </ValueCell>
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
    const columnsAfterName: CategoryColumn[] = [
        { label: columns.level, widthClass: showSkip ? 'md:w-12 xl:w-14' : 'md:w-14' },
        { label: jobs ? columns.income : columns.effect },
        { label: columns.xp, widthClass: 'md:w-24' },
        { label: columns.remaining, widthClass: showSkip ? 'md:w-18 xl:w-27' : 'md:w-23 xl:w-27' },
        ...(showMax ? [{ label: columns.best, widthClass: showSkip ? 'md:w-13 xl:w-16' : 'md:w-16' }] : []),
        ...(showSkip ? [{ label: columns.skip, widthClass: 'md:w-12 xl:w-17' }] : []),
    ];
    return (
        <div className="space-y-4">
            {Object.entries(categories).map(([category, ids]) => {
                if (hasRequirement(category) && !state.unlocked[category]) return null;
                const nextLocked = ids.find((id) => !state.unlocked[id]);
                const headings = [{ label: category, widthClass: 'md:w-52 xl:w-60' }, ...columnsAfterName];
                return <CategoryTable key={category} category={category} columns={headings}>
                    {ids.filter((id) => state.unlocked[id]).map((id) =>
                        <TaskRow key={id} {...{ id, game, showMax, showSkip }} />)}
                    {nextLocked && <TableRow role="row" className="task-requirement">
                        <TableCell role="cell" colSpan={headings.length} className="whitespace-normal text-muted-foreground">
                            <RequirementText id={nextLocked} state={state} />
                        </TableCell>
                    </TableRow>}
                </CategoryTable>;
            })}
        </div>
    );
}
