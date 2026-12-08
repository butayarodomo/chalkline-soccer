/**
 * Throw-ins, corners, and goal kicks when the ball crosses pitch boundaries without stalling.
 */
import { HALF_GOAL_W, HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { getAttackDirection } from './kickoffFlow.js';
import { setDiagnosticCallout } from './matchState.js';

export function checkBoundarySetPieces(state) {
  if (state.phase !== 'live') return false;
  const { ball } = state;

  // Crossed touchline (top or bottom sideline) -> Throw-in
  if (Math.abs(ball.y) > HALF_W + 0.35) {
    const restartTeam = ball.lastTouchTeam === 0 ? 1 : 0;
    const clampedX = Math.max(-HALF_L + 3, Math.min(HALF_L - 3, ball.x));
    const clampedY = Math.sign(ball.y) * (HALF_W - 0.55);
    triggerSetPiece(state, 'THROW-IN', restartTeam, clampedX, clampedY);
    return true;
  }

  // Crossed endline outside goal frame -> Goal Kick or Corner Kick
  if (Math.abs(ball.x) > HALF_L + 0.35 && Math.abs(ball.y) >= HALF_GOAL_W) {
    const endSign = Math.sign(ball.x);
    const defendingTeam = getAttackDirection(state, 0) === endSign ? 1 : 0;
    if (ball.lastTouchTeam === defendingTeam) {
      const cornerTeam = 1 - defendingTeam;
      const cx = endSign * (HALF_L - 1.0);
      const cy = (ball.y >= 0 ? 1 : -1) * (HALF_W - 1.2);
      triggerSetPiece(state, 'CORNER KICK', cornerTeam, cx, cy);
    } else {
      const gx = endSign * (HALF_L - 5.2);
      const gy = Math.sign(ball.y) * 5.0;
      triggerSetPiece(state, 'GOAL KICK', defendingTeam, gx, gy);
    }
    return true;
  }

  return false;
}

function triggerSetPiece(state, kind, team, x, y) {
  const { ball } = state;
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.spinY = 0;
  ball.spinZ = 0;
  ball.ownerId = null;
  ball.shotType = 'none';
  ball.trail = [];

  state.moveChain.count = 0;
  state.moveChain.segments = [];
  state.moveChain.inFlight = false;
  state.pressTrap.active = false;

  // Position nearest outfield player of restartTeam onto ball
  const candidates = state.players.filter((p) => p.team === team && (kind === 'GOAL KICK' ? p.role === 'GK' : p.role !== 'GK'));
  candidates.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  const taker = candidates[0];
  const dir = getAttackDirection(state, team);
  if (taker) {
    taker.x = x - dir * 0.65;
    taker.y = y * 0.96;
    taker.vx = 0;
    taker.vy = 0;
    taker.facing = Math.atan2(-y * 0.3, dir);
    ball.ownerId = taker.id;
    if (team === 0) state.controlledId = taker.id;
  }

  // Push opponents 7m back
  for (const p of state.players) {
    if (p.team !== team) {
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist < 7.5 && dist > 0.01) {
        p.x = x + ((p.x - x) / dist) * 7.8;
        p.y = y + ((p.y - y) / dist) * 7.8;
      }
      p.x = Math.max(-HALF_L + 1.5, Math.min(HALF_L - 1.5, p.x));
      p.y = Math.max(-HALF_W + 1.5, Math.min(HALF_W - 1.5, p.y));
    }
  }

  state.phase = 'setPiece';
  state.phaseTimer = 0.72;
  state.setPiece = { kind, team, takerId: taker?.id ?? null };
  state.soundQueue.push('whistleShort');
  setDiagnosticCallout(state, `${kind} · ${state.clubs[team].code}`, 'ink', 1.3, `${kind} awarded to ${state.clubs[team].name}`);
}
