/**
 * Advances one 120 Hz fixed simulation tick across players, AI, ball physics, rules, and camera.
 */
import { stepBallPhysics3D } from '../ball/ballFlight3D.js';
import { stepNetRipple } from '../ball/netRipplePhysics.js';
import { stepBroadcastCamera } from '../art/broadcastCamera.js';
import { stepCrowdAndConfetti } from '../crowd/goalLineEruption.js';
import { arrangeKickoffPositions } from '../match/kickoffFlow.js';
import { checkGoalScored } from '../match/goalLineCheck.js';
import { stepMatchClock } from '../match/matchClock.js';
import { recordPossessionTick } from '../match/matchStats.js';
import { checkBoundarySetPieces } from '../match/setPieceRestarts.js';
import { updateBallControl } from '../play/ballControlDribble.js';
import { executePass } from '../play/passWeightAndLead.js';
import { updatePlayerKinematics, resolvePlayerCollisions } from '../play/playerMovement.js';
import { switchControlledPlayer } from '../play/playerSwitch.js';
import { updatePressTrap } from '../play/pressTrapTrigger.js';
import { executeRisingShot } from '../play/risingShotArc.js';
import { stepMoveChainSegments } from '../play/shapeMoveChain.js';
import { updateStaminaPressTax } from '../play/staminaPressTax.js';
import { performTackleLunge } from '../play/tackleDuel.js';
import { computeTeamAnchors } from '../ai/formationShape.js';
import { stepGoalkeeperAi } from '../ai/goalkeeperDive.js';
import { stepAiCarrierDecision } from '../ai/passingDecision.js';
import { assignDefensiveTargets } from '../ai/pressAndCover.js';
import { computeSupportRunTarget } from '../ai/supportRunLines.js';

let pressTrapPulseTimer = 0;

function resolveAimVector(player, inputState) {
  let ax = inputState.moveX;
  let ay = inputState.moveY;
  if (Math.hypot(ax, ay) < 0.1 && inputState.mouseWorld) {
    const dx = inputState.mouseWorld.x - player.x;
    const dy = inputState.mouseWorld.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.5) {
      ax = dx / d;
      ay = dy / d;
    }
  }
  if (Math.hypot(ax, ay) < 0.1) {
    ax = Math.cos(player.facing);
    ay = Math.sin(player.facing);
  }
  return { ax, ay };
}

export function stepMatchSimulation(state, inputState, dt) {
  // Decay diagnostics & callouts
  if (state.diagnostics.calloutTimer > 0) {
    state.diagnostics.calloutTimer = Math.max(0, state.diagnostics.calloutTimer - dt);
  }
  if (state.diagnostics.boardBannerTimer > 0) {
    state.diagnostics.boardBannerTimer = Math.max(0, state.diagnostics.boardBannerTimer - dt);
  }

  stepNetRipple(state.nets.west, dt);
  stepNetRipple(state.nets.east, dt);
  stepCrowdAndConfetti(state, dt);
  stepMoveChainSegments(state, dt);
  stepBroadcastCamera(state, dt);

  if (state.phase === 'menu') {
    // Gentle warmup breathing on pitch behind pre-match programme
    for (const p of state.players) {
      p.gaitPhase = (p.gaitPhase + 1.8 * dt) % (Math.PI * 2);
      p.stride = 0.12;
    }
    return;
  }

  if (state.phase === 'paused' || state.phase === 'halftime' || state.phase === 'fulltime') {
    return;
  }

  if (state.phase === 'kickoff') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      state.phase = 'live';
      const kicker =
        state.players.find((p) => p.team === state.kickoffTeam && p.role === 'FWD') ??
        state.players.find((p) => p.team === state.kickoffTeam && p.role !== 'GK');
      if (kicker) {
        state.ball.ownerId = kicker.id;
        state.ball.lastTouchId = kicker.id;
        state.ball.lastTouchTeam = kicker.team;
        if (kicker.team === 0) state.controlledId = kicker.id;
      }
    }
    return;
  }

  if (state.phase === 'setPiece') {
    stepBallPhysics3D(state, dt);
    state.phaseTimer -= dt;
    const sp = state.setPiece;
    const taker = sp ? state.players.find((p) => p.id === sp.takerId) : null;
    if (state.phaseTimer <= 0 || (taker && taker.team === 0 && (inputState.passBuffer > 0 || inputState.throughOrTrapBuffer > 0))) {
      inputState.passBuffer = 0;
      inputState.throughOrTrapBuffer = 0;
      state.phase = 'live';
      if (taker) {
        const { ax, ay } = taker.team === 0 ? resolveAimVector(taker, inputState) : { ax: Math.cos(taker.facing), ay: Math.sin(taker.facing) };
        executePass(state, taker, ax, ay, false);
      }
    }
    return;
  }

  if (state.phase === 'goalCelebration') {
    stepBallPhysics3D(state, dt);
    for (const p of state.players) {
      const celebrateMove = p.celebrateTimer > 0 ? 0.35 : 0;
      updatePlayerKinematics(p, celebrateMove * Math.cos(p.facing), celebrateMove * Math.sin(p.facing), false, dt);
    }
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      arrangeKickoffPositions(state, state.kickoffTeam);
      state.phase = 'kickoff';
      state.phaseTimer = 0.75;
      state.crowd.eruption = 0.15;
    }
    return;
  }

  // === LIVE PLAY STEP ===
  computeTeamAnchors(state, 0);
  computeTeamAnchors(state, 1);

  const { ball, players } = state;
  const carrier = ball.ownerId ? players.find((p) => p.id === ball.ownerId) : null;
  let human = players.find((p) => p.id === state.controlledId) ?? players[5];
  if (human.team !== 0) {
    human = players[5];
    state.controlledId = human.id;
  }

  // Handle human action buffers
  if (carrier && carrier.id === human.id) {
    pressTrapPulseTimer = 0;
    const { ax, ay } = resolveAimVector(human, inputState);

    if (inputState.shootHeld) {
      human.shotCharge = Math.min(1.0, human.shotCharge + dt / 0.76);
    }
    if (inputState.shootRelease) {
      inputState.shootRelease = false;
      executeRisingShot(state, human, Math.max(0.20, human.shotCharge), ax, ay);
    } else if (inputState.passBuffer > 0) {
      inputState.passBuffer = 0;
      human.shotCharge = 0;
      executePass(state, human, ax, ay, false);
    } else if (inputState.throughOrTrapBuffer > 0) {
      inputState.throughOrTrapBuffer = 0;
      human.shotCharge = 0;
      executePass(state, human, ax, ay, true);
    }
  } else {
    human.shotCharge = 0;
    inputState.shootRelease = false;

    if (inputState.switchBuffer > 0 || inputState.passBuffer > 0) {
      inputState.switchBuffer = 0;
      inputState.passBuffer = 0;
      switchControlledPlayer(state);
      human = players.find((p) => p.id === state.controlledId) ?? human;
    }
    if (inputState.throughOrTrapBuffer > 0) {
      inputState.throughOrTrapBuffer = 0;
      pressTrapPulseTimer = 1.65;
    }
    if (inputState.tackleBuffer > 0) {
      inputState.tackleBuffer = 0;
      performTackleLunge(state, human);
    }
  }

  if (pressTrapPulseTimer > 0) pressTrapPulseTimer = Math.max(0, pressTrapPulseTimer - dt);
  updatePressTrap(state, pressTrapPulseTimer > 0, dt);

  const defTargets0 = assignDefensiveTargets(state, 0);
  const defTargets1 = assignDefensiveTargets(state, 1);

  for (const p of players) {
    let desireX = 0;
    let desireY = 0;
    let sprint = false;

    if (p.id === human.id) {
      desireX = inputState.moveX;
      desireY = inputState.moveY;
      sprint = inputState.sprint && p.stamina > 0.08;
    } else if (p.role === 'GK') {
      const res = stepGoalkeeperAi(state, p, dt);
      desireX = res.desireX;
      desireY = res.desireY;
      sprint = res.sprint;
    } else if (carrier && carrier.id === p.id) {
      const res = stepAiCarrierDecision(state, p, dt);
      desireX = res.desireX;
      desireY = res.desireY;
      sprint = res.sprint;
    } else if (carrier && carrier.team === p.team) {
      const sup = computeSupportRunTarget(state, p, carrier);
      const dx = sup.x - p.x;
      const dy = sup.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 1.2) {
        desireX = dx / d;
        desireY = dy / d;
        sprint = sup.sprint;
      }
    } else {
      const map = p.team === 0 ? defTargets0 : defTargets1;
      const tgt = map.get(p.id);
      if (tgt) {
        const dx = tgt.x - p.x;
        const dy = tgt.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.65) {
          desireX = dx / d;
          desireY = dy / d;
          sprint = tgt.sprint;
        }
        if (tgt.tackleThreat && p.tackleCooldown <= 0 && Math.random() < 0.025) {
          performTackleLunge(state, p);
        }
      }
    }

    const inTrap = state.pressTrap.active && (p.id === state.pressTrap.presserId || p.id === state.pressTrap.partnerId);
    updateStaminaPressTax(p, sprint, inTrap, dt);
    updatePlayerKinematics(p, desireX, desireY, sprint, dt);
  }

  resolvePlayerCollisions(players);
  stepBallPhysics3D(state, dt);
  updateBallControl(state);
  checkGoalScored(state);
  checkBoundarySetPieces(state);
  recordPossessionTick(state);
  stepMatchClock(state, dt);
}
