# the-last-light

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/GENTLE-GIANT-18/last-light-point-click/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/GENTLE-GIANT-18/last-light-point-click/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Last Light — a point-and-click lighthouse mystery.** You are Wren, the new
apprentice keeper. The great lamp has gone dark, a storm is pushing a ship toward
the rocks, and only you can relight it.

## How it plays

- **Two painted scenes**: the keeper's cottage at dusk, and the lantern room above it.
- **A real puzzle chain**: talk to Maren → read her journal (the drawer code is the
  year the lamp was first lit: 1847) → open the drawer (brass key + lens cloth) →
  take the oil can → unlock the lantern room → oil the lamp → polish the lens →
  light it with a match → pull the lever and swing the beam out to sea.
- **A character who guides**: Maren's hints change as you make progress; wrong uses
  get a guiding line, never a dead end.
- **Tension and score**: the ship creeps closer through the storm; polishing the lens
  earns +500, a fast finish with few clicks earns more. Win screen shows your score
  and rank title (Keeper First Class down to a steady light).
- **Living art, no files**: layered SVG scenes, fireplace glow, rain on the window,
  dust motes, idle character animation — plus synthesized WebAudio ambience. Fully
  offline; no network request, no library.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. Click a glowing spot to
look at it or talk to it; click an inventory item, then a spot, to use it there.
`?shot=cover|clue|lantern|win` stages a scene for screenshots.

## Hand in

```sh
node main.ts    # writes game/, screenshots/ and dossier.json to /output
```
