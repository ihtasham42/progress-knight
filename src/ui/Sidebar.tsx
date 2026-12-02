import type { GameView } from '../game/useGame.ts';
import { displayName } from '../game/catalog.ts';
import { ageInYears, DAYS_PER_YEAR, expense, happiness, income, lifespan, skillEffect, xpRequired } from '../game/engine.ts';
import { Coins } from './format.tsx';
import { ProgressBar } from './Tables.tsx';

export function Sidebar({ game }: { game: GameView }) {
    const { state, automation } = game;
    const years = ageInYears(state.days);
    const lastDay = lifespan(state);
    const earned = income(state);
    const spent = expense(state);
    const net = earned - spent;
    return (
        <aside className="panel w3-padding life-panel" aria-label="Current life">
            {state.days >= lastDay && <div className="sidebar-element">
                <div className="death-title">Age has caught up to you</div>
                <div className="muted">Your age has met your lifespan, use the amulet to rebirth before you pass away</div>
            </div>}
            <div className="life-stat">Age {years} Day {Math.floor(state.days - years * DAYS_PER_YEAR)}</div>
            <div className="sidebar-element muted">Lifespan: {ageInYears(lastDay)} years</div>
            <div className="sidebar-element life-controls">
                <button className="w3-button button" id="pauseButton" onClick={game.togglePause}>
                    {state.paused ? 'Play' : 'Pause'}
                </button>
                {state.unlocked.Automation && <div>
                    <label>Auto-promote <input type="checkbox" checked={automation.autoPromote}
                        onChange={(event) => game.configure({ autoPromote: event.target.checked })} /></label>
                    <label>Auto-learn <input type="checkbox" checked={automation.autoLearn}
                        onChange={(event) => game.configure({ autoLearn: event.target.checked })} /></label>
                </div>}
            </div>
            <div className="life-stat"><Coins value={state.coins} /></div>
            <div className="muted">Balance (in coins)</div>
            <ul className="sidebar-element balance-details">
                <li><span className="net-label">Net/day: </span>
                    <b className={net > 0 ? 'income-label' : 'expense-label'}>{net > 0 ? '+' : net < 0 ? '-' : ''}</b>
                    <Coins value={Math.abs(net)} /></li>
                <li><span className="income-label">Income/day: </span><Coins value={earned} /></li>
                <li><span className="expense-label">Expense/day: </span><Coins value={spent} /></li>
            </ul>
            {state.unlocked['Quick task display'] && ([[state.currentJob, 'Current job'], [state.currentSkill, 'Current skill']] as const)
                .map(([id, label]) => <div className="sidebar-element" key={label}>
                    <ProgressBar label={displayName(id) + ' lvl ' + state.tasks[id].level}
                        progress={state.tasks[id].xp / xpRequired(state, id) * 100} active />
                    <div className="muted">{label}</div>
                </div>)}
            <div className="life-stat"><span className="happiness-label">Happiness: </span>{happiness(state).toFixed(1)}</div>
            <div className="sidebar-element muted">Affects all xp gain</div>
            {state.unlocked['Evil info'] && <>
                <div className="life-stat"><span className="evil-text">Evil: </span>{state.evil.toFixed(1)}</div>
                <div className="sidebar-element muted">Affects dark magic xp gain</div>
            </>}
            {state.unlocked['Time warping info'] && <>
                <div className="life-stat">Time warping: x{skillEffect(state, 'Time warping').toFixed(2)}</div>
                <div className="sidebar-element muted">Affects game speed</div>
                <button className="w3-button button sidebar-element" onClick={game.toggleWarp}>
                    {state.timeWarpingEnabled ? 'Disable warp' : 'Enable warp'}
                </button>
            </>}
        </aside>
    );
}
