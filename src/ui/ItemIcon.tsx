import {
    BookOpen, Building2, Castle, ConciergeBell, Dumbbell, Footprints, Gem, House, HouseHeart,
    LampDesk, Landmark, Library, ShieldUser, Sword, Tent, Warehouse, type LucideIcon,
} from 'lucide-react';
import type { ItemId } from '../game/catalog.ts';

const icons = {
    Homeless: Footprints,
    Tent,
    'Wooden hut': Warehouse,
    Cottage: HouseHeart,
    House,
    'Large house': Building2,
    'Small palace': Landmark,
    'Grand palace': Castle,
    Book: BookOpen,
    Dumbbells: Dumbbell,
    'Personal squire': ShieldUser,
    'Steel longsword': Sword,
    Butler: ConciergeBell,
    'Sapphire charm': Gem,
    'Study desk': LampDesk,
    Library,
} satisfies Record<ItemId, LucideIcon>;

export function ItemIcon({ id }: { id: ItemId }) {
    const Icon = icons[id];
    return <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />;
}
