import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ChevronDown, Hourglass, Pause, Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import { displayName } from '../game/catalog.ts';
import { ageInYears, expense, happiness, income, lifespan, timeWarpMultiplier, xpRequired } from '../game/engine.ts';
import { DAYS_PER_YEAR, trainingFor } from '../game/state.ts';
import type { GameView } from '../game/useGame.ts';
import { AutomationDetails } from './AutomationDetails.tsx';
import { Coins } from './format.tsx';
import { ProgressBar } from './ProgressBar.tsx';
import { StatIcon } from './StatIcon.tsx';

const financeLabel = 'text-xs text-muted-foreground';
const financeValue = 'text-base lg:text-lg';

function AgeCounter({ days }: { days: number }) {
    const years = ageInYears(days);
    const dayOfYear = Math.floor(days - years * DAYS_PER_YEAR);
    return <>
        <span className="age-counter-value">Age {years} Day {dayOfYear}</span>
        <span aria-hidden="true" className="age-counter" style={{
            '--age-days': days,
            '--days-per-year': DAYS_PER_YEAR,
        } as CSSProperties} />
    </>;
}

export function Sidebar({ game }: { game: GameView }) {
    const { state, automation } = game;
    const { life, legacy, settings } = state;
    const lastDay = lifespan(state);
    const earned = income(state);
    const spent = expense(state);
    const net = earned - spent;
    const showTasks = state.unlocked['Quick task display'];
    const showAutomation = state.unlocked.Automation;
    const tasks = [
        { id: life.job, label: 'Current job', option: 'autoPromote', control: 'Auto-promote' },
        { id: life.skill, label: 'Current skill', option: 'autoLearn', control: 'Auto-learn' },
    ] as const;
    return (
        <aside className="grid min-w-0 grid-cols-2 items-start gap-x-3 gap-y-2 rounded-md border bg-card p-3 tabular-nums lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block lg:space-y-4 lg:p-4" aria-label="Current life">
            {life.days >= lastDay && <div className="col-span-2">
                <div className="text-lg font-semibold text-destructive">Age has caught up to you</div>
                <div className="text-sm text-muted-foreground">Your age has met your lifespan, use the amulet to rebirth before you pass away</div>
            </div>}
            <div className="col-span-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-base lg:text-lg">
                        <Hourglass className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <AgeCounter key={game.lifeRevision} days={life.days} />
                    </div>
                    <div className="text-sm text-muted-foreground">Lifespan: {ageInYears(lastDay)} years</div>
                </div>
                <Button variant="outline" id="pauseButton" onClick={game.togglePause} className="h-10 lg:h-9">
                    {settings.paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                    {settings.paused ? 'Play' : 'Pause'}
                </Button>
            </div>
            <div className="col-span-2 grid min-w-0 grid-cols-2 items-start gap-x-3 gap-y-1 lg:block lg:space-y-1.5">
                <dl className="min-w-0">
                    <dt className={financeLabel}>Balance</dt>
                    <dd className={financeValue}><Coins value={life.coins} /></dd>
                </dl>
                <details className="group min-w-0">
                    <summary className="block cursor-pointer list-none rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                        <span className={financeLabel + ' flex items-center gap-1'}>
                            Net / day
                            <ChevronDown aria-hidden="true" className="size-3.5 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                        </span>
                        <span className={financeValue + ' block'}>
                            <b className={net > 0 ? 'text-income' : 'text-destructive'}>{net > 0 ? '+' : net < 0 ? '−' : ''}</b>
                            <Coins value={Math.abs(net)} />
                        </span>
                    </summary>
                    <dl className="mt-0.5 space-y-1 border-t pt-1.5 text-sm">
                        <div className="flex flex-wrap justify-between gap-x-2">
                            <dt className="text-muted-foreground">Income</dt><dd><Coins value={earned} /></dd>
                        </div>
                        <div className="flex flex-wrap justify-between gap-x-2">
                            <dt className="text-muted-foreground">Expenses</dt><dd><Coins value={spent} /></dd>
                        </div>
                    </dl>
                </details>
            </div>
            {(showTasks || showAutomation) && tasks.map(({ id, label, option, control }) => {
                const { level, xp } = trainingFor(state, id);
                return <div key={option} className="col-span-2 min-w-0 space-y-1" role="group" aria-label={label}>
                    {showTasks && <ProgressBar key={game.lifeRevision} id={id} level={level} label={displayName(id) + ' Lv. ' + level}
                        progress={xp / xpRequired(state, id) * 100} active />}
                    <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
                        <span className="text-muted-foreground">{label}</span>
                        {showAutomation && <div className="flex items-center gap-0.5">
                            <label className="flex min-h-8 cursor-pointer items-center gap-2 lg:min-h-6">
                                <Checkbox checked={automation[option]}
                                    onCheckedChange={(checked) => game.configure({ [option]: checked === true })} />
                                {control}
                            </label>
                            <AutomationDetails option={option} label={control} />
                        </div>}
                    </div>
                </div>;
            })}
            <div>
                <div className="flex items-center gap-1.5 text-base lg:text-lg"><StatIcon stat="happiness" /><span><span className="text-happiness">Happiness: </span>{happiness(state).toFixed(1)}</span></div>
                <div className="hidden text-sm text-muted-foreground lg:block">Affects all xp gain</div>
            </div>
            {state.unlocked['Evil info'] && <div>
                <div className="flex items-center gap-1.5 text-base lg:text-lg"><StatIcon stat="evil" /><span><span className="text-destructive">Evil: </span>{legacy.evil.toFixed(1)}</span></div>
                <div className="hidden text-sm text-muted-foreground lg:block">Affects dark magic xp gain</div>
            </div>}
            {state.unlocked['Time warping info'] && <div>
                <div className="flex items-center gap-1.5 text-base lg:text-lg"><StatIcon stat="timeWarp" /><span>Time warping: ×{timeWarpMultiplier(state).toFixed(2)}</span></div>
                <div className="hidden text-sm text-muted-foreground lg:block">Affects game speed</div>
                <Button variant="outline" className="mt-2" onClick={game.toggleWarp}>
                    {settings.timeWarp ? 'Disable warp' : 'Enable warp'}
                </Button>
            </div>}
        </aside>
    );
}
