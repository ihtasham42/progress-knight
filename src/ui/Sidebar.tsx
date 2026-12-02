import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ChevronDown, Hourglass, Pause, Play } from 'lucide-react';
import { displayName } from '../game/catalog.ts';
import { ageInYears, expense, happiness, income, lifespan, timeWarpMultiplier, xpRequired } from '../game/engine.ts';
import { DAYS_PER_YEAR, trainingFor } from '../game/state.ts';
import type { GameView } from '../game/useGame.ts';
import { Coins } from './format.tsx';
import { ProgressBar } from './ProgressBar.tsx';
import { StatIcon } from './StatIcon.tsx';

export function Sidebar({ game }: { game: GameView }) {
    const { state, automation } = game;
    const { life, legacy, settings } = state;
    const years = ageInYears(life.days);
    const lastDay = lifespan(state);
    const earned = income(state);
    const spent = expense(state);
    const net = earned - spent;
    return (
        <aside className="grid min-w-0 grid-cols-2 items-start gap-x-3 gap-y-2 rounded-md border bg-card p-3 tabular-nums lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block lg:space-y-4 lg:p-4" aria-label="Current life">
            {life.days >= lastDay && <div className="col-span-2">
                <div className="text-lg font-semibold text-destructive">Age has caught up to you</div>
                <div className="text-sm text-muted-foreground">Your age has met your lifespan, use the amulet to rebirth before you pass away</div>
            </div>}
            <div>
                <div className="flex items-center gap-1.5 text-base lg:text-lg"><Hourglass className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />Age {years} Day {Math.floor(life.days - years * DAYS_PER_YEAR)}</div>
                <div className="text-sm text-muted-foreground">Lifespan: {ageInYears(lastDay)} years</div>
            </div>
            <div className="min-w-0 space-y-1.5">
                <div>
                    <div className="text-xs text-muted-foreground">Balance</div>
                    <div className="text-base lg:text-lg"><Coins value={life.coins} /></div>
                </div>
                <details className="group rounded-md border bg-background/40">
                    <summary className="grid min-h-10 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 rounded-md px-2 py-1.5 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                        <span className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 text-sm">
                            <span className="font-medium">Net / day</span>
                            <span>
                                <b className={net > 0 ? 'text-income' : 'text-destructive'}>{net > 0 ? '+' : net < 0 ? '−' : ''}</b>
                                <Coins value={Math.abs(net)} />
                            </span>
                        </span>
                        <ChevronDown aria-hidden="true" className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                    </summary>
                    <dl className="space-y-1 border-t px-2 py-1.5 text-sm">
                        <div className="flex flex-wrap justify-between gap-x-2">
                            <dt className="text-muted-foreground">Income</dt><dd><Coins value={earned} /></dd>
                        </div>
                        <div className="flex flex-wrap justify-between gap-x-2">
                            <dt className="text-muted-foreground">Expenses</dt><dd><Coins value={spent} /></dd>
                        </div>
                    </dl>
                </details>
            </div>
            <div className="col-span-2 flex flex-wrap items-center gap-3 lg:flex-nowrap">
                <Button variant="outline" id="pauseButton" onClick={game.togglePause} className="h-10 lg:h-9">
                    {settings.paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                    {settings.paused ? 'Play' : 'Pause'}
                </Button>
                {state.unlocked.Automation && <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm lg:block lg:space-y-1">
                    <label className="flex cursor-pointer items-center gap-2">
                        <Checkbox checked={automation.autoPromote}
                            onCheckedChange={(checked) => game.configure({ autoPromote: checked === true })} />
                        Auto-promote
                    </label>
                    <label className="flex cursor-pointer items-center gap-2">
                        <Checkbox checked={automation.autoLearn}
                            onCheckedChange={(checked) => game.configure({ autoLearn: checked === true })} />
                        Auto-learn
                    </label>
                </div>}
            </div>
            {state.unlocked['Quick task display'] && ([[life.job, 'Current job'], [life.skill, 'Current skill']] as const)
                .map(([id, label]) => {
                    const { level, xp } = trainingFor(state, id);
                    return <div key={label}>
                        <ProgressBar id={id} level={level} label={displayName(id) + ' Lv. ' + level} progress={xp / xpRequired(state, id) * 100} active />
                        <div className="mt-1 text-sm text-muted-foreground">{label}</div>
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
