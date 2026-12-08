/**
 * Magnus spin curl/lift, exact 3D goalpost/crossbar cylinder bounce, and net containment.
 */
import { BALL_RADIUS, GOAL_DEPTH, GOAL_HEIGHT, HALF_GOAL_W, HALF_L, POST_RADIUS } from '../config/pitchDimensions.js';
import { setDiagnosticCallout } from '../match/matchState.js';
import { injectNetImpact } from './netRipplePhysics.js';

function spawnPostSparks(ball, x, y, z) {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ball.sparks.push({
      x,
      y,
      z,
      vx: Math.cos(a) * 5.2,
      vy: Math.sin(a) * 5.2,
      vz: 2.8 + (i % 3) * 1.4,
      life: 0.42,
      color: '#F7C948',
    });
  }
}

export function applyMagnusAndGoalCollisions(state, dt) {
  const { ball } = state;

  // Magnus lateral curve (spinZ) & vertical lift/dip (spinY)
  if (ball.z > 0.04) {
    const speedXY = Math.hypot(ball.vx, ball.vy);
    if (speedXY > 2.5) {
      const nx = -ball.vy / speedXY;
      const ny = ball.vx / speedXY;
      ball.vx += nx * ball.spinZ * speedXY * 0.022 * dt;
      ball.vy += ny * ball.spinZ * speedXY * 0.022 * dt;
      ball.vz += ball.spinY * speedXY * 0.018 * dt;
    }
  }

  // Test collision against both West (-HALF_L) and East (+HALF_L) goal frames
  for (const endSign of [-1, 1]) {
    const gx = endSign * HALF_L;

    // Upright goalposts (circle test in XY while z <= GOAL_HEIGHT + POST_RADIUS)
    for (const ySign of [-1, 1]) {
      const py = ySign * HALF_GOAL_W;
      if (ball.z <= GOAL_HEIGHT + POST_RADIUS + BALL_RADIUS) {
        const dx = ball.x - gx;
        const dy = ball.y - py;
        const dist = Math.hypot(dx, dy);
        const minD = BALL_RADIUS + POST_RADIUS;
        if (dist < minD && dist > 0.0001) {
          const nx = dx / dist;
          const ny = dy / dist;
          ball.x = gx + nx * minD;
          ball.y = py + ny * minD;
          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) {
            ball.vx -= 1.78 * vn * nx;
            ball.vy -= 1.78 * vn * ny;
            state.camera.shake = Math.max(state.camera.shake, 0.35);
            state.soundQueue.push('postClang');
            spawnPostSparks(ball, gx, py, ball.z);
            setDiagnosticCallout(state, 'OFF THE POST!', 'amber', 1.4, 'Woodwork rattle — millimeters away from the top corner!');
          }
        }
      }
    }

    // Horizontal crossbar (circle test in XZ while |y| <= HALF_GOAL_W + POST_RADIUS)
    if (Math.abs(ball.y) <= HALF_GOAL_W + POST_RADIUS) {
      const dx = ball.x - gx;
      const dz = ball.z - GOAL_HEIGHT;
      const dist = Math.hypot(dx, dz);
      const minD = BALL_RADIUS + POST_RADIUS;
      if (dist < minD && dist > 0.0001) {
        const nx = dx / dist;
        const nz = dz / dist;
        ball.x = gx + nx * minD;
        ball.z = GOAL_HEIGHT + nz * minD;
        const vn = ball.vx * nx + ball.vz * nz;
        if (vn < 0) {
          ball.vx -= 1.75 * vn * nx;
          ball.vz -= 1.75 * vn * nz;
          state.camera.shake = Math.max(state.camera.shake, 0.38);
          state.soundQueue.push('postClang');
          spawnPostSparks(ball, gx, ball.y, GOAL_HEIGHT);
          setDiagnosticCallout(state, 'CROSSBAR CLANG!', 'amber', 1.4, 'Dipping strike clips the underside of the crossbar!');
        }
      }
    }

    // Back / side / roof net containment when ball is already inside goal pocket
    const inDepth = endSign < 0 ? ball.x < -HALF_L && ball.x >= -HALF_L - GOAL_DEPTH - 0.5 : ball.x > HALF_L && ball.x <= HALF_L + GOAL_DEPTH + 0.5;
    if (inDepth && Math.abs(ball.y) < HALF_GOAL_W && ball.z < GOAL_HEIGHT) {
      const net = endSign < 0 ? state.nets.west : state.nets.east;
      const maxBack = HALF_L + GOAL_DEPTH - BALL_RADIUS;
      if (Math.abs(ball.x) > maxBack) {
        ball.x = endSign * maxBack;
        injectNetImpact(net, ball.y, ball.z, ball.vx, ball.vy, ball.vz);
        ball.vx *= -0.18;
        ball.vy *= 0.45;
        ball.vz *= 0.45;
      }
      if (Math.abs(ball.y) > HALF_GOAL_W - BALL_RADIUS) {
        ball.y = Math.sign(ball.y) * (HALF_GOAL_W - BALL_RADIUS);
        ball.vy *= -0.25;
      }
      if (ball.z > GOAL_HEIGHT - BALL_RADIUS) {
        ball.z = GOAL_HEIGHT - BALL_RADIUS;
        ball.vz *= -0.25;
      }
    }
  }
}
