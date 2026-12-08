/**
 * Ranked pass receiver selection, predictive lead point calculation, and curved through-balls.
 */
import { HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { getAttackDirection } from '../match/kickoffFlow.js';
import { setDiagnosticCallout } from '../match/matchState.js';
import { startMovePassSegment } from './shapeMoveChain.js';

export function findBestPassTarget(state, passer, aimX, aimY) {
  const len = Math.hypot(aimX, aimY);
  const ax = len > 0.1 ? aimX / len : Math.cos(passer.facing);
  const ay = len > 0.1 ? aimY / len : Math.sin(passer.facing);
  const atkDir = getAttackDirection(state, passer.team);

  let best = null;
  let bestScore = -Infinity;

  for (const mate of state.players) {
    if (mate.team !== passer.team || mate.id === passer.id) continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2.0 || dist > 56) continue;

    const dot = (dx / dist) * ax + (dy / dist) * ay;
    const alignmentScore = dot * 42;
    const distSweetSpot = -Math.abs(dist - 19) * 0.45;
    const forwardBonus = (dx * atkDir) * 0.35;

    // Penalize congested passing lane
    let lanePenalty = 0;
    for (const opp of state.players) {
      if (opp.team === passer.team) continue;
      const t = Math.max(0, Math.min(1, ((opp.x - passer.x) * dx + (opp.y - passer.y) * dy) / (dist * dist)));
      const cx = passer.x + dx * t;
      const cy = passer.y + dy * t;
      const laneDist = Math.hypot(opp.x - cx, opp.y - cy);
      if (laneDist < 3.2) lanePenalty += (3.2 - laneDist) * 7.5;
    }

    const total = alignmentScore + distSweetSpot + forwardBonus - lanePenalty;
    if (total > bestScore) {
      bestScore = total;
      best = mate;
    }
  }
  return best;
}

export function executePass(state, passer, aimX, aimY, throughBall = false) {
  const { ball } = state;
  const target = findBestPassTarget(state, passer, aimX, aimY);
  const atkDir = getAttackDirection(state, passer.team);

  let tx = passer.x + Math.cos(passer.facing) * 16;
  let ty = passer.y + Math.sin(passer.facing) * 16;
  let dist = 16;

  if (target) {
    const rawDist = Math.hypot(target.x - passer.x, target.y - passer.y);
    const travelGuess = rawDist / (throughBall ? 23.0 : 21.5);
    const leadMult = throughBall ? 1.15 : 0.72;
    tx = target.x + target.vx * travelGuess * leadMult + (throughBall ? atkDir * 4.5 : 0);
    ty = target.y + target.vy * travelGuess * leadMult;
    tx = Math.max(-HALF_L + 2.5, Math.min(HALF_L - 2.5, tx));
    ty = Math.max(-HALF_W + 2.0, Math.min(HALF_W - 2.0, ty));
    dist = Math.hypot(tx - passer.x, ty - passer.y);
  }

  const ux = dist > 0.01 ? (tx - passer.x) / dist : atkDir;
  const uy = dist > 0.01 ? (ty - passer.y) / dist : 0;

  const chainBoost = state.moveChain.team === passer.team ? Math.min(2.2, state.moveChain.count * 0.55) : 0;
  const speed = Math.max(15.5, Math.min(29.0, 12.2 + dist * 0.42 + chainBoost)) * passer.passStat;

  ball.ownerId = null;
  ball.prevTouchId = ball.lastTouchId;
  ball.prevTouchTeam = ball.lastTouchTeam;
  ball.lastTouchId = passer.id;
  ball.lastTouchTeam = passer.team;
  ball.vx = ux * speed;
  ball.vy = uy * speed;
  ball.vz = throughBall ? Math.min(4.4, 2.0 + dist * 0.06) : Math.min(1.4, dist * 0.025);
  ball.spinY = throughBall ? 1.8 : 0.2;
  ball.spinZ = throughBall ? (uy >= 0 ? -3.4 : 3.4) : 0;
  ball.shotType = 'pass';
  ball.trail = [{ x: ball.x, y: ball.y, z: ball.z, kind: 'pass', age: 0 }];

  passer.facing = Math.atan2(uy, ux);
  passer.touchLockout = 0.30;
  passer.kickTimer = 0.24;
  passer.kickFoot = -passer.kickFoot;
  passer.passCount += 1;

  state.stats.passesAttempted[passer.team] += 1;
  startMovePassSegment(state, passer, tx, ty);

  if (passer.team === 0 && target && target.role !== 'GK') {
    state.controlledId = target.id;
  }

  state.soundQueue.push('kickPass');
  if (throughBall) {
    setDiagnosticCallout(state, 'CURVED THROUGH-BALL', 'gold', 1.1, `#${passer.num} ${passer.name} bends a pass into space`);
  }
  return target;
}
