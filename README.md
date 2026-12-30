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

- `src/data/balance.ts` holds every tuning number: fry times and zones, score weights, tips, day pace, perks, boosts, festivals, twist nights, specials, drinks, stories and the cats.
- `src/data/lessons.ts` holds the tutorial and help wording.
- `src/data/calendar.ts` says what each of the 30 nights is, and which story it is meant for. A story marked `light` in `stories.ts` is over as the stall opens and can go on a hurried night. The rest wait for one with time.
- `src/data/decor.ts`, `boosts.ts`, `festivals.ts` and `gifts.ts` hold the names, prices and wording for the evening shop.
- `src/data/cats.ts` holds the strays in the alley and what can be bought for them. The rules are in `src/logic/cats.ts`, and `src/alley/` draws the scenes.
- `src/data/stories.ts` holds the stories. Every story needs an ending in `ENDINGS`, which earns its stamp, and something lasting in `rewardsOf` that can't be had any other way.
- `src/data/cutscenes.ts` holds the short scenes that play when somebody gets what was meant for them. The stall is paused while one plays. To add one, write its shots there and call `app.cutscene`. Hints from the wrong customers are `HINTS` in `stories.ts`.
- The shop starts worn out and is put right as things are bought or won for it. `src/data/fixup.ts` holds its states, how many things each takes, and what turns up in it. `src/logic/fixup.ts` works out which it is in, and `src/render/room.ts` paints it, for the counter and the kitchen. The story of whoever had it before starts with the `intro` cutscene and ends with `whole` on night 30, once he and his old partner have made up (`half`) and the street is saved (`street`).
- `MIRROR` in `src/data/closet.ts` can turn off players making their own character, along with the cutscene shots that they are in.
- `src/data/closet.ts` holds what whoever runs the stall can look like, and their clothes. Every piece goes in one of the `SLOTS` (tops, hats, glasses, earrings and neck). To add one, add a line to `GARMENTS`. Everybody has the ones marked `start`, and the rest are worn by whoever has their id in `closet` in the save. `src/ui/creator.ts` is the mirror where they are chosen, and `src/render/me.ts` has the look that cutscenes draw.
- `src/data/nights.ts`, `recipes.ts`, `extras.ts` and `book.ts` hold the twist nights, the specials, the drinks and sides, and the pages of the stamp book.
- `src/data/tracks.ts` lists the recordings that can be picked in the pause menu, with who made each and which customer gives it to the player at four stars. They are all in the public domain (CC0), from opengameart.org, and their files are in `src/tracks/`. To drop one, delete its line and its file.
- `src/data/guests.ts` holds the four closers who each introduce something new to order, and when they come.
- `src/data/` also holds ingredients, customers, the unlock order and shop upgrades.
- `src/logic/` holds the rules, with no drawing code. `src/stations/` and `src/render/` hold the screens and art.

While running `npm run dev`, add these to the address to test later parts of the game. A `rank` in the address never touches your real save.

- `?rank=16&money=200` starts at that rank with that much money.
- `?rank=5&day=5` picks the day too. Every night is in `src/data/calendar.ts`: festivals fall on days 5, 11, 16, 20 and 30. The first stray turns up on the night of day 3, so `?rank=4&day=4` and Continue goes straight to it.
- `?rank=10&day=8` brings Luna Vox and the first drink, `?rank=12&day=12` Chef Bok and the first topping, `?rank=19&day=19` Captain Pyo and the first two-dog order, and `?rank=21&day=21` Titan Baek and the first XL dog. Each comes last that night. `?rank=20&day=28` has every step.
- `?alley=4&money=60` goes straight to the cats on the evening after that day. The old neon can be mended from `?alley=5`, and `&neon=all`, `street`, `sign` or `none` picks what already works.
- `?rank=9&day=9&people=2&stars=4` is a short night that ends with somebody giving a tape, as everybody is one good dog from five stars. `&songs=all` has every tape.
- `?rank=1` replays day 1 with the tutorial. With `&look=new`, and `MIRROR` on, New game or Continue goes to the mirror first, as it does for anybody who hasn't made their character.
- `?speed=4` runs the day four times faster, and `?people=4` makes it a short one.
- `?rank=15&day=15&tales=parcel:minji,bribe:burnt` picks how the stories have ended.
- `?rank=12&day=12&fix=0` to `&fix=4` shows the shop in each of its states.
- `?scene=intro` plays a cutscene by itself. The others are `dug`, `owner`, `guessed`, `whole`, `together`, `reunited`, `offer`, `street`, `epilogue`, `parcel`, `napkin`, `bribe`, `half`, `letter`, `critic`, `bandLuna`, `bandSooah` and `caught`, and `tape-bossa`, `tape-tea`, `tape-city`, `tape-piano` and `tape-twoam`.
