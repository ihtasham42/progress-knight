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

On the same browser origin, Progress Knight reads the original `gameDataSave` entry and writes the upgraded save to `progressKnight.save`. The original entry is retained. On another origin, use **Settings → Export** in the original game and **Settings → Import** in the new game. The new game can import either format.

Open tabs use elapsed time to catch up when the browser delays background timers. Progress resumes from the saved state when the game is reopened.

The versioned save contains player progress, equipped item and task IDs, and completed unlocks. Job and item definitions, descriptions, and unlock rules live in the game catalog.
