import { Button } from '@/components/ui/button';
import { evilGain } from '../game/engine.ts';
import type { GameState } from '../game/state.ts';

interface AmuletProps {
    state: GameState;
    onRebirth: (embraceEvil: boolean) => void;
}

export function Amulet({ state, onRebirth }: AmuletProps) {
    const { unlocked } = state;
    return (
        <ul className="list-disc space-y-4 px-6 py-2 text-sm leading-relaxed">
            <li>
                You stumble across a strange looking amulet on your 25th birthday. It does not look like
                it has any worth on the market given that it's made from cheap-looking copper. However, you
                feel a weird urge to keep the amulet, so you slip it into your pocket for safekeeping.
            </li>
            <li hidden={!unlocked['Rebirth note 1']}>
                On your 45th birthday, you feel the amulet shiver uncontrollably in your pocket. You take it
                out and the constant shivering suddenly stops. More to your bizarre surprise, you notice
                a strange etching on the centre of the amulet.
            </li>
            <li hidden={!unlocked['Rebirth note 2']}>
                <div className="mb-2">
                    On your 65th birthday, you once again encounter the strange, unexplained shivering from your
                    amulet. But this time, a living eyeball emerges from the centre. Although terribly frightened,
                    you realise you do not have many years to live left anyway so you consider touching the eye
                    to see what happens.
                </div>
                <i className="text-muted-foreground">
                    By touching the eyeball, you will be reborn and have to restart life again, losing all your levels and coins.
                    However, you will gain <b>xp multipliers</b> for your jobs and skills equivalent to: <b>1 + the max level of the skill or job / 10.</b>
                    This means you will learn everything again much more quickly than you did in your previous life. <span className="text-destructive">
                    Something tells you that the amulet might transform even further after living for <b>2 whole centuries</b>...</span>
                </i>
                <br />
                <Button variant="outline" className="mt-2" onClick={() => onRebirth(false)}>Touch the eye</Button>
            </li>
            <li hidden={!unlocked['Rebirth note 3']}>
                <div className="mb-2">
                    Your gut instinct was right. The moment you hit the grand age of 200, you hear an ominous hum coming from the amulet.
                    A mouth emerges from its surface and begins to cackle, and proceeds to say: "So you've made it this far... Are you ready to embrace evil?"
                </div>
                <i className="text-destructive">
                    If you decide to embrace evil, all of your levels, coins and even max levels will be reset.
                    You will be reborn as a fresh slate. However, you will unlock a new line of skills and gain{' '}
                    <b>{evilGain(state).toFixed(1)} evil</b>, which will heavily impact your future lives.
                </i>
                <br />
                <Button variant="outline" className="mt-2" onClick={() => onRebirth(true)}>Embrace evil</Button>
            </li>
        </ul>
    );
}
