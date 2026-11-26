# Stretch — make your leave go further

Built for **Vladimir Techlog · From Problem to Product, episode 01**: one everyday problem, turned into a real app.

**Try it:** https://vladimirjosifoski.github.io/stretch/ · **Watch the episode:** [[YouTube link]](https://www.youtube.com/watch?v=zqp7pneCcqE)

![Stretch: 44 days off for 20 days of leave](docs/img/stretch.png)

Stretch places your annual leave next to weekends and public holidays, so the days you book join up into longer breaks.
It doesn't create days off. It shows which ones you already have and where your leave goes furthest.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 22 engine tests (node:test + tsx)
npm run build    # production build with Vite
```

`npm run build:offline` (esbuild + Tailwind's compiler, no Vite) is how it was built in a sandbox with no npm registry.

## How it works

- `src/engine/` — pure TypeScript, no UI:
  - `calendar.ts` labels each day (work / weekend / holiday) for the year, plus 10 days either side.
  - `opportunities.ts` lists every run of working days as leave, grows it over the free days around it, and scores it.
  - `plan.ts` runs dynamic programming over intervals: best[k][leave][breaks] = max(skip, take). There's also a greedy plan for comparison.
  - `baseline.ts` is the "booked as plain weeks" comparison.
- `src/lib/holidayApi.ts` — live public holidays from Nager.Date, then the browser cache, then the bundled 2027 list (`src/data/holidays2027.ts`, 11 countries).
- `src/components/` — preferences, break cards, year calendar, strategy comparison.
- `docs/DEVLOG.md` — real issues found during the build.

Holiday data: [Nager.Date](https://date.nager.at), nationwide holidays only. Check dates with your employer.
Fonts: Fraunces and DM Sans (SIL Open Font License, see `public/fonts`).

## Licence

MIT. See [LICENSE](LICENSE).
