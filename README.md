# CHALKLINE

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/butayarodomo/chalkline-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/butayarodomo/chalkline-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

> **Shape the move · Trap the press · Rise into the roof.**

Built for the [`Make the best soccer game`](https://make.fun/bounty/best-soccer-game-20261207-1600) bounty on [make.fun](https://make.fun).

An original, offline 3D broadcast-perspective tactical 7v7 soccer game built with zero external dependencies, pure Canvas2D 3D projection, 120 Hz ball & spring-mesh net physics, coordinated Press Trap AI, and procedural Web Audio.

## Core Mechanics

- **Shaped Move Chain (`MOVE ×2..×4`)**: Completing progressive passes draws chalk-and-gold combination lines on the turf and builds shooting poise (`+24%` max composure).
- **Stamina Press Tax**: Endless sprinting fatigues legs (`TIRED LEGS`), causing heavier touches and slower bursts; disciplined spacing recovers stamina naturally.
- **2-Player Press Trap (`E` off-ball)**: Calls the nearest teammate to pinch the passing lane. Forcing a turnover inside the trap restores `+16%` stamina to both defenders.
- **Rising Shot Arc (`F` or Right-Click hold)**: Charge through `LOW DRIVE -> RISING STRIKE -> UPPER 90` for true 3D ball flight with Magnus backspin lift, woodwork clang deflections, diving goalkeepers, spring-mesh goal net ripples, and full-stadium crowd eruption.

## Controls

| Action | Input |
|---|---|
| Move / Aim | `WASD` or Arrow keys (plus mouse pointer ground aim) |
| Sprint | `Shift` |
| Pass / Switch Defender | `Space` / `J` / `Left-Click` |
| Curved Through-Ball (on ball) / Press Trap (off ball) | `E` / `K` |
| Rising Shot (hold & release on ball) / Tackle (off ball) | `F` / `L` / `X` / `Right-Click` |
| Switch Defender | `Q` / `Tab` |
| Tactical Formation (`2-2-2`, `3-2-1`, `2-3-1`) | `1` / `2` / `3` |
| Pause / Sound / Instant Rematch | `P` (or `Esc`) / `M` / `R` |

## Run Locally & Build Dossier

```bash
# Play offline at http://127.0.0.1:8080
node serve.ts

# Verify deterministic dossier generation
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Architecture (`game/src/`)

- `config/` — `pitchDimensions.js`, `clubBook.js` (6 original clubs), `weatherPlates.js` (3 lighting/turf plates), `formations.js`
- `core/` — `fixedStepLoop.js` (`120 Hz`), `inputController.js`, `simulationStep.js`, `seededRng.js`
- `ball/` — `ballFlight3D.js`, `magnusSpinAndBounce.js`, `netRipplePhysics.js`
- `play/` — `playerMovement.js`, `ballControlDribble.js`, `passWeightAndLead.js`, `risingShotArc.js`, `shapeMoveChain.js`, `staminaPressTax.js`, `pressTrapTrigger.js`, `tackleDuel.js`, `playerSwitch.js`
- `ai/` — `formationShape.js`, `supportRunLines.js`, `pressAndCover.js`, `passingDecision.js`, `goalkeeperDive.js`
- `art/` & `crowd/` — `broadcastCamera.js`, `broadcastRenderer.js`, `pitchMarkings.js`, `goalFrameRenderer.js`, `kitRenderer.js`, `ballAtSpeed.js`, `tacticalOverlays.js`, `terraceStands.js`, `stadiumCrowdWave.js`, `goalLineEruption.js`
- `ui/` & `audio/` — `scoreboardHud.js`, `matchScreens.js`, `crowdAndWhistleAudio.js`

## License

MIT License — see [LICENSE](./LICENSE).
