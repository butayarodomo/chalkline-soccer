/**
 * Smooth acceleration/deceleration, stamina-scaled stride physics, gait phase, and bounds clamping.
 */
import { HALF_L, HALF_W, PITCH_MARGIN, PLAYER_RADIUS } from '../config/pitchDimensions.js';

export function updatePlayerKinematics(p, desireX, desireY, sprint, dt) {
  if (p.touchLockout > 0) p.touchLockout = Math.max(0, p.touchLockout - dt);
  if (p.kickTimer > 0) p.kickTimer = Math.max(0, p.kickTimer - dt);
  if (p.tackleTimer > 0) p.tackleTimer = Math.max(0, p.tackleTimer - dt);
  if (p.tackleCooldown > 0) p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
  if (p.celebrateTimer > 0) p.celebrateTimer = Math.max(0, p.celebrateTimer - dt);

  if (p.diveTimer > 0) {
    p.diveTimer = Math.max(0, p.diveTimer - dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const progress = 1 - p.diveTimer / 0.56;
    p.z = Math.max(0, Math.sin(Math.min(1, progress) * Math.PI) * p.divePeakZ);
    p.vx *= Math.pow(0.28, dt);
    p.vy *= Math.pow(0.28, dt);
    clampPlayerToArena(p);
    return;
  }
  p.z = 0;

  if (p.tackleTimer > 0) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.14, dt);
    p.vy *= Math.pow(0.14, dt);
    p.stride = Math.min(1, Math.hypot(p.vx, p.vy) / 8);
    clampPlayerToArena(p);
    return;
  }

  const baseJog = 7.4 * p.speedStat;
  const maxSprint = (p.tiredFlag ? 8.3 : 10.6) * p.speedStat;
  const targetSpeed = sprint ? maxSprint : baseJog;

  const mag = Math.hypot(desireX, desireY);
  const nx = mag > 0.05 ? desireX / mag : 0;
  const ny = mag > 0.05 ? desireY / mag : 0;
  const wantVx = nx * targetSpeed * Math.min(1, mag);
  const wantVy = ny * targetSpeed * Math.min(1, mag);

  const accelRate = mag > 0.05 ? 24.0 : 18.0;
  const alpha = 1 - Math.exp(-accelRate * dt);
  p.vx += (wantVx - p.vx) * alpha;
  p.vy += (wantVy - p.vy) * alpha;

  const speed = Math.hypot(p.vx, p.vy);
  p.stride = Math.min(1.2, speed / 7.8);
  if (speed > 0.35) {
    p.gaitPhase = (p.gaitPhase + (3.2 + speed * 0.95) * dt) % (Math.PI * 2);
    const targetAngle = Math.atan2(p.vy, p.vx);
    const diff = Math.atan2(Math.sin(targetAngle - p.facing), Math.cos(targetAngle - p.facing));
    p.facing += diff * Math.min(1, 14 * dt);
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampPlayerToArena(p);
}

export function resolvePlayerCollisions(players) {
  const minDist = PLAYER_RADIUS * 1.85;
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < minDist && d > 0.0001) {
        const push = (minDist - d) * 0.5;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
      }
    }
  }
}

export function clampPlayerToArena(p) {
  const maxX = HALF_L + PITCH_MARGIN;
  const maxY = HALF_W + PITCH_MARGIN;
  p.x = Math.max(-maxX, Math.min(maxX, p.x));
  p.y = Math.max(-maxY, Math.min(maxY, p.y));
}
