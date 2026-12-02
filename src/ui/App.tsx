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
import { noticesFor, unlockLabels } from './unlockNotices.ts';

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
    const [viewedUnlocks, setViewedUnlocks] = useState<readonly RequirementId[]>([]);
    const [dark, setDark] = useState(prefersDark);

    function openJobs() {
        setSection('Jobs');
        setViewedUnlocks([]);
    }

    function openSection(next: Section, unlocks: readonly RequirementId[]) {
        setSection(next);
        if (next !== section || unlocks.length > 0) setViewedUnlocks(unlocks);
        if (unlocks.length > 0) game.acknowledgeUnlocks(new Set(unlocks));
    }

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
                        {sections.filter(([, , unlock]) => !unlock || game.state.unlocked[unlock]).map(([label, Icon]) => {
                            const unlocks = noticesFor(label, game.unseenUnlocks);
                            return <Button key={label} aria-current={section === label ? 'page' : undefined}
                                variant={section === label ? 'default' : 'ghost'}
                                className={'h-12 min-w-0 flex-1 flex-col gap-1 px-1 text-xs sm:h-10 sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-sm' +
                                    (label === 'Settings' ? ' sm:ml-auto' : '')}
                                onClick={() => openSection(label, unlocks)}>
                                <span className="relative">
                                    <Icon aria-hidden="true" />
                                    {unlocks.length > 0 && <span aria-hidden="true" title={unlockLabels(unlocks)}
                                        className="absolute -top-1.5 -right-3 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-amber-300 px-0.5 text-[9px] font-bold text-amber-950">
                                        {unlocks.length > 9 ? '9+' : unlocks.length}
                                    </span>}
                                </span>
                                {label}
                                {unlocks.length > 0 && <span className="sr-only">{` · ${unlocks.length} new`}</span>}
                            </Button>;
                        })}
                    </nav>
                    <Sidebar game={game} />
                    <main className="min-w-0 lg:col-start-2 lg:row-start-2">
                        <section className="rounded-md border bg-card p-2 sm:p-4" aria-label={section}>
                            <div role="status">
                                {viewedUnlocks.length > 0 && <p className="mb-3 text-sm text-amber-800 dark:text-amber-200">
                                    <strong>Unlocked</strong><span aria-hidden="true"> · </span>{unlockLabels(viewedUnlocks)}
                                </p>}
                            </div>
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
