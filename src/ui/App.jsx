import { useState } from 'react';
import { jobCategories, skillCategories } from '../game/catalog.js';
import { useGame } from '../game/useGame.js';
import { Amulet } from './Amulet.jsx';
import { Settings } from './Settings.jsx';
import { Sidebar } from './Sidebar.jsx';
import { Shop, TaskTable } from './Tables.jsx';

const sections = [
    ['Jobs'],
    ['Skills'],
    ['Shop', 'Shop'],
    ['Amulet', 'Rebirth tab'],
    ['Settings'],
];

export function App() {
    const game = useGame();
    const [section, setSection] = useState('Jobs');
    const [dark, setDark] = useState(true);
    const openJobs = () => setSection('Jobs');

    return (
        <div className={'game-page' + (dark ? ' dark' : '')}>
            <h1>Progress Knight</h1>
            {game.saveError && <p className="save-warning" role="alert">{game.saveError}</p>}
            <div className="game-layout">
                <Sidebar game={game} />
                <main className="game-main">
                    <nav className="panel game-navigation" aria-label="Game sections">
                        {sections.filter(([, unlock]) => !unlock || game.state.unlocked[unlock]).map(([label]) =>
                            <button key={label} aria-current={section === label ? 'page' : undefined}
                                className={'w3-button w3-bar-item' + (section === label ? ' w3-blue-gray' : '')}
                                onClick={() => setSection(label)}>{label}</button>)}
                    </nav>
                    <section className="panel w3-padding section-panel" aria-label={section}>
                        {section === 'Jobs' && <TaskTable categories={jobCategories} game={game} />}
                        {section === 'Skills' && <TaskTable categories={skillCategories} game={game} />}
                        {section === 'Shop' && <Shop game={game} />}
                        {section === 'Amulet' && <Amulet state={game.state} onRebirth={(embraceEvil) => {
                            game.rebirth(embraceEvil);
                            openJobs();
                        }} />}
                        {section === 'Settings' && <Settings game={game} toggleTheme={() => setDark(!dark)}
                            onReturnToJobs={openJobs} />}
                    </section>
                </main>
            </div>
        </div>
    );
}
