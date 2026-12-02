import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { BookOpen, BriefcaseBusiness, Gem, Settings2, Store } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import helmet from '../assets/knight-helmet.png';
import { jobCategories, skillCategories, type RequirementId } from '../game/catalog.ts';
import { useGame } from '../game/useGame.ts';
import { Amulet } from './Amulet.tsx';
import { Settings } from './Settings.tsx';
import { Shop } from './Shop.tsx';
import { Sidebar } from './Sidebar.tsx';
import { TaskTable } from './Tables.tsx';

const sections = [
    ['Jobs', BriefcaseBusiness],
    ['Skills', BookOpen],
    ['Shop', Store, 'Shop'],
    ['Amulet', Gem, 'Rebirth tab'],
    ['Settings', Settings2],
] as const satisfies readonly (readonly [string, typeof Settings2, RequirementId?])[];

type Section = typeof sections[number][0];
const themeKey = 'progressKnight.theme';

function prefersDark() {
    try {
        return localStorage.getItem(themeKey) !== 'light';
    } catch {
        return true;
    }
}

export function App() {
    const game = useGame();
    const [section, setSection] = useState<Section>('Jobs');
    const [dark, setDark] = useState(prefersDark);
    const openJobs = () => setSection('Jobs');

    useLayoutEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
    }, [dark]);

    function setTheme(next: boolean) {
        setDark(next);
        try {
            localStorage.setItem(themeKey, next ? 'dark' : 'light');
        } catch {
            // The current theme still works when browser storage is unavailable.
        }
    }

    return (
        <TooltipProvider delayDuration={250}>
            <div className="mx-auto max-w-312 px-3 pb-4 sm:px-4">
                <h1 className="my-3 flex items-center gap-2 text-3xl font-medium tracking-tight sm:my-4 sm:gap-3 sm:text-4xl">
                    <img src={helmet} alt="" width="36" height="36" className="size-9 shrink-0 object-contain sm:size-11" />
                    Progress Knight
                </h1>
                {game.saveError && <p className="mb-3 w-fit rounded-md border border-destructive p-2 text-destructive" role="alert">
                    {game.saveError}
                </p>}
                <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[18.75rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-4">
                    <nav className="sticky top-0 z-20 flex min-w-0 gap-0.5 rounded-md border bg-card p-1
                        lg:static lg:col-start-2 lg:row-start-1" aria-label="Game sections">
                        {sections.filter(([, , unlock]) => !unlock || game.state.unlocked[unlock]).map(([label, Icon]) =>
                            <Button key={label} aria-current={section === label ? 'page' : undefined}
                                variant="ghost"
                                className={'h-12 min-w-0 flex-1 flex-col gap-1 border border-transparent px-1 text-xs sm:h-10 sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-sm' +
                                    (section === label ? ' border-progress-selected-edge bg-progress-selected-track text-white hover:bg-progress-selected-track/90 hover:text-white dark:hover:bg-progress-selected-track/90' : '') +
                                    (label === 'Settings' ? ' sm:ml-auto' : '')}
                                onClick={() => setSection(label)}><Icon aria-hidden="true" />{label}</Button>)}
                    </nav>
                    <Sidebar game={game} />
                    <main className="min-w-0 lg:col-start-2 lg:row-start-2">
                        <section className="rounded-md border bg-card p-2 sm:p-4" aria-label={section}>
                            {section === 'Jobs' && <TaskTable categories={jobCategories} game={game} />}
                            {section === 'Skills' && <TaskTable categories={skillCategories} game={game} />}
                            {section === 'Shop' && <Shop game={game} />}
                            {section === 'Amulet' && <Amulet state={game.state} onRebirth={(embraceEvil) => {
                                game.rebirth(embraceEvil);
                                openJobs();
                            }} />}
                            {section === 'Settings' && <Settings game={game} dark={dark} onDarkChange={setTheme}
                                onReturnToJobs={openJobs} />}
                        </section>
                    </main>
                </div>
            </div>
        </TooltipProvider>
    );
}
