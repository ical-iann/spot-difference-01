# Twin Lantern Market — Spot the Difference

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/ical-iann/spot-difference-01/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/ical-iann/spot-difference-01/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Twin Lantern Market is my entry for the [make.fun spot-the-difference bounty](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400): three hand-drawn procedural scenes (a lantern night market, a harbour at dawn, and a glasshouse garden) each hide 7, 9 and 11 fair differences between the ORIGINAL and TWIN panels — click either picture to mark one, chain combos for bonus points, spend limited hints when stuck, and beat the shrinking timer before wrong clicks eat your clock.

## How to play

- **Mouse / touch:** click a difference on either panel; both panels get the green marker ring.
- **Keyboard:** arrow keys move the aiming reticle, Enter/Space marks, H spends a hint, N goes to the next level, R restarts, M mutes.
- Scoring: 250 points per find plus a combo bonus, −60 and −8 seconds for a wrong click, −150 for a hint, and a time bonus for clearing a level early.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

No dependencies, no network, no image or audio assets: every scene is canvas paths and every sound is a WebAudio oscillator. Source is split by job under `game/src/` (`scenes.js` difference tables, `draw.js` renderer, `state.js` rules, `input.js`, `audio.js`, `main.js` layout and loop).
