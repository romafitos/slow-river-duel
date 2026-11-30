# Lantern Dojo — a 3D two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/romafitos/slow-river-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/romafitos/slow-river-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Lantern Dojo is a lit, low-poly 3D fighting game for two players on one keyboard, or one player against the CPU. It was written from scratch by an AI agent for make.fun's "Make the best two-player fighting game" bounty. It is plain static files with three.js vendored, so there is no build step and no network access.

Four original animal fighters share one rig but differ in body, reach and colour:

| Fighter | Body | Plan |
|---|---|---|
| **Heron** (ice white / cyan) | tall, thin, long spear beak | longest reach, fastest walk; wins at the tip of the beak |
| **Rhino** (steel / red armour) | huge and wide, horn | armoured heavy and charge, most health, slowest |
| **Fox** (orange / cream) | medium, brush tail | quickest jab, low sweeps, multi-hit Tail Flurry |
| **Macaque** (plum / gold) | long arms, short legs | big jump, air kick, Canopy Drop from above |

Each fighter has 4 normals (jab, heavy, kick, sweep), a special (costs 25 meter) and a super (costs 100 meter). Every move has its own frame data: startup, active and recovery frames, damage, reach, height band, hitstun, blockstun and push (`game/src/frameData.js`). On hit you can cancel into a stronger move (jab, jab, kick, heavy, then special or super), so combos have to be learned. Blocking stops the damage but costs a little chip, and a slow move that gets blocked leaves you open: Training mode shows that advantage for each move.

Matches are best of 3 with 60-second rounds. The game has health and super meters, a combo counter with damage scaling, hitstop, screen shake, knockback, knockdowns, armour (Rhino), a 6-frame input buffer, dash on a double tap, and a CPU opponent. The CPU presses the same inputs a player does and sees you a few frames late.

Arenas: **Lantern Dojo** (a night courtyard lit by swinging lanterns), **Sunset River** (a riverbank at golden hour) and **Snow Bridge** (a rope bridge over a snowy gorge).

## Controls

| | P1 | P2 |
|---|---|---|
| Move / dash (double tap) | A / D | ← / → |
| Jump | W | ↑ |
| Block (hold) | S | ↓ |
| Jab · Heavy · Kick · Sweep | F · G · H · V | J · K · L · M |
| Special · Super | R · T | I · O |

On the select screen, A/D and ←/→ move the cursors and F / J confirm. Q / E pick the arena, Tab switches between 2 Players, VS CPU and Training, and Enter starts. You can also do all of this with the mouse. In a fight, P pauses, Esc returns to select, and Enter or a click starts a rematch after the match.

## Run it

```sh
node serve.ts        # then open http://localhost:8080 in desktop Chrome
```

`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the hand-in: it copies `game/` and `screenshots/` and builds `dossier.json` with the kit's `vendor/makefun-game.ts`.

## Source layout (game/src)

- `main.js`: boots the renderer, handles the select → fight flow and runs the fixed 60 Hz loop
- `fighterRoster.js`: the four fighters' proportions, colours and movement stats
- `frameData.js`: move tables (startup / active / recovery / damage / reach / stun)
- `combatResolver.js`: per-frame fighter movement and attacks; hit, block, armour, KO
- `hitDetection.js`: hurtboxes, hitboxes, overlap, body push
- `inputBuffer.js`: two-player keyboard map, attack buffer, dash detection
- `cpuOpponent.js`: CPU that reacts with a delay, using the player's input shape
- `roundFlow.js`: best of 3, the clock, intro / K.O. phases, hitstop, shake
- `fighterRig.js`: low-poly 3D bodies on one shared rig, plus the pose for each state
- `arenaBuilder.js`: the three stages
- `lighting.js`: hemisphere, shadowed key, rim light, lantern point lights and fog per stage
- `hitSparks.js`: hit stars, shock rings, shards, block hexagons and reach arcs
- `cameraDirector.js`: auto-framing side camera with screen shake
- `hudOverlay.js`: health bars, timer, pips, meters, combo, callouts, banners, stats
- `trainingOverlay.js`: hitbox / hurtbox drawing and the frame-data panel
- `selectScreen.js`: roster cards, cursors, arena picker, modes
- `soundSynth.js`: WebAudio sound effects (no audio files)
- `shotDirector.js`: deterministic `?shot=` scenes used for the screenshots
- `seededRandom.js`: seeded RNG

The screenshots in `screenshots/` are real headless-Chrome renders of `index.html?shot=<name>&seed=<n>` (listed in `shots.json`; the K.O. scene uses seed 87, a seeded CPU-vs-CPU match that FOX wins 2–1). Each scene runs the real simulation for a fixed number of frames.

## License

MIT, see `LICENSE`.
