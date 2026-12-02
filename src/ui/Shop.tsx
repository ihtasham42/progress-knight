import { TableCell, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useId, type ReactNode } from 'react';
import { displayName, isProperty, itemBaseData, itemCategories, propertyIds, type ItemId, type MiscId } from '../game/catalog.ts';
import type { ItemDefinition } from '../game/definitions.ts';
import { isItemActive, itemExpense } from '../game/engine.ts';
import type { GameView } from '../game/useGame.ts';
import { CategoryTable } from './CategoryTable.tsx';
import { EntryDetails } from './EntryDetails.tsx';
import { ItemIcon } from './ItemIcon.tsx';
import { StatIcon } from './StatIcon.tsx';
import { RequirementText, ValueCell } from './TaskValues.tsx';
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

    return <TableRow role="row" className="task-entry">
        <TableCell role="cell" className="task-action">
            <div className="flex min-w-0 items-center gap-2">
                {control(inputId, disabled, active)}
                <label htmlFor={inputId} className="flex grow items-center gap-1.5 whitespace-normal font-medium">
                    <ItemIcon id={id} />
                    <span>{displayName(id)}</span>
                </label>
                <EntryDetails id={id} className="ml-auto size-8 shrink-0" />
            </div>
        </TableCell>
        <ValueCell label="Effect">
            <span className="inline-flex items-center gap-1.5">
                <StatIcon stat={modifiers[0]?.stat} /><span>×{effect.toFixed(1)} {description}</span>
            </span>
        </ValueCell>
        <ValueCell label="Cost / day"><Coins value={cost} /></ValueCell>
    </TableRow>;
}

function Listings<Id extends ItemId>({ groups, game, label, control }: {
    label: string;
    groups: { category: string; ids: readonly Id[] }[];
    game: GameView;
    control: (id: Id, inputId: string, disabled: boolean, active: boolean) => ReactNode;
}) {
    return groups.map(({ category, ids }) => {
        const nextLocked = ids.find((id) => !game.state.unlocked[id]);
        const title = groups.length === 1 ? label : category;
        const columns = [{ label: title, widthClass: 'md:w-2/5' }, { label: 'Effect' }, { label: 'Cost / day', widthClass: 'md:w-1/4' }];
        return <CategoryTable key={category} category={category} label={title} columns={columns}>
            {ids.filter((id) => game.state.unlocked[id]).map((id) =>
                <ShopEntry key={id} id={id} game={game} control={(...args) => control(id, ...args)} />)}
            {nextLocked && <TableRow role="row" className="task-requirement">
                <TableCell role="cell" colSpan={columns.length} className="whitespace-normal text-muted-foreground">
                    <RequirementText id={nextLocked} state={game.state} />
                </TableCell>
            </TableRow>}
        </CategoryTable>;
    });
}

export function Shop({ game }: { game: GameView }) {
    return <div className="space-y-5">
        <section aria-labelledby="housing-heading">
            <h2 id="housing-heading" className="sr-only">Housing</h2>
            <p className="mb-2 text-sm text-muted-foreground">Choose where to live.</p>
            <RadioGroup aria-labelledby="housing-heading" value={game.state.life.property}
                onValueChange={(value) => {
                    const entry = propertyIds.find((id) => id === value);
                    if (entry) game.selectProperty(entry);
                }}>
                <Listings label="Housing" groups={housing} game={game} control={(id, inputId, disabled) =>
                    <RadioGroupItem value={id} id={inputId} disabled={disabled}
                        className={shopControl + ' data-[state=checked]:text-yellow-600 dark:data-[state=checked]:text-yellow-400 [&_[data-slot=radio-group-indicator]_svg]:fill-current'} />} />
            </RadioGroup>
        </section>
        <section aria-labelledby="gear-heading">
            <h2 id="gear-heading" className="sr-only">Equipment</h2>
            <p className="mb-2 text-sm text-muted-foreground">Equip any combination of items.</p>
            <div className="space-y-2">
                <Listings label="Equipment" groups={equipment} game={game} control={(id, inputId, disabled, active) =>
                    <Checkbox id={inputId} checked={active} disabled={disabled}
                        className={shopControl + ' data-[state=checked]:bg-yellow-400 data-[state=checked]:text-yellow-950 dark:data-[state=checked]:bg-yellow-400'}
                        onCheckedChange={() => game.toggleMisc(id)} />} />
            </div>
        </section>
    </div>;
}
