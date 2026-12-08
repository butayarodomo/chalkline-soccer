/**
 * Rising 3D shot arc charge bands (LOW DRIVE -> RISING STRIKE -> UPPER 90) with Shaped Move composure.
 */
import { GOAL_HEIGHT, HALF_GOAL_W, HALF_L } from '../config/pitchDimensions.js';
import { getAttackDirection } from '../match/kickoffFlow.js';
import { setDiagnosticCallout } from '../match/matchState.js';
import { resetMoveChainOnShot } from './shapeMoveChain.js';

export function getShotBandInfo(charge, moveCount) {
  const maxSafe = moveCount >= 2 ? 0.94 : 0.85;
  if (charge < 0.28) return { label: 'LOW DRIVE', color: '#FAF4E6', tone: 'pass' };
  if (charge < 0.62) return { label: 'RISING STRIKE', color: '#E8A938', tone: 'gold' };
  if (charge <= maxSafe) return { label: 'UPPER 90', color: '#F35B35', tone: 'gold' };
  return { label: 'OVER THE BAR!', color: '#D63228', tone: 'amber' };
}

export function executeRisingShot(state, shooter, charge, aimX, aimY) {
  const { ball } = state;
  const atkDir = getAttackDirection(state, shooter.team);
  const goalX = atkDir * HALF_L;

  const activeChain = state.moveChain.team === shooter.team ? state.moveChain.count : 0;
  const composure = 1 + Math.min(0.24, activeChain * 0.07);

  // Target Y inside goal based on player aim Y bias or picking open corner away from GK
  const oppGk = state.players.find((p) => p.team !== shooter.team && p.role === 'GK');
  let aimBiasY = aimY;
  if (Math.abs(aimBiasY) < 0.12 && oppGk) {
    aimBiasY = oppGk.y >= 0 ? -0.78 : 0.78;
  }
  const maxSpread = HALF_GOAL_W * (shooter.tiredFlag ? 1.18 : 0.88 / Math.sqrt(composure));
  const targetY = Math.max(-HALF_GOAL_W * 1.15, Math.min(HALF_GOAL_W * 1.15, aimBiasY * maxSpread));

  const dx = goalX - ball.x;
  const dy = targetY - ball.y;
  const dist = Math.max(4, Math.hypot(dx, dy));

  const c = Math.max(0.15, Math.min(1.0, charge));
  const speed = (22.5 + c * 10.5) * shooter.shotStat * (0.98 + Math.min(0.06, activeChain * 0.02));
  const flightTime = dist / speed;

  // Target Z height based on charge band (rises cleanly toward upper corners)
  const overCook = c > (activeChain >= 2 ? 0.94 : 0.85) ? (c - 0.85) * 4.5 : 0;
  const targetZ = Math.min(GOAL_HEIGHT + 0.9, 0.35 + c * 1.95 + overCook);
  const gravity = 15.4;
  // Account for upward Magnus lift so shot hits intended targetZ cleanly
  const backspin = 1.6 + c * 2.2;
  const magnusLift = backspin * speed * 0.018;
  const vz = Math.max(2.0, (targetZ + 0.5 * (gravity - magnusLift) * flightTime * flightTime) / Math.max(0.22, flightTime));

  // Aim slightly toward post side of curve so gentle whip finishes inside the corner
  const curlDir = targetY >= 0 ? -1 : 1; // +1 curves toward +Y or -Y inside frame
  const spinZ = curlDir * (atkDir > 0 ? 1 : -1) * (1.2 + c * 1.1);
  const lateralAccel = (atkDir > 0 ? 1 : -1) * spinZ * speed * 0.022;
  const aimOffsetY = 0.5 * lateralAccel * flightTime * flightTime;
  const aimDx = goalX - ball.x;
  const aimDy = (targetY - aimOffsetY) - ball.y;
  const aimDist = Math.max(4, Math.hypot(aimDx, aimDy));
  const ux = aimDx / aimDist;
  const uy = aimDy / aimDist;

  ball.ownerId = null;
  ball.prevTouchId = ball.lastTouchId;
  ball.prevTouchTeam = ball.lastTouchTeam;
  ball.lastTouchId = shooter.id;
  ball.lastTouchTeam = shooter.team;
  ball.shotOriginX = ball.x;
  ball.shotOriginY = ball.y;
  ball.vx = ux * speed;
  ball.vy = uy * speed;
  ball.vz = vz;
  ball.spinY = backspin;
  ball.spinZ = spinZ;
  ball.shotType = 'shot';
  ball.trail = [{ x: ball.x, y: ball.y, z: ball.z, kind: 'shot', age: 0 }];

  // Kick bursts sparks
  for (let i = 0; i < 8; i++) {
    ball.sparks.push({
      x: ball.x,
      y: ball.y,
      z: 0.15,
      vx: ux * (3 + i * 0.7) + (Math.random() - 0.5) * 3,
      vy: uy * (3 + i * 0.7) + (Math.random() - 0.5) * 3,
      vz: 1.5 + Math.random() * 2.5,
      life: 0.28,
      color: '#F5B841',
    });
  }

  shooter.facing = Math.atan2(uy, ux);
  shooter.touchLockout = 0.35;
  shooter.kickTimer = 0.28;
  shooter.kickFoot = 1;
  shooter.shotCharge = 0;

  state.stats.shots[shooter.team] += 1;
  if (Math.abs(targetY) < HALF_GOAL_W && targetZ < GOAL_HEIGHT) {
    state.stats.shotsOnTarget[shooter.team] += 1;
  }
  state.stats.shotMap.push({
    team: shooter.team,
    x: ball.x,
    y: ball.y,
    endX: goalX,
    endY: targetY,
    goal: false,
    onTarget: Math.abs(targetY) < HALF_GOAL_W && targetZ < GOAL_HEIGHT,
  });

  const band = getShotBandInfo(c, activeChain);
  const kmh = Math.round(Math.hypot(ball.vx, ball.vy, ball.vz) * 3.6);
  const chainMsg = activeChain >= 2 ? ` · ${activeChain}-PASS POISE` : '';
  resetMoveChainOnShot(state);

  state.soundQueue.push('kickShot');
  setDiagnosticCallout(
    state,
    `${band.label} · ${kmh} KM/H`,
    band.tone,
    1.5,
    `#${shooter.num} ${shooter.name} unleashes a ${band.label.toLowerCase()} (${kmh} km/h${chainMsg})`
  );
}
