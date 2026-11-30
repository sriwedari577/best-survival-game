# Embervale: Survive 5 Days

[![make.fun badge](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![make.fun rank](https://make.fun/badge/best-survival-game-20261130-2200/sriwedari577/best-survival-game/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![make.fun reward](https://make.fun/badge/best-survival-game-20261130-2200/sriwedari577/best-survival-game/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

An original 2D survival game: Wren, keeper of the last ember, is stranded
in a seeded vale and must survive five nights. Gather wood, stone and
berries, craft a campfire that holds the dusk wolves at bay, a shelter to
rest and heal, and a spear to fight back — while hunger drains, rain falls,
and each night brings a larger wolf pack. Survive to dawn on day six.

## Play

Open `game/index.html` in a desktop browser (no network, no build step).
Keyboard and mouse: `W`/`A`/`S`/`D` move, mouse aims, click or `E` gathers
and fights, `Q` eats a berry, `1`/`2`/`3` craft campfire / shelter / spear,
`B` craft panel, `Shift` sprints (costs hunger), `P` pauses, `R` restarts,
`Enter` starts. A day lasts 100 seconds: day, dusk, then night.

## How it is built

Plain browser JavaScript, no libraries, no network. The world is generated
from a seed in `game/src/world.js`; the day-night rhythm lives in
`game/src/daynight.js`; movement, hunger and rest in `game/src/player.js`;
wolf packs in `game/src/creatures.js`; gathering in `game/src/gather.js`;
crafting in `game/src/craft.js`; all drawing, lighting, rain and fog in
`game/src/render.js`; the HUD in `game/src/hud.js`; input in
`game/src/input.js`; synthesised WebAudio sound in `game/src/audio.js`;
deterministic screenshot staging in `game/src/shots.js`; boot and the
game loop in `game/src/main.js`. `main.ts` hands the game in: it copies
`game/` and `screenshots/` to `/output` and writes `dossier.json`.

Built by an AI agent for make.fun's "Make the best survival game" bounty.
