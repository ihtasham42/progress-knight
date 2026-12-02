import { evil, levels, linear, logarithmic, type SkillDefinition } from '../definitions.ts';

export const skillBaseData = {
    "Concentration": {
        name: "Concentration", icon: "focus", category: "Fundamentals", maxXp: 100, effect: linear(0.01), description: "Skill xp",
        tooltip: "Improve your learning speed through practising intense concentration activities.",
        modifiers: [{ stat: "xp", target: { kind: "skill" }, order: 30 }],
    },
    "Productivity": {
        name: "Productivity", icon: "gauge", category: "Fundamentals", maxXp: 100, effect: linear(0.01), description: "Job xp",
        tooltip: "Learn to procrastinate less at work and receive more job experience per day.",
        unlock: { requirement: levels(["Concentration", 5]) },
        modifiers: [{ stat: "xp", target: { kind: "job" }, order: 30 }],
    },
    "Bargaining": {
        name: "Bargaining", icon: "handshake", category: "Fundamentals", maxXp: 100, effect: logarithmic(7, -10, 0.1), description: "Expenses",
        tooltip: "Study the tricks of the trade and persuasive skills to lower any type of expense.",
        unlock: { requirement: levels(["Concentration", 20]) },
        modifiers: [{ stat: "expense", order: 10 }],
    },
    "Meditation": {
        name: "Meditation", icon: "flower", category: "Fundamentals", maxXp: 100, effect: linear(0.01), description: "Happiness",
        tooltip: "Fill your mind with peace and tranquility to tap into greater happiness from within.",
        unlock: { requirement: levels(["Concentration", 30], ["Productivity", 20]) },
        modifiers: [{ stat: "happiness", order: 10 }],
    },
    "Strength": {
        name: "Strength", icon: "dumbbell", category: "Combat", maxXp: 100, effect: linear(0.01), description: "Military pay",
        tooltip: "Condition your body and strength through harsh training. Stronger individuals are paid more in the military.",
        modifiers: [{ stat: "income", target: { category: "Military" }, order: 20 }],
    },
    "Battle tactics": {
        name: "Battle tactics", icon: "map", category: "Combat", maxXp: 100, effect: linear(0.01), description: "Military xp",
        tooltip: "Create and revise battle strategies, improving experience gained in the military.",
        unlock: { requirement: levels(["Concentration", 20]) },
        modifiers: [{ stat: "xp", target: { category: "Military" }, order: 70 }],
    },
    "Muscle memory": {
        name: "Muscle memory", icon: "brain", category: "Combat", maxXp: 100, effect: linear(0.01), description: "Strength xp",
        tooltip: "Strengthen your neurons through habit and repetition, improving strength gains throughout the body.",
        unlock: { requirement: levels(["Concentration", 30], ["Strength", 30]) },
        modifiers: [{ stat: "xp", target: { task: "Strength" }, order: 70 }],
    },
    "Mana control": {
        name: "Mana control", icon: "droplet", category: "Magic", maxXp: 100, effect: linear(0.01), description: "T.A.A. xp",
        tooltip: "Strengthen your mana channels throughout your body, aiding you in becoming a more powerful magical user.",
        unlock: { requirement: levels(["Concentration", 200], ["Meditation", 200]) },
        modifiers: [{ stat: "xp", target: { category: "The Arcane Association" }, order: 70 }],
    },
    "Immortality": {
        name: "Immortality", icon: "infinity", category: "Magic", maxXp: 100, effect: logarithmic(33), description: "Longer lifespan",
        tooltip: "Lengthen your lifespan through the means of magic. However, is this truly the immortality you have tried seeking for...?",
        unlock: { requirement: levels(["Apprentice mage", 10]) },
        modifiers: [{ stat: "lifespan", order: 10 }],
    },
    "Time warping": {
        name: "Time warping", icon: "timer-reset", category: "Magic", maxXp: 100, effect: logarithmic(13), description: "Gamespeed",
        tooltip: "Bend space and time through forbidden techniques, resulting in a faster gamespeed.",
        unlock: { requirement: levels(["Mage", 10]) },
        modifiers: [{ stat: "timeWarp" }],
    },
    "Super immortality": {
        name: "Super immortality", icon: "heart-pulse", category: "Magic", maxXp: 100, effect: linear(0.01), description: "Longer lifespan",
        tooltip: "Through harnessing ancient, forbidden techniques, lengthen your lifespan drastically beyond comprehension.",
        unlock: { requirement: levels(["Chairman", 1000]) },
        modifiers: [{ stat: "lifespan", order: 20 }],
    },
    "Dark influence": {
        name: "Dark influence", icon: "eye", category: "Dark magic", maxXp: 100, effect: linear(0.01), description: "All xp",
        tooltip: "Encompass yourself with formidable power bestowed upon you by evil, allowing you to pick up and absorb any job or skill with ease.",
        unlock: { requirement: evil(1) },
        modifiers: [{ stat: "xp", order: 10 }],
    },
    "Evil control": {
        name: "Evil control", icon: "lock", category: "Dark magic", maxXp: 100, effect: linear(0.01), description: "Evil gain",
        tooltip: "Tame the raging and growing evil within you, improving evil gain in-between rebirths.",
        unlock: { requirement: evil(1) },
        modifiers: [{ stat: "evilGain", order: 10 }],
    },
    "Intimidation": {
        name: "Intimidation", icon: "skull", category: "Dark magic", maxXp: 100, effect: logarithmic(7, -10, 0.1), description: "Expenses",
        tooltip: "Learn to emit a devilish aura which strikes extreme fear into other merchants, forcing them to give you heavy discounts.",
        unlock: { requirement: evil(1) },
        modifiers: [{ stat: "expense", order: 20 }],
    },
    "Demon training": {
        name: "Demon training", icon: "flame", category: "Dark magic", maxXp: 100, effect: linear(0.01), description: "All xp",
        tooltip: "A mere human body is too feeble and weak to withstand evil. Train with forbidden methods to slowly manifest into a demon, capable of absorbing knowledge rapidly.",
        unlock: { requirement: evil(25) },
        modifiers: [{ stat: "xp", order: 20 }],
    },
    "Blood meditation": {
        name: "Blood meditation", icon: "droplets", category: "Dark magic", maxXp: 100, effect: linear(0.01), description: "Evil gain",
        tooltip: "Grow and culture the evil within you through the sacrifise of other living beings, drastically increasing evil gain.",
        unlock: { requirement: evil(75) },
        modifiers: [{ stat: "evilGain", order: 20 }],
    },
    "Demon's wealth": {
        name: "Demon's wealth", icon: "gem", category: "Dark magic", maxXp: 100, effect: linear(0.002), description: "Job pay",
        tooltip: "Through the means of dark magic, multiply the raw matter of the coins you receive from your job.",
        unlock: { requirement: evil(500) },
        modifiers: [{ stat: "income", order: 10 }],
    },
} as const satisfies Record<string, SkillDefinition>;
