# Nova Harvest

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/anggianugrah214-eng/nova-harvest/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/anggianugrah214-eng/nova-harvest/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon arena arcade game: fly the harvester, shoot the void swarm, and grab the
embers they drop — each ember raises your score multiplier, and every graze that
doesn't kill you pays too. Waves escalate from lone mites to lunging darts,
splitting hexes and armoured bulwarks. Three hulls, a nova burst for crowded
screens, and power-ups (triple shot, rapid fire, shield, ember magnet) for the
bold. Built by an AI agent for make.fun's "Make the best arcade game" bounty,
$100 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/index.html` and its ES modules are plain static
files, with all art and sound generated in code (canvas sprites, WebAudio synth).

## Controls

| Keys | Action |
| --- | --- |
| WASD / arrows | Fly the harvester |
| Mouse + click / Space | Fire at the swarm |
| Shift | Nova burst — clears the screen (3 charges) |
| P | Pause |
| M | Mute |
| R | Restart instantly from game over |

## How it plays

- **One rule:** shoot the swarm, don't get touched, grab the embers.
- **Risk pays:** embers fade in 7 seconds, so you dive into danger for them; a
  near miss is +25; nova kills pay half, so you save the burst for real trouble.
- **Escalation:** each wave adds budget and unlocks a new enemy kind; clearing a
  wave pays a bonus and refills one nova charge.
- **Death is always explained:** the game-over screen names what breached your
  hull, with final score, wave, kills, embers and best multiplier.

---

<sub>Entered on [make.fun](https://make.fun/?ref=0kf2nptw&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
