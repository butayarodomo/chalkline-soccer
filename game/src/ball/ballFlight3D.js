/**
 * 3D projectile and rolling turf physics with air drag, ground bounce, and trail history.
 */
import { BALL_RADIUS, HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { WEATHER_PLATES } from '../config/weatherPlates.js';
import { applyMagnusAndGoalCollisions } from './magnusSpinAndBounce.js';

const GRAVITY = -15.4;

export function stepBallPhysics3D(state, dt) {
  const { ball } = state;
  const plate = WEATHER_PLATES[state.weatherId] ?? WEATHER_PLATES.afternoon;

  // Decay visual impact sparks
  for (let i = ball.sparks.length - 1; i >= 0; i--) {
    const sp = ball.sparks[i];
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.z += sp.vz * dt;
    sp.vz -= 9.8 * dt;
    sp.life -= dt;
    if (sp.life <= 0 || sp.z < 0) ball.sparks.splice(i, 1);
  }

  // Carried by player
  if (ball.ownerId) {
    const owner = state.players.find((p) => p.id === ball.ownerId);
    if (owner) {
      const carryDist = 0.84;
      const sideBob = Math.sin(owner.gaitPhase * 2) * 0.10;
      const fx = Math.cos(owner.facing);
      const fy = Math.sin(owner.facing);
      ball.x = owner.x + fx * carryDist - fy * sideBob;
      ball.y = owner.y + fy * carryDist + fx * sideBob;
      ball.z = 0;
      ball.vx = owner.vx;
      ball.vy = owner.vy;
      ball.vz = 0;
      ball.rollAngle += Math.hypot(owner.vx, owner.vy) * dt * 2.2;
      if (ball.trail.length > 0) ball.trail.shift();
      return;
    }
    ball.ownerId = null;
  }

  // Apply Magnus force & goal post / net collisions
  applyMagnusAndGoalCollisions(state, dt);

  // Free flight vs ground rolling
  if (ball.z > 0.005 || ball.vz > 0.05) {
    ball.vz += GRAVITY * dt;
    const airDrag = Math.pow(0.87, dt);
    ball.vx *= airDrag;
    ball.vy *= airDrag;
  } else {
    ball.z = 0;
    ball.vz = 0;
    const rollStep = Math.pow(plate.ballRollFriction, dt * 60);
    ball.vx *= rollStep;
    ball.vy *= rollStep;
    if (Math.hypot(ball.vx, ball.vy) < 0.08) {
      ball.vx = 0;
      ball.vy = 0;
      if (state.moveChain.inFlight) state.moveChain.inFlight = false;
    }
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  // Ground bounce
  if (ball.z < 0) {
    ball.z = 0;
    if (ball.vz < -1.4) {
      ball.vz = -ball.vz * 0.56;
      ball.vx *= 0.88;
      ball.vy *= 0.88;
      state.soundQueue.push('ballBounce');
    } else {
      ball.vz = 0;
    }
  }

  ball.spinY *= Math.pow(0.65, dt);
  ball.spinZ *= Math.pow(0.60, dt);
  ball.rollAngle += (Math.hypot(ball.vx, ball.vy) / BALL_RADIUS) * dt * 0.35;

  // Record velocity-coded trail sample at ~60 Hz cadence
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
  if (speed > 4.5) {
    const last = ball.trail[ball.trail.length - 1];
    if (!last || Math.hypot(ball.x - last.x, ball.y - last.y, ball.z - last.z) > 0.55) {
      ball.trail.push({
        x: ball.x,
        y: ball.y,
        z: ball.z,
        kind: ball.shotType === 'shot' ? 'shot' : 'pass',
        age: 0,
      });
      if (ball.trail.length > 34) ball.trail.shift();
    }
  }
  for (let i = ball.trail.length - 1; i >= 0; i--) {
    ball.trail[i].age += dt;
    if (ball.trail[i].age > 0.78) ball.trail.splice(i, 1);
  }

  // Keep ball finite during goal celebration or after whistle
  if (state.phase === 'goalCelebration' || state.phase === 'fulltime' || state.phase === 'halftime') {
    ball.x = Math.max(-HALF_L - 3.2, Math.min(HALF_L + 3.2, ball.x));
    ball.y = Math.max(-HALF_W - 1.5, Math.min(HALF_W + 1.5, ball.y));
  }
}
