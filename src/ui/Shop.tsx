import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useId, type ReactNode } from 'react';
import { displayName, isProperty, itemBaseData, itemCategories, propertyIds, type ItemId, type MiscId } from '../game/catalog.ts';
import type { ItemDefinition } from '../game/definitions.ts';
import { isItemActive, itemExpense } from '../game/engine.ts';
import type { GameView } from '../game/useGame.ts';
import { EntryDetails } from './EntryDetails.tsx';
import { StatIcon } from './StatIcon.tsx';
import { RequirementText } from './TaskValues.tsx';
import { Coins } from './format.tsx';

function shopGroups<Id extends ItemId>(accept: (id: ItemId) => id is Id) {
    return Object.entries(itemCategories)
        .map(([category, ids]) => ({ category, ids: ids.filter(accept) }))
        .filter(({ ids }) => ids.length > 0);
}

const shopControl = 'size-5 shrink-0 data-[state=checked]:border-yellow-600 dark:data-[state=checked]:border-yellow-400';
const housing = shopGroups(isProperty);
const equipment = shopGroups((id): id is MiscId => !isProperty(id));

function ShopEntry({ id, game, control }: {
    id: ItemId;
    game: GameView;
    control: (inputId: string, disabled: boolean, active: boolean) => ReactNode;
}) {
    const inputId = useId();
    const { state } = game;
    const active = isItemActive(state, id);
    const cost = itemExpense(state, id);
    const disabled = !active && state.life.coins < cost;
    const { description, effect, modifiers }: ItemDefinition = itemBaseData[id];

    return <div className="flex min-w-0 items-center gap-3 p-2 sm:px-3">
        {control(inputId, disabled, active)}
        <label htmlFor={inputId} className="flex min-w-0 flex-1 items-center gap-x-5 gap-y-1 max-sm:flex-wrap">
            <span className="basis-43 font-medium break-words">{displayName(id)}</span>
            <span className="inline-flex grow items-center gap-1.5 text-sm text-muted-foreground">
                <StatIcon stat={modifiers[0]?.stat} /><span>×{effect.toFixed(1)} {description}</span>
            </span>
            <span className="whitespace-nowrap text-sm tabular-nums">
                <Coins value={cost} /><span className="text-muted-foreground"> / day</span>
            </span>
        </label>
        <EntryDetails id={id} className="size-9 shrink-0" />
    </div>;
}

function Listings<Id extends ItemId>({ groups, game, control }: {
    groups: { category: string; ids: readonly Id[] }[];
    game: GameView;
    control: (id: Id, inputId: string, disabled: boolean, active: boolean) => ReactNode;
}) {
    return groups.map(({ category, ids }) => {
        const nextLocked = ids.find((id) => !game.state.unlocked[id]);
        return <div key={category} className="divide-y rounded-md border">
            {groups.length > 1 && <h3 className="px-3 py-2 text-sm font-semibold">{category}</h3>}
            {ids.filter((id) => game.state.unlocked[id]).map((id) =>
                <ShopEntry key={id} id={id} game={game} control={(...args) => control(id, ...args)} />)}
            {nextLocked && <p className="px-3 py-2 text-sm text-muted-foreground">
                <RequirementText id={nextLocked} state={game.state} />
            </p>}
        </div>;
    });
}

export function Shop({ game }: { game: GameView }) {
    return <div className="space-y-5">
        <section aria-labelledby="housing-heading">
            <h2 id="housing-heading" className="text-lg font-semibold">Housing</h2>
            <p className="mb-2 text-sm text-muted-foreground">Choose where to live.</p>
            <RadioGroup aria-labelledby="housing-heading" value={game.state.life.property}
                onValueChange={(value) => {
                    const entry = propertyIds.find((id) => id === value);
                    if (entry) game.selectProperty(entry);
                }}>
                <Listings groups={housing} game={game} control={(id, inputId, disabled) =>
                    <RadioGroupItem value={id} id={inputId} disabled={disabled}
                        className={shopControl + ' data-[state=checked]:text-yellow-600 dark:data-[state=checked]:text-yellow-400 [&_[data-slot=radio-group-indicator]_svg]:fill-current'} />} />
            </RadioGroup>
        </section>
        <section aria-labelledby="gear-heading">
            <h2 id="gear-heading" className="text-lg font-semibold">Equipment</h2>
            <p className="mb-2 text-sm text-muted-foreground">Equip any combination of items.</p>
            <div className="space-y-2">
                <Listings groups={equipment} game={game} control={(id, inputId, disabled, active) =>
                    <Checkbox id={inputId} checked={active} disabled={disabled}
                        className={shopControl + ' data-[state=checked]:bg-yellow-400 data-[state=checked]:text-yellow-950 dark:data-[state=checked]:bg-yellow-400'}
                        onCheckedChange={() => game.toggleMisc(id)} />} />
            </div>
        </section>
    </div>;
}
