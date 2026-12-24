# KRN Dog Frenzy

A browser game about running a Korean corn dog stall at a night market. Take orders, then skewer, batter, coat, fry and finish each dog to match its ticket.

## Run it

```
npm install
npm run dev      # play while developing
npm test         # check the game rules
npm run build    # make a version to put online, in dist/
```

## Change it

- `src/data/balance.ts` holds every tuning number: fry times and zones, score weights, tips, day pace, perks, boosts, festivals, twist nights, specials, drinks and sides, and minigames.
- `src/data/lessons.ts` holds the tutorial and help wording.
- `src/data/decor.ts`, `boosts.ts`, `festivals.ts`, `gifts.ts` and `minigames.ts` hold the names, prices and wording for the evening shop.
- `src/data/nights.ts`, `recipes.ts`, `extras.ts` and `book.ts` hold the twist nights, the specials, the drinks and sides, and the pages of the stamp book.
- `src/data/guests.ts` holds the four closers who each introduce something new to order, and when they come.
- `src/data/` also holds ingredients, customers, the unlock order and shop upgrades.
- `src/logic/` holds the rules, with no drawing code. `src/stations/` and `src/render/` hold the screens and art. `src/minigames/` draws the four minigames, and their rules are in `src/logic/minigames/`.

While running `npm run dev`, add these to the address to test later parts of the game. A `rank` in the address never touches your real save.

- `?rank=16&money=200` starts at that rank with that much money.
- `?rank=5&day=5` picks the day too. Festivals fall on days 5, 10, 15 and 20. The evening minigames go round in order: day 3 topping catch, 4 darts, 5 dalgona, 6 claw machine.
- `?rank=10&day=8` brings Luna Vox and the first drink, `?rank=12&day=12` Chef Bok and the first side, `?rank=15&day=18` Captain Pyo and the first two-dog order, and `?rank=20&day=22` Titan Baek and the first XL dog. Each comes last that night. `?rank=20&day=28` has every step. Twist nights start on day 7, on two of the four nights between festivals.
- `?rank=1` replays day 1 with the tutorial.
- `?speed=4` runs the day four times faster.
