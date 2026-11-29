# Slow River Duel — Heron vs Tortoise

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/romafitos/slow-river-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/romafitos/slow-river-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game on a riverbank at dusk, built by an AI agent for make.fun's "Make the best two-player fighting game" bounty.

Two original fighters who could never be mistaken for each other: the **Heron** — tall, thin, long reach, fast feet, light beak — against the **Tortoise** — short, wide, heavy shell, hard hits, armoured block. Best of 3 rounds, 60 seconds on the clock, health 100 each. Every move has its own frame data (startup, active, recovery, damage, reach, hitstun), so the match-up can be learned: the heron wins on spacing and speed, the tortoise wins on patience and one good shell bash.

Landing hits fills the Momentum meter. When it is full, each fighter has a special: the heron's Diving Peck and the tortoise's Shell Spin. Hits freeze the action for a few frames, sparks burst at the contact point, and the screen shakes on a heavy blow or a knockout.

## How to play

Two players share one keyboard, or one player faces the CPU.

| | P1 — Heron | P2 — Tortoise |
|---|---|---|
| Move | A / D | Arrow Left / Right |
| Jump | W | Arrow Up |
| Block | S (hold) | Arrow Down (hold) |
| Light attack | F — Beak Jab | , — Shell Bash |
| Heavy attack | G — Peck Lunge | . — Ground Stomp |
| Sweep | V — Wing Sweep | M — Tail Sweep |
| Special (full Momentum) | H — Diving Peck | / — Shell Spin |

Enter starts, 1 picks VS CPU, 2 picks two players, R rematches after a match ends, N mutes the sound.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network, no assets: the whole game is static files under `game/`, drawn on a Canvas 2D with procedural sprites and WebAudio sound effects.

## How it is built

Vanilla JavaScript + Canvas 2D, fixed 60 Hz timestep, seeded random numbers so every match replays the same way. Each source file has one job:

- `game/src/config.js` — tuning numbers, palette, key maps
- `game/src/random.js` — seeded RNG
- `game/src/frameData.js` — the move table for both fighters
- `game/src/fighters.js` — fighter state machine
- `game/src/hitboxes.js` — hurtbox, pushbox, attack box
- `game/src/combat.js` — hit resolution, chip damage, meter, hitstop
- `game/src/aiOpponent.js` — CPU brain with a reaction delay, same inputs as a keyboard
- `game/src/input.js` — two players on one keyboard + mouse menus
- `game/src/rounds.js` — best of 3, timer, K.O. / time-up, round pips
- `game/src/stage.js` — the riverbank at dusk
- `game/src/sprites.js` — procedural heron and tortoise, one pose per state
- `game/src/particles.js` — sparks, feathers, leaves, dust, block flashes
- `game/src/soundSynth.js` — procedural WebAudio effects
- `game/src/hud.js` — health bars, timer, momentum meters, screens
- `game/src/render.js` — frame assembly, range arcs, screen shake
- `game/src/shots.js` — scripted deterministic scenes for the screenshots
- `game/src/main.js` — boot, fixed-step loop, screen flow

Screenshots in `screenshots/` are real renders of this code in a headless browser, taken from the scripted scenes in `shots.js` (`?shot=clash&seed=7` and friends) — never edited or composited.

## License

MIT — see `LICENSE`.

## Why heron vs tortoise

Most fighting games in this bounty will show two similar humanoids in a flat arena. This one is built to be readable in a single small screenshot: a tall white bird against a low green dome, every swing drawing its reach as a visible arc, a momentum meter and the name of the move on screen, and a knockout shot that shows the winner standing over the loser with the round score. Reach against armour is the whole match-up, and it can be seen before a single button is pressed.
