# Progress Knight

### Introduction
Progress Knight is a text-based incremental game, developed by Ihtasham42, which can be played on your browser.

### What is Progress Knight about?
Progress Knight is a life-sim incremental based in a fantasy/medieval setting, where you must progress through the career ladder and acquire new skills to become the ultimate being.

You first start off as a beggar, barely being able to feed yourself as the days go by. However, over the years you learn new skills and gain plenty of work experience to enter new high paying jobs while managing your living expenses...

Will you decide to take the easy route of doing simple commoner work? Or will you go through harsh training to climb the ranks within the military? Or maybe will you decide to study hard and enrol in a magic academy, learning life-impacting spells? Your career path is open-ended, the decision is up to you.

Eventually, your age will catch up to you. You will be given an option to prestige and gain xp multipliers (based on the performance of your current life) for your next life at the cost of losing all your levels and assets. Fear not though, as you will re-gain your levels much, much more quickly than in your previous life...

### Where can I play Progress Knight?
Progress Knight can be played on the following sites:  
- [Github Pages](https://ihtasham42.github.io/progress-knight/)  
- [Armor Games](https://armorgames.com/progress-knight-game/19095)
- [Crazy Games](https://www.crazygames.com/game/progress-knight)

### How XP is calculated

Open the **ⓘ** beside any job or skill to see its current XP per day and where it comes from. Every task starts at **10 XP per in-game day**. Multiply that by the task's rebirth bonus, your Happiness, and the skills or equipped items that affect that particular task. Evil also multiplies XP for Dark magic skills. The game rounds the final rate to the nearest whole XP.

Your rebirth bonus is **1 + the task's best level ÷ 10**. The Happiness row already includes any factors listed beneath it, such as Meditation and your current housing. Time warping changes how quickly in-game days pass, so a job or skill can gain XP faster in real time while its XP per day stays the same.

### Local development

Use Node.js 20.19+ on the 20.x line or Node.js 22.12 and newer.

```sh
npm ci
npm run dev
npm test
npm run typecheck
npm run build
```

The production build runs the strict TypeScript checks before Vite bundles the game. Vite writes the production site to `dist/`. Serve that directory as a static site. To check the production build locally, run `npm run preview`.

### Existing saves

On the same browser origin, Progress Knight reads the original `gameDataSave` entry and writes the upgraded save to `progressKnight.save`. The original entry is retained. On another origin, use **Settings → Export** in the original game and **Settings → Import** in the new game. The game imports the original export and both versioned formats. Settings supports copying save codes and downloading or opening a save file.

Open tabs use elapsed time to catch up when the browser delays background timers. Progress resumes from the saved state when the game is reopened.

Version 2 stores current life, rebirth history, settings, and completed unlocks. Training and best levels are sparse and keyed by stable content IDs. A save created before a new task was added starts that task at level zero.

### Adding content

Add jobs, skills, and items to the corresponding file under `src/game/content/`. The object key is the save ID and `name` is the display label. Keep the ID stable when renaming a label. Add categories in `src/game/catalog.ts`. Jobs promote to the next entry in their category, in declaration order.

Each entry specifies its own unlock rule. Skills and items can apply multipliers to a global stat, a job or skill category, or an individual task. Use `order` when an effect must apply at a particular point in the multiplier sequence. Item `slot` controls whether it occupies the housing slot or can be equipped alongside other items. `savingsDays` sets a shop unlock in multiples of the base daily cost.

For example, add this entry to the skills catalog to grant military XP after reaching Strength level 20:

```ts
"Drill practice": {
    name: "Drill practice",
    category: "Combat",
    maxXp: 100,
    effect: linear(0.01),
    description: "Military xp",
    tooltip: "Practice formations and drills.",
    unlock: { requirement: levels(["Strength", 20]) },
    modifiers: [{ stat: "xp", target: { category: "Military" } }],
},
```

### UI components

Shared controls live in `src/components/ui/` and use shadcn/ui. Theme colors live in `src/styles.css`. Add components with `npx shadcn@4.23.1 add <component>`.

The header helmet is based on the published [Progress Knight cover](https://www.crazygames.com/game/progress-knight). The Discord symbol comes from the [Discord brand kit](https://discord.com/branding). Interface and coin icons use [Lucide](https://lucide.dev/).
