import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useLayoutEffect, useState } from 'react';
import { jobCategories, skillCategories, type RequirementId } from '../game/catalog.ts';
import { useGame } from '../game/useGame.ts';
import { Amulet } from './Amulet.tsx';
import { Settings } from './Settings.tsx';
import { Sidebar } from './Sidebar.tsx';
import { Shop, TaskTable } from './Tables.tsx';

const sections = [
    ['Jobs'],
    ['Skills'],
    ['Shop', 'Shop'],
    ['Amulet', 'Rebirth tab'],
    ['Settings'],
] as const satisfies readonly (readonly [string, RequirementId?])[];

type Section = typeof sections[number][0];

export function App() {
    const game = useGame();
    const [section, setSection] = useState<Section>('Jobs');
    const [dark, setDark] = useState(true);
    const openJobs = () => setSection('Jobs');

    useLayoutEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
    }, [dark]);

    return (
        <TooltipProvider delayDuration={250}>
            <div className="mx-auto max-w-312 px-4 pb-4">
                <h1 className="my-4 text-3xl font-medium tracking-tight sm:text-4xl">Progress Knight</h1>
                {game.saveError && <p className="mb-3 w-fit rounded-md border border-destructive p-2 text-destructive" role="alert">
                    {game.saveError}
                </p>}
                <div className="grid items-start gap-4 lg:grid-cols-[18.75rem_minmax(0,1fr)]">
                    <Sidebar game={game} />
                    <main className="min-w-0 space-y-4">
                        <nav className="flex flex-wrap gap-1 rounded-md border bg-card p-1" aria-label="Game sections">
                            {sections.filter(([, unlock]) => !unlock || game.state.unlocked[unlock]).map(([label]) =>
                                <Button key={label} aria-current={section === label ? 'page' : undefined}
                                    variant={section === label ? 'default' : 'ghost'}
                                    className={label === 'Settings' ? 'sm:ml-auto' : undefined}
                                    onClick={() => setSection(label)}>{label}</Button>)}
                        </nav>
                        <section className="overflow-hidden rounded-md border bg-card p-2 sm:p-4" aria-label={section}>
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
        </TooltipProvider>
    );
}
