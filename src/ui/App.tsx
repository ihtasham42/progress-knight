import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { BookOpen, BriefcaseBusiness, Gem, Settings2, Store } from 'lucide-react';
import { useEffect, useLayoutEffect, useState } from 'react';
import helmet from '../assets/knight-helmet.png';
import { jobCategories, skillCategories, type RequirementId } from '../game/catalog.ts';
import { ageInYears, lifespan } from '../game/engine.ts';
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
    const { days } = game.state.life;
    const age = ageInYears(days);
    const lifespanReached = days >= lifespan(game.state);

    useLayoutEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
    }, [dark]);

    useEffect(() => {
        document.title = lifespanReached
            ? `💀 Lifespan reached at age ${age} | Progress Knight`
            : `Age ${age} | Progress Knight`;
    }, [age, lifespanReached]);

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
                <h1 className="my-3 flex items-center gap-1.5 text-3xl font-medium tracking-tight sm:my-4 sm:gap-2.5 sm:text-4xl">
                    <img src={helmet} alt="" width="40" height="36" className="h-9 w-10 shrink-0 object-fill sm:h-11 sm:w-12" />
                    Progress Knight
                </h1>
                {game.saveError && <p className="mb-3 w-fit rounded-md border border-destructive p-2 text-destructive" role="alert">
                    {game.saveError}
                </p>}
                {game.saveNotice && <p className="mb-3 rounded-md border bg-card p-3 text-sm" role="status">{game.saveNotice}</p>}
                {game.legacyUpdate && <section className="mb-3 space-y-2 rounded-md border bg-card p-3 text-sm"
                    aria-labelledby="classic-save-heading">
                    <h2 id="classic-save-heading" className="font-semibold">Classic save available</h2>
                    <p>Close any tabs running the classic game, then choose which progress to continue.</p>
                    <dl className="flex flex-wrap gap-x-5 gap-y-1 tabular-nums">
                        <div><dt className="text-muted-foreground">Current game</dt>
                            <dd>Age {ageInYears(game.state.life.days)} · {game.state.legacy.evil.toFixed(1)} evil</dd></div>
                        <div><dt className="text-muted-foreground">Classic save</dt>
                            <dd>Age {ageInYears(game.legacyUpdate.state.life.days)} · {game.legacyUpdate.state.legacy.evil.toFixed(1)} evil</dd></div>
                    </dl>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => game.resolveLegacyUpdate(false)}>Keep current game</Button>
                        <Button variant="outline" onClick={() => {
                            if (game.resolveLegacyUpdate(true)) openJobs();
                        }}>Restore classic save</Button>
                    </div>
                </section>}
                <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[18.75rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-4">
                    <nav className="sticky top-0 z-20 flex min-w-0 gap-0.5 rounded-md border bg-card p-1
                        lg:static lg:col-start-2 lg:row-start-1" aria-label="Game sections">
                        {sections.filter(([, , unlock]) => !unlock || game.state.unlocked[unlock]).map(([label, Icon]) =>
                            <Button key={label} aria-current={section === label ? 'page' : undefined}
                                variant={section === label ? 'default' : 'ghost'}
                                className={'h-12 min-w-0 flex-1 flex-col gap-1 px-1 text-xs sm:h-10 sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-sm' +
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
