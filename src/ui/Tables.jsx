import { Fragment } from 'react';
import {
    displayName, headerRowColors, itemBaseData, itemCategories, jobCategories, requirements, skillBaseData, tooltips,
} from '../game/catalog.js';
import { income, isItemActive, itemExpense, skillEffect, xpGain, xpRequired } from '../game/engine.js';
import { Coins, formatNumber } from './format.jsx';

export function ProgressBar({ label, progress, active, id, onClick }) {
    const fill = <><span className={'progress-fill' + (active ? ' current' : '')} style={{ width: progress + '%' }} />
        <span className="progress-text">{label}</span></>;
    if (!onClick) return <div className="progress-bar quick-progress">{fill}</div>;
    return (
        <button type="button" className="progress-bar tooltip task-button" onClick={onClick}
            aria-label={label} aria-pressed={active}>
            {fill}
            <span className="tooltipText">{tooltips[id]}</span>
        </button>
    );
}

function CategoryHeader({ category, children }) {
    return (
        <tr className="category-header" style={{ backgroundColor: headerRowColors[category] }}>
            <th scope="col" className="category-name">{category}</th>
            {children}
        </tr>
    );
}

function RequirementRow({ id, state, columns }) {
    if (!id) return null;
    const rule = requirements[id];
    let description;
    if (rule.type === 'task') {
        description = rule.levels
            .filter(([task, needed]) => state.tasks[task].level < needed)
            .map(([task, needed]) => displayName(task) + ' level ' + formatNumber(state.tasks[task].level) + '/' + formatNumber(needed))
            .join(', ');
    } else if (rule.type === 'evil') {
        description = <span className="evil-text">{formatNumber(rule.value)} evil</span>;
    } else {
        description = <Coins value={rule.value} />;
    }
    return <tr><td className="muted" colSpan={columns}>Required: {description}</td></tr>;
}

function TaskRow({ id, game, isJob, showMax, showSkip }) {
    const { state, automation } = game;
    const task = state.tasks[id];
    const required = xpRequired(state, id);
    const current = isJob ? state.currentJob : state.currentSkill;
    return (
        <tr>
            <td><ProgressBar label={displayName(id)} progress={task.xp / required * 100} active={id === current}
                id={id} onClick={() => (isJob ? game.selectJob : game.selectSkill)(id)} /></td>
            <td>{task.level}</td>
            <td>{isJob ? <Coins value={income(state, id)} /> :
                'x' + skillEffect(state, id).toFixed(2) + ' ' + skillBaseData[id].description}</td>
            <td>{formatNumber(xpGain(state, id))}</td>
            <td>{formatNumber(Math.round(required - task.xp))}</td>
            {showMax && <td>{task.maxLevel}</td>}
            {showSkip && <td><input type="checkbox" aria-label={'Skip ' + displayName(id)} checked={automation.skippedSkills.includes(id)}
                onChange={(event) => game.skipSkill(id, event.target.checked)} /></td>}
        </tr>
    );
}

export function TaskTable({ game, categories }) {
    const { state, automation } = game;
    const isJob = categories === jobCategories;
    const showMax = state.rebirthOneCount > 0;
    const showSkip = !isJob && automation.autoLearn;
    return (
        <table className="w3-table w3-bordered" aria-label={isJob ? 'Jobs' : 'Skills'}>
            <tbody>
                {Object.entries(categories).map(([category, ids]) => {
                    if (requirements[category] && !state.unlocked[category]) return null;
                    return <Fragment key={category}>
                        <CategoryHeader category={category}>
                            <th scope="col">Level</th>
                            <th scope="col">{isJob ? 'Income/day' : 'Effect'}</th>
                            <th scope="col">Xp/day</th>
                            <th scope="col">Xp left</th>
                            {showMax && <th scope="col">Max level</th>}
                            {showSkip && <th scope="col">Skip</th>}
                        </CategoryHeader>
                        {ids.filter((id) => state.unlocked[id]).map((id) =>
                            <TaskRow key={id} {...{ id, game, isJob, showMax, showSkip }} />)}
                        <RequirementRow id={ids.find((id) => !state.unlocked[id])} state={state}
                            columns={5 + Number(showMax) + Number(showSkip)} />
                    </Fragment>;
                })}
            </tbody>
        </table>
    );
}

export function Shop({ game }) {
    const { state } = game;
    return (
        <table className="w3-table w3-bordered" aria-label="Shop">
            <tbody>
                {Object.entries(itemCategories).map(([category, ids]) => {
                    const isProperty = category === 'Properties';
                    return <Fragment key={category}>
                        <CategoryHeader category={category}>
                            <th scope="col" className="shop-active">Active</th>
                            <th scope="col" className="shop-effect">Effect</th>
                            <th scope="col">Expense/day</th>
                        </CategoryHeader>
                        {ids.filter((id) => state.unlocked[id]).map((id) => {
                            const price = itemExpense(state, id);
                            const active = isItemActive(state, id);
                            const { effect, description } = itemBaseData[id];
                            return <tr key={id}>
                                <td>
                                    <button className="button item-button tooltip" aria-label={displayName(id)} aria-pressed={active}
                                        disabled={state.coins < price}
                                        onClick={() => (isProperty ? game.selectProperty : game.toggleMisc)(id)}>
                                        {displayName(id)}<span className="tooltipText">{tooltips[id]}</span>
                                    </button>
                                </td>
                                <td><div className="item-status" aria-label={active ? 'Active' : 'Inactive'}>
                                    <span style={{ backgroundColor: active ? headerRowColors[category] : 'white' }} />
                                </div></td>
                                <td>x{effect.toFixed(1)} {isProperty ? 'Happiness' : description}</td>
                                <td><Coins value={price} /></td>
                            </tr>;
                        })}
                        <RequirementRow id={ids.find((id) => !state.unlocked[id])} state={state} columns={4} />
                    </Fragment>;
                })}
            </tbody>
        </table>
    );
}
