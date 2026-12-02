import { Button } from '@/components/ui/button';
import { Eye, FingerprintPattern, Flame, Gem, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { eyeRebirthRequirement } from '../game/catalog.ts';
import { evilGain, requiredAge } from '../game/engine.ts';
import type { GameState } from '../game/state.ts';

interface AmuletProps {
    state: GameState;
    onRebirth: (embraceEvil: boolean) => void;
}

function Milestone({ age, title, icon: Icon, children }: {
    age: number;
    title: string;
    icon: LucideIcon;
    children: ReactNode;
}) {
    return <li className="relative grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-3 pb-6 last:pb-0 [&:last-child>span:first-child]:hidden sm:gap-4">
        <span className="absolute top-8 bottom-0 left-4 w-px bg-border" />
        <span className="relative grid size-8 place-items-center rounded-full border bg-card text-amber-700 dark:text-amber-300">
            <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-baseline gap-x-3">
                <h2 className="font-semibold">{title}</h2>
                <span className="text-xs text-muted-foreground">Age {age}</span>
            </div>
            <div className="space-y-3 text-sm leading-relaxed">{children}</div>
        </div>
    </li>;
}

export function Amulet({ state, onRebirth }: AmuletProps) {
    const { unlocked } = state;
    const eyeAge = requiredAge(state, eyeRebirthRequirement);
    return (
        <ol className="max-w-3xl p-2 sm:p-4">
            <Milestone age={25} title="A strange amulet" icon={Gem}>
                <p>You find an amulet made of cheap-looking copper. It seems worthless, but you feel an odd urge to keep it.</p>
            </Milestone>
            {unlocked['Rebirth note 1'] && <Milestone age={45} title="The etching" icon={FingerprintPattern}>
                <p>The amulet shivers in your pocket. As soon as you take it out, it stops moving. A strange etching has appeared in its centre.</p>
                {!unlocked['Rebirth note 2'] && <p className="text-muted-foreground">The amulet will change again at age {eyeAge}.</p>}
            </Milestone>}
            {unlocked['Rebirth note 2'] && <Milestone age={eyeAge} title="The eye opens" icon={Eye}>
                <p>A living eye emerges from the amulet. You can touch it to rebirth now or keep training for stronger bonuses.</p>
                <p className="text-muted-foreground">
                    Rebirth resets your current levels and coins. Each task gains an XP multiplier of
                    <strong className="text-foreground"> 1 + its best level ÷ 10</strong>.
                    The amulet may change again if you live for two centuries.
                </p>
                <Button variant="outline" onClick={() => onRebirth(false)}>Touch the eye</Button>
            </Milestone>}
            {unlocked['Rebirth note 3'] && <Milestone age={200} title="The amulet speaks" icon={Flame}>
                <p>The amulet begins to hum. A mouth appears and asks whether you are ready to embrace evil.</p>
                <p className="border-l-2 border-destructive/50 pl-3 text-muted-foreground">
                    Rebirth resets your current levels, best levels, and coins. You unlock dark magic skills and gain
                    <strong className="text-foreground"> {evilGain(state).toFixed(1)} evil</strong>.
                </p>
                <Button variant="outline" className="text-destructive hover:text-destructive"
                    onClick={() => onRebirth(true)}>Embrace evil</Button>
            </Milestone>}
        </ol>
    );
}
