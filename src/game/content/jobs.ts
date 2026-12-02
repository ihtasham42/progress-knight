import { levels, type JobDefinition } from '../definitions.ts';

export const jobBaseData = {
    "Beggar": {
        name: "Beggar", icon: "hand-coins", category: "Common work", maxXp: 50, income: 5,
        tooltip: "Struggle day and night for a couple of copper coins. It feels like you are at the brink of death each day.",
    },
    "Farmer": {
        name: "Farmer", icon: "wheat", category: "Common work", maxXp: 100, income: 9,
        tooltip: "Plow the fields and grow the crops. It's not much but it's honest work.",
        unlock: { requirement: levels(["Beggar", 10]) },
    },
    "Fisherman": {
        name: "Fisherman", icon: "fish", category: "Common work", maxXp: 200, income: 15,
        tooltip: "Reel in various fish and sell them for a handful of coins. A relaxing but still a poor paying job.",
        unlock: { requirement: levels(["Farmer", 10]) },
    },
    "Miner": {
        name: "Miner", icon: "pickaxe", category: "Common work", maxXp: 400, income: 40,
        tooltip: "Delve into dangerous caverns and mine valuable ores. The pay is quite meager compared to the risk involved.",
        unlock: { requirement: levels(["Strength", 10], ["Fisherman", 10]) },
    },
    "Blacksmith": {
        name: "Blacksmith", icon: "anvil", category: "Common work", maxXp: 800, income: 80,
        tooltip: "Smelt ores and carefully forge weapons for the military. A respectable and OK paying commoner job.",
        unlock: { requirement: levels(["Strength", 30], ["Miner", 10]) },
    },
    "Merchant": {
        name: "Merchant", icon: "store", category: "Common work", maxXp: 1600, income: 150,
        tooltip: "Travel from town to town, bartering fine goods. The job pays decently well and is a lot less manually-intensive.",
        unlock: { requirement: levels(["Bargaining", 50], ["Blacksmith", 10]) },
    },
    "Squire": {
        name: "Squire", icon: "shield", category: "Military", maxXp: 100, income: 5,
        tooltip: "Carry around your knight's shield and sword along the battlefield. Very meager pay but the work experience is quite valuable.",
        unlock: { requirement: levels(["Strength", 5]) },
    },
    "Footman": {
        name: "Footman", icon: "sword", category: "Military", maxXp: 1000, income: 50,
        tooltip: "Put down your life to battle with enemy soldiers. A courageous, respectable job but you are still worthless in the grand scheme of things.",
        unlock: { requirement: levels(["Strength", 20], ["Squire", 10]) },
    },
    "Veteran footman": {
        name: "Veteran footman", icon: "swords", category: "Military", maxXp: 10000, income: 120,
        tooltip: "More experienced and useful than the average footman, take out the enemy forces in battle with your might. The pay is not that bad.",
        unlock: { requirement: levels(["Battle tactics", 40], ["Footman", 10]) },
    },
    "Knight": {
        name: "Knight", icon: "shield-check", category: "Military", maxXp: 100000, income: 300,
        tooltip: "Slash and pierce through enemy soldiers with ease, while covered in steel from head to toe. A decently paying and very respectable job.",
        unlock: { requirement: levels(["Strength", 100], ["Veteran footman", 10]) },
    },
    "Veteran knight": {
        name: "Veteran knight", icon: "shield-plus", category: "Military", maxXp: 1000000, income: 1000,
        tooltip: "Utilising your unmatched combat ability, slaugher enemies effortlessly. Most footmen in the military would never be able to acquire such a well paying job like this.",
        unlock: { requirement: levels(["Battle tactics", 150], ["Knight", 10]) },
    },
    "Elite knight": {
        name: "Elite knight", icon: "award", category: "Military", maxXp: 7500000, income: 3000,
        tooltip: "Obliterate squadrons of enemy soldiers in one go with extraordinary proficiency, while equipped with the finest gear. Such a feared unit on the battlefield is paid extremely well.",
        unlock: { requirement: levels(["Strength", 300], ["Veteran knight", 10]) },
    },
    "Holy knight": {
        name: "Holy knight", icon: "sun", category: "Military", maxXp: 40000000, income: 15000,
        tooltip: "Collapse entire armies in mere seconds with your magically imbued blade. The handful of elite knights who attain this level of power are showered with coins.",
        unlock: { requirement: levels(["Mana control", 500], ["Elite knight", 10]) },
    },
    "Legendary knight": {
        name: "Legendary knight", icon: "crown", category: "Military", maxXp: 150000000, income: 50000,
        tooltip: "Feared worldwide, obliterate entire nations in a blink of an eye. Roughly every century, only one holy knight is worthy of receiving such an esteemed title.",
        unlock: { requirement: levels(["Mana control", 1000], ["Battle tactics", 1000], ["Holy knight", 10]) },
    },
    "Student": {
        name: "Student", icon: "book-open", category: "The Arcane Association", maxXp: 100000, income: 100,
        tooltip: "Study the theory of mana and practice basic spells. There is minor pay to cover living costs, however, this is a necessary stage in becoming a mage.",
        unlock: { requirement: levels(["Concentration", 200], ["Meditation", 200]) },
    },
    "Apprentice mage": {
        name: "Apprentice mage", icon: "flask-conical", category: "The Arcane Association", maxXp: 1000000, income: 1000,
        tooltip: "Under the supervision of a mage, perform basic spells against enemies in battle. Generous pay will be provided to cover living costs.",
        unlock: { requirement: levels(["Mana control", 400], ["Student", 10]) },
    },
    "Mage": {
        name: "Mage", icon: "wand", category: "The Arcane Association", maxXp: 10000000, income: 7500,
        tooltip: "Turn the tides of battle through casting intermediate spells and mentor other apprentices. The pay for this particular job is extremely high.",
        unlock: { requirement: levels(["Mana control", 700], ["Apprentice mage", 10]) },
    },
    "Wizard": {
        name: "Wizard", icon: "wand-sparkles", category: "The Arcane Association", maxXp: 100000000, income: 50000,
        tooltip: "Utilise advanced spells to ravage and destroy entire legions of enemy soldiers. Only a small percentage of mages deserve to attain this role and are rewarded with an insanely high pay.",
        unlock: { requirement: levels(["Mana control", 1000], ["Mage", 10]) },
    },
    "Master wizard": {
        name: "Master wizard", icon: "orbit", category: "The Arcane Association", maxXp: 10000000000, income: 250000,
        tooltip: "Blessed with unparalleled talent, perform unbelievable feats with magic at will. It is said that a master wizard has enough destructive power to wipe an empire off the map.",
        unlock: { requirement: levels(["Mana control", 1500], ["Wizard", 10]) },
        legacyId: "Divine wizard",
    },
    "Chairman": {
        name: "Chairman", icon: "landmark", category: "The Arcane Association", maxXp: 1000000000000, income: 1000000,
        tooltip: "Spend your days administrating The Arcane Association and investigate the concepts of true immortality. The chairman receives ludicrous amounts of pay daily.",
        unlock: { requirement: levels(["Mana control", 2000], ["Master wizard", 10]) },
    },
} as const satisfies Record<string, JobDefinition>;
