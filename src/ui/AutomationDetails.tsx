import { displayName } from '../game/catalog.ts';
import { meetsRequirement, nextAutoSkill, nextJobInPath } from '../game/engine.ts';
import { trainingFor } from '../game/state.ts';
import type { GameView } from '../game/useGame.ts';
import { InfoPopover } from './InfoPopover.tsx';
import { RequirementText } from './TaskValues.tsx';

function PromotionStatus({ state }: { state: GameView['state'] }) {
    const next = nextJobInPath(state.life.job);
    if (!next) return <>You’re at the top of this career path.</>;
    if (meetsRequirement(state, next)) return <>Ready to promote to {displayName(next)}.</>;
    return <>
        Waiting to unlock {displayName(next)}.
        <span className="block text-xs text-muted-foreground"><RequirementText id={next} state={state} /></span>
    </>;
}

function LearningStatus({ game }: { game: GameView }) {
    const { state, automation } = game;
    const next = nextAutoSkill(state, automation.skippedSkills);
    if (!next) return <>No eligible skills. Your current skill stays selected.</>;
    return <>{automation.autoLearn ? 'Next check' : 'If enabled'} · {displayName(next)} (Lv. {trainingFor(state, next).level})</>;
}

export function AutomationDetails({ game, option, label }: {
    game: GameView;
    option: 'autoPromote' | 'autoLearn';
    label: string;
}) {
    const promote = option === 'autoPromote';
    return <InfoPopover label={'About ' + label} className="size-9 text-muted-foreground lg:size-7">
        <h2 className="font-semibold">{label}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
            {promote ? 'Takes the next job in your current career path as soon as it unlocks.' :
                'Each second, picks the lowest-level eligible skill. Skills marked Skip are excluded.'}
        </p>
        <p className="mt-2 border-t pt-2 text-xs">
            {promote ? <PromotionStatus state={game.state} /> : <LearningStatus game={game} />}
        </p>
    </InfoPopover>;
}
