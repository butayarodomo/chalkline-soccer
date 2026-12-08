/**
 * Clean standing lunge tackle (F / Right-Click off-ball) with turf spray and knock-loose check.
 */
import { setDiagnosticCallout } from '../match/matchState.js';
import { claimBallPossession } from './ballControlDribble.js';

export function performTackleLunge(state, tackler) {
  if (tackler.tackleTimer > 0 || tackler.tackleCooldown > 0 || tackler.diveTimer > 0) return false;

  const { ball, players } = state;
  const dx = ball.x - tackler.x;
  const dy = ball.y - tackler.y;
  const dist = Math.hypot(dx, dy);
  const fx = dist < 4.5 && dist > 0.05 ? dx / dist : Math.cos(tackler.facing);
  const fy = dist < 4.5 && dist > 0.05 ? dy / dist : Math.sin(tackler.facing);

  tackler.facing = Math.atan2(fy, fx);
  tackler.tackleDirX = fx;
  tackler.tackleDirY = fy;
  tackler.vx = fx * 12.6;
  tackler.vy = fy * 12.6;
  tackler.tackleTimer = 0.25;
  tackler.tackleCooldown = 0.62;
  tackler.stamina = Math.max(0.05, tackler.stamina - 0.06);

  // Turf spray particles
  for (let i = 0; i < 6; i++) {
    ball.sparks.push({
      x: tackler.x + fx * 0.4,
      y: tackler.y + fy * 0.4,
      z: 0.1,
      vx: -fx * (1.8 + Math.random() * 2.4) + (Math.random() - 0.5) * 2.2,
      vy: -fy * (1.8 + Math.random() * 2.4) + (Math.random() - 0.5) * 2.2,
      vz: 1.4 + Math.random() * 1.8,
      life: 0.30,
      color: '#4F9E5A',
    });
  }

  // Immediate tackle win if within reach
  if (dist < 2.25 && ball.z < 1.1) {
    const carrier = ball.ownerId ? players.find((p) => p.id === ball.ownerId) : null;
    if (carrier && carrier.team !== tackler.team) {
      carrier.touchLockout = 0.42;
      carrier.kickTimer = 0.22;
      state.stats.tacklesWon[tackler.team] += 1;
      claimBallPossession(state, tackler);
      state.soundQueue.push('tackleThud');
      setDiagnosticCallout(state, 'CLEAN TACKLE!', 'gold', 1.2, `#${tackler.num} ${tackler.name} times the challenge to perfection`);
      return true;
    }
  }

  state.soundQueue.push('tackleThud');
  return true;
}
