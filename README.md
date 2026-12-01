# NOVA RING

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Alim-14-code/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Alim-14-code/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game for the make.fun competition
[best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000):
you are the lone ship orbiting a reactor core, and the invaders keep
spiralling in from the dark. Shoot them down before they touch the core —
and fly close to them on purpose, because every graze raises your RISK
multiplier up to x8.

## How to play

- **← → or A / D** — orbit the core. The **mouse** steers too: the ship
  follows the angle your cursor points at.
- **SPACE or click** — fire a bolt outward from the ship.
- **P or Esc** — pause. **M** — mute the synthesised sound effects.
- **Goal** — destroy invaders, survive the waves, protect the core.
  An invader that reaches the core costs a life; so does a collision.
  Three lives, then game over.
- **Scoring** — a kill pays its kind's points times the RISK multiplier
  (shard 100, dart 150, splitter 200). A graze — an invader passing close
  without touching you — pays +25 and raises the multiplier one step.
  Taking a hit drops the multiplier back to x1. Clearing a wave pays +250.

## The invaders

- **Shard** (pink triangle) — slow, spirals in.
- **Dart** (orange diamond) — fast, flies straight at the core.
- **Splitter** (purple hexagon) — tough, two hits, breaks into two shards.

Waves grow in count and speed; the core pulses, the field shakes when it
is hit, and the best score is kept between visits.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — `game/index.html` plus its ES modules under `game/src/`,
no build step, no network request, no assets to download. Sound is
synthesised with WebAudio.
