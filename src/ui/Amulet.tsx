import { evilGain, type GameState } from '../game/engine.ts';

interface AmuletProps {
    state: GameState;
    onRebirth: (embraceEvil: boolean) => void;
}

export function Amulet({ state, onRebirth }: AmuletProps) {
    const { unlocked } = state;
    return (
        <ul>
            <li className="amulet-note">
                You stumble across a strange looking amulet on your 25th birthday. It does not look like
                it has any worth on the market given that it's made from cheap-looking copper. However, you
                feel a weird urge to keep the amulet, so you slip it into your pocket for safekeeping.
            </li>
            <li className="amulet-note" hidden={!unlocked['Rebirth note 1']}>
                On your 45th birthday, you feel the amulet shiver uncontrollably in your pocket. You take it
                out and the constant shivering suddenly stops. More to your bizarre surprise, you notice
                a strange etching on the centre of the amulet.
            </li>
            <li className="amulet-note" hidden={!unlocked['Rebirth note 2']}>
                <div className="amulet-story">
                    On your 65th birthday, you once again encounter the strange, unexplained shivering from your
                    amulet. But this time, a living eyeball emerges from the centre. Although terribly frightened,
                    you realise you do not have many years to live left anyway so you consider touching the eye
                    to see what happens.
                </div>
                <i className="muted">
                    By touching the eyeball, you will be reborn and have to restart life again, losing all your levels and coins.
                    However, you will gain <b>xp multipliers</b> for your jobs and skills equivalent to: <b>1 + the max level of the skill or job / 10.</b>
                    This means you will learn everything again much more quickly than you did in your previous life. <span className="evil-text">
                    Something tells you that the amulet might transform even further after living for <b>2 whole centuries</b>...</span>
                </i>
                <br />
                <button className="w3-button button amulet-action" onClick={() => onRebirth(false)}>Touch the eye</button>
                <br />
            </li>
            <li className="amulet-note" hidden={!unlocked['Rebirth note 3']}>
                <div className="amulet-story">
                    Your gut instinct was right. The moment you hit the grand age of 200, you hear an ominous hum coming from the amulet.
                    A mouth emerges from its surface and begins to cackle, and proceeds to say: "So you've made it this far... Are you ready to embrace evil?"
                </div>
                <i className="evil-text">
                    If you decide to embrace evil, all of your levels, coins and even max levels will be reset.
                    You will be reborn as a fresh slate. However, you will unlock a new line of skills and gain{' '}
                    <b>{evilGain(state).toFixed(1)} evil</b>, which will heavily impact your future lives.
                </i>
                <br />
                <button className="w3-button button amulet-action" onClick={() => onRebirth(true)}>Embrace evil</button>
                <br />
            </li>
        </ul>
    );
}
