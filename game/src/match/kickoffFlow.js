/**
 * Handles match kickoff reset, team side-swapping at halftime, and full rematch state reset.
 */
import { FORMATIONS } from '../config/formations.js';
import { HALF_L } from '../config/pitchDimensions.js';
import { createPlayersForMatch, setDiagnosticCallout } from './matchState.js';
import { createGoalNetState } from '../ball/netRipplePhysics.js';
import { createEmptyMatchStats } from './matchStats.js';

export function getAttackDirection(state, team) {
  return state.half === 1 ? (team === 0 ? 1 : -1) : (team === 0 ? -1 : 1);
}

export function arrangeKickoffPositions(state, kickoffTeam) {
  state.kickoffTeam = kickoffTeam;
  const { ball } = state;
  ball.x = 0;
  ball.y = 0;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.spinY = 0;
  ball.spinZ = 0;
  ball.ownerId = null;
  ball.trail = [];
  ball.shotType = 'none';
  ball.inNetSide = 0;

  state.moveChain.count = 0;
  state.moveChain.team = -1;
  state.moveChain.segments = [];
  state.moveChain.inFlight = false;
  state.pressTrap.active = false;
  state.pressTrap.tightness = 0;

  for (let team = 0; team < 2; team++) {
    const form = FORMATIONS[state.formations[team]] ?? FORMATIONS['2-2-2'];
    const dir = getAttackDirection(state, team);
    const teamPlayers = state.players.filter((p) => p.team === team);
    teamPlayers.forEach((p, idx) => {
      const a = form.anchors[idx];
      let x = a.xFrac * (HALF_L * 0.78) * dir;
      if (dir > 0) x = Math.min(-2.8, x);
      else x = Math.max(2.8, x);
      if (a.role === 'GK') x = -dir * (HALF_L - 3.6);
      let y = a.yFrac * 24;
      if (idx === 5 && team === kickoffTeam) {
        x = -dir * 1.1;
        y = 0.0;
      } else if (idx === 6 && team === kickoffTeam) {
        x = -dir * 4.5;
        y = 5.0;
      } else if (Math.hypot(x, y) < 9.5 && team !== kickoffTeam) {
        x = -dir * 11.0;
      }
      p.x = x;
      p.y = y;
      p.z = 0;
      p.vx = 0;
      p.vy = 0;
      p.facing = dir > 0 ? 0 : Math.PI;
      p.kickTimer = 0;
      p.tackleTimer = 0;
      p.diveTimer = 0;
      p.touchLockout = 0;
      p.shotCharge = 0;
      p.celebrateTimer = 0;
    });
  }
  state.controlledId = '0-5';
}

export function startMatchKickoff(state) {
  state.half = 1;
  state.matchSeconds = 0;
  state.stoppageSeconds = 0;
  state.score = [0, 0];
  state.lastGoal = null;
  state.stats = createEmptyMatchStats();
  state.nets.west = createGoalNetState(-1);
  state.nets.east = createGoalNetState(1);
  state.crowd.eruption = 0;
  state.crowd.confetti = [];
  state.players = createPlayersForMatch(state.clubs, state.formations, state.rng);
  arrangeKickoffPositions(state, 0);
  state.phase = 'kickoff';
  state.phaseTimer = 0.9;
  state.soundQueue.push('whistleShort');
  setDiagnosticCallout(state, 'KICK OFF!', 'gold', 1.6, `${state.clubs[0].name} vs ${state.clubs[1].name} — Kick off at Bramblegate Ground`);
}

export function beginSecondHalf(state) {
  state.half = 2;
  state.stoppageSeconds = 0;
  for (const p of state.players) {
    p.stamina = Math.min(1, p.stamina + 0.35);
    p.tiredFlag = false;
  }
  arrangeKickoffPositions(state, 1);
  state.phase = 'kickoff';
  state.phaseTimer = 0.9;
  state.soundQueue.push('whistleShort');
  setDiagnosticCallout(state, '2ND HALF KICK OFF', 'gold', 1.6, 'Sides switched — build wide triangles and break the press');
}
