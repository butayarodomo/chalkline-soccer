/**
 * Ball possession capture, dribbling cadence, and interception checks at pitch level.
 */
import { setDiagnosticCallout } from '../match/matchState.js';
import { resolveMoveReceptionOnTouch } from './shapeMoveChain.js';
import { rewardPressTrapTurnover } from './pressTrapTrigger.js';

export function updateBallControl(state) {
  if (state.phase !== 'live') return;
  const { ball, players } = state;

  if (ball.ownerId) {
    const owner = players.find((p) => p.id === ball.ownerId);
    if (owner && owner.tiredFlag && owner.tackleTimer <= 0 && Math.random() < 0.004) {
      // Heavy touch from tired legs pushes ball slightly ahead
      ball.ownerId = null;
      owner.touchLockout = 0.24;
      ball.vx = Math.cos(owner.facing) * 9.5;
      ball.vy = Math.sin(owner.facing) * 9.5;
      ball.vz = 0.6;
      setDiagnosticCallout(state, 'HEAVY TOUCH · TIRED LEGS', 'amber', 1.2, `#${owner.num} ${owner.name} over-ran the touch due to low stamina`);
    }
    return;
  }

  // Ball too high above head cannot be trapped
  if (ball.z > 1.45) return;

  let best = null;
  let bestScore = Infinity;

  for (const p of players) {
    if (p.touchLockout > 0 || p.diveTimer > 0) continue;
    const fx = Math.cos(p.facing);
    const fy = Math.sin(p.facing);
    const ctrlX = p.x + fx * 0.42;
    const ctrlY = p.y + fy * 0.42;
    const dist = Math.hypot(ball.x - ctrlX, ball.y - ctrlY);
    const reach = p.role === 'GK' ? 1.32 : 1.08;
    const maxReach = p.tackleTimer > 0 ? reach + 0.36 : reach;
    if (dist <= maxReach && dist < bestScore) {
      bestScore = dist;
      best = p;
    }
  }

  if (!best) return;

  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
  // Fast rising shot requires GK or defender deflection if >20 m/s
  if (ball.shotType === 'shot' && speed > 19.5 && best.team !== ball.lastTouchTeam) {
    if (best.role === 'GK') {
      parryOrCatchShot(state, best, true);
      return;
    }
    if (ball.z < 1.0 && Math.random() < 0.7) {
      // Block deflection
      ball.vx = -ball.vx * 0.42 + (Math.random() - 0.5) * 4;
      ball.vy = -ball.vy * 0.42 + (Math.random() - 0.5) * 5;
      ball.vz = 2.4;
      ball.lastTouchTeam = best.team;
      ball.lastTouchId = best.id;
      best.touchLockout = 0.25;
      state.soundQueue.push('kickPass');
      setDiagnosticCallout(state, 'DEFENDER BLOCK!', 'ink', 1.2);
      return;
    }
  }

  claimBallPossession(state, best);
}

export function claimBallPossession(state, player) {
  const { ball } = state;
  const previousTeam = ball.lastTouchTeam;

  ball.prevTouchId = ball.lastTouchId;
  ball.prevTouchTeam = ball.lastTouchTeam;
  ball.ownerId = player.id;
  ball.lastTouchId = player.id;
  ball.lastTouchTeam = player.team;
  ball.vx = player.vx;
  ball.vy = player.vy;
  ball.vz = 0;
  ball.z = 0;
  ball.shotType = 'none';

  resolveMoveReceptionOnTouch(state, player);

  if (previousTeam !== -1 && previousTeam !== player.team) {
    rewardPressTrapTurnover(state, player);
  }

  if (player.team === 0 && player.role !== 'GK') {
    state.controlledId = player.id;
  }
}

export function parryOrCatchShot(state, gk, caught = false) {
  const { ball } = state;
  state.stats.saves[gk.team] += 1;
  if (caught) {
    claimBallPossession(state, gk);
    gk.touchLockout = 0.05;
    state.soundQueue.push('kickPass');
    setDiagnosticCallout(state, `KEEPER CLAIM · #${gk.num} ${gk.name}`, 'ink', 1.4, `Goalkeeper #${gk.num} ${gk.name} catches cleanly!`);
  } else {
    const outX = gk.team === 0 ? 1 : -1;
    ball.vx = outX * 11 + (Math.random() - 0.5) * 5;
    ball.vy = (Math.sign(ball.y) || 1) * (8 + Math.random() * 5);
    ball.vz = 3.2;
    ball.shotType = 'none';
    ball.lastTouchId = gk.id;
    ball.lastTouchTeam = gk.team;
    gk.touchLockout = 0.25;
    state.soundQueue.push('kickPass');
    setDiagnosticCallout(state, 'FINGERTIP SAVE!', 'gold', 1.6, `Acrobatic parry by #${gk.num} ${gk.name} keeps the match alive!`);
  }
}
