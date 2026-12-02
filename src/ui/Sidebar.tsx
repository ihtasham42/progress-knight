import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { displayName } from '../game/catalog.ts';
import { ageInYears, expense, happiness, income, lifespan, timeWarpMultiplier, xpRequired } from '../game/engine.ts';
import { DAYS_PER_YEAR, trainingFor } from '../game/state.ts';
import type { GameView } from '../game/useGame.ts';
import { Coins } from './format.tsx';
import { ProgressBar } from './Tables.tsx';

export function Sidebar({ game }: { game: GameView }) {
    const { state, automation } = game;
    const { life, legacy, settings } = state;
    const years = ageInYears(life.days);
    const lastDay = lifespan(state);
    const earned = income(state);
    const spent = expense(state);
    const net = earned - spent;
    return (
        <aside className="space-y-4 rounded-md border bg-card p-4 tabular-nums" aria-label="Current life">
            {life.days >= lastDay && <div>
                <div className="text-lg font-semibold text-destructive">Age has caught up to you</div>
                <div className="text-sm text-muted-foreground">Your age has met your lifespan, use the amulet to rebirth before you pass away</div>
            </div>}
            <div>
                <div className="text-lg">Age {years} Day {Math.floor(life.days - years * DAYS_PER_YEAR)}</div>
                <div className="text-sm text-muted-foreground">Lifespan: {ageInYears(lastDay)} years</div>
            </div>
            <div className="flex items-center gap-3">
                <Button variant="outline" id="pauseButton" onClick={game.togglePause}>{settings.paused ? 'Play' : 'Pause'}</Button>
                {state.unlocked.Automation && <div className="space-y-1 text-sm">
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
            <div>
                <div className="text-lg"><Coins value={life.coins} /></div>
                <div className="text-sm text-muted-foreground">Balance (in coins)</div>
                <ul className="mt-2 space-y-1 text-sm">
                    <li><span className="text-net">Net/day: </span>
                        <b className={net > 0 ? 'text-income' : 'text-destructive'}>{net > 0 ? '+' : net < 0 ? '-' : ''}</b>
                        <Coins value={Math.abs(net)} /></li>
                    <li><span className="text-income">Income/day: </span><Coins value={earned} /></li>
                    <li><span className="text-destructive">Expense/day: </span><Coins value={spent} /></li>
                </ul>
            </div>
            {state.unlocked['Quick task display'] && ([[life.job, 'Current job'], [life.skill, 'Current skill']] as const)
                .map(([id, label]) => {
                    const { level, xp } = trainingFor(state, id);
                    return <div key={label}>
                        <ProgressBar label={displayName(id) + ' lvl ' + level} progress={xp / xpRequired(state, id) * 100} active />
                        <div className="mt-1 text-sm text-muted-foreground">{label}</div>
                    </div>;
                })}
            <div>
                <div className="text-lg"><span className="text-happiness">Happiness: </span>{happiness(state).toFixed(1)}</div>
                <div className="text-sm text-muted-foreground">Affects all xp gain</div>
            </div>
            {state.unlocked['Evil info'] && <div>
                <div className="text-lg"><span className="text-destructive">Evil: </span>{legacy.evil.toFixed(1)}</div>
                <div className="text-sm text-muted-foreground">Affects dark magic xp gain</div>
            </div>}
            {state.unlocked['Time warping info'] && <div>
                <div className="text-lg">Time warping: x{timeWarpMultiplier(state).toFixed(2)}</div>
                <div className="text-sm text-muted-foreground">Affects game speed</div>
                <Button variant="outline" className="mt-2" onClick={game.toggleWarp}>
                    {settings.timeWarp ? 'Disable warp' : 'Enable warp'}
                </Button>
            </div>}
        </aside>
    );
}
