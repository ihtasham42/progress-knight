import type { ItemDefinition } from '../definitions.ts';

export const itemBaseData = {
    "Homeless": {
        name: "Homeless", category: "Properties", slot: "property", expense: 0, effect: 1, description: "Happiness",
        tooltip: "Sleep on the uncomfortable, filthy streets while almost freezing to death every night. It cannot get any worse than this.",
        modifiers: [{ stat: "happiness", order: 30 }],
    },
    "Tent": {
        name: "Tent", category: "Properties", slot: "property", expense: 15, effect: 1.4, description: "Happiness",
        tooltip: "A thin sheet of tattered cloth held up by a couple of feeble, wooden sticks. Horrible living conditions but at least you have a roof over your head.",
        modifiers: [{ stat: "happiness", order: 30 }],
    },
    "Wooden hut": {
        name: "Wooden hut", category: "Properties", slot: "property", expense: 100, effect: 2, description: "Happiness",
        tooltip: "Shabby logs and dirty hay glued together with horse manure. Much more sturdy than a tent, however, the stench isn't very pleasant.",
        savingsDays: 100,
        modifiers: [{ stat: "happiness", order: 30 }],
    },
    "Cottage": {
        name: "Cottage", category: "Properties", slot: "property", expense: 750, effect: 3.5, description: "Happiness",
        tooltip: "Structured with a timber frame and a thatched roof. Provides decent living conditions for a fair price.",
        savingsDays: 100,
        modifiers: [{ stat: "happiness", order: 30 }],
    },
    "House": {
        name: "House", category: "Properties", slot: "property", expense: 3000, effect: 6, description: "Happiness",
        tooltip: "A building formed from stone bricks and sturdy timber, which contains a few rooms. Although quite expensive, it is a comfortable abode.",
        savingsDays: 100,
        modifiers: [{ stat: "happiness", order: 30 }],
    },
    "Large house": {
        name: "Large house", category: "Properties", slot: "property", expense: 25000, effect: 12, description: "Happiness",
        tooltip: "Much larger than a regular house, which boasts even more rooms and multiple floors. The building is quite spacious but comes with a hefty price tag.",
        savingsDays: 100,
        modifiers: [{ stat: "happiness", order: 30 }],
    },
    "Small palace": {
        name: "Small palace", category: "Properties", slot: "property", expense: 300000, effect: 25, description: "Happiness",
        tooltip: "A very rich and meticulously built structure rimmed with fine metals such as silver. Extremely high expenses to maintain for a lavish lifestyle.",
        savingsDays: 100,
        modifiers: [{ stat: "happiness", order: 30 }],
    },
    "Grand palace": {
        name: "Grand palace", category: "Properties", slot: "property", expense: 5000000, effect: 60, description: "Happiness",
        tooltip: "A grand residence completely composed of gold and silver. Provides the utmost luxurious and comfortable living conditions possible for a ludicrous price.",
        savingsDays: 100,
        modifiers: [{ stat: "happiness", order: 30 }],
    },
    "Book": {
        name: "Book", category: "Misc", slot: "equipment", expense: 10, effect: 1.5, description: "Skill xp",
        tooltip: "A place to write down all your thoughts and discoveries, allowing you to learn a lot more quickly.",
        modifiers: [{ stat: "xp", target: { kind: "skill" }, order: 40 }],
    },
    "Dumbbells": {
        name: "Dumbbells", category: "Misc", slot: "equipment", expense: 50, effect: 1.5, description: "Strength xp",
        tooltip: "Heavy tools used in strenuous exercise to toughen up and accumulate strength even faster than before. ",
        savingsDays: 100,
        modifiers: [{ stat: "xp", target: { task: "Strength" }, order: 80 }],
    },
    "Personal squire": {
        name: "Personal squire", category: "Misc", slot: "equipment", expense: 200, effect: 2, description: "Job xp",
        tooltip: "Assists you in completing day to day activities, giving you more time to be productive at work.",
        savingsDays: 100,
        modifiers: [{ stat: "xp", target: { kind: "job" }, order: 40 }],
    },
    "Steel longsword": {
        name: "Steel longsword", category: "Misc", slot: "equipment", expense: 1000, effect: 2, description: "Military xp",
        tooltip: "A fine blade used to slay enemies even quicker in combat and therefore gain more experience.",
        savingsDays: 100,
        modifiers: [{ stat: "xp", target: { category: "Military" }, order: 80 }],
    },
    "Butler": {
        name: "Butler", category: "Misc", slot: "equipment", expense: 7500, effect: 1.5, description: "Happiness",
        tooltip: "Keeps your household clean at all times and also prepares three delicious meals per day, leaving you in a happier, stress-free mood.",
        savingsDays: 100,
        modifiers: [{ stat: "happiness", order: 20 }],
    },
    "Sapphire charm": {
        name: "Sapphire charm", category: "Misc", slot: "equipment", expense: 50000, effect: 3, description: "Magic xp",
        tooltip: "Embedded with a rare sapphire, this charm activates more mana channels within your body, providing a much easier time learning magic.",
        savingsDays: 100,
        modifiers: [{ stat: "xp", target: { category: "Magic" }, order: 70 }],
    },
    "Study desk": {
        name: "Study desk", category: "Misc", slot: "equipment", expense: 1000000, effect: 2, description: "Skill xp",
        tooltip: "A dedicated area which provides many fine stationary and equipment designed for furthering your progress in research.",
        savingsDays: 100,
        modifiers: [{ stat: "xp", target: { kind: "skill" }, order: 50 }],
    },
    "Library": {
        name: "Library", category: "Misc", slot: "equipment", expense: 10000000, effect: 1.5, description: "Skill xp",
        tooltip: "Stores a collection of books, each containing vast amounts of information from basic life skills to complex magic spells.",
        savingsDays: 100,
        modifiers: [{ stat: "xp", target: { kind: "skill" }, order: 60 }],
    },
} as const satisfies Record<string, ItemDefinition>;
