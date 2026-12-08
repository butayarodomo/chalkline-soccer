/**
 * 7x5 spring-damper goal net mesh creating visible bulge waves when the ball hits the net.
 */
import { GOAL_DEPTH, GOAL_HEIGHT, HALF_GOAL_W, HALF_L } from '../config/pitchDimensions.js';

export function createGoalNetState(endSign) {
  const cols = 7;
  const rows = 5;
  const nodes = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const yFrac = c / (cols - 1);
      const zFrac = r / (rows - 1);
      nodes.push({
        baseX: endSign * (HALF_L + GOAL_DEPTH),
        baseY: -HALF_GOAL_W + yFrac * (HALF_GOAL_W * 2),
        baseZ: zFrac * GOAL_HEIGHT,
        dx: 0,
        dy: 0,
        dz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }
  }
  return { endSign, cols, rows, nodes };
}

export function injectNetImpact(net, wy, wz, bvx, bvy, bvz) {
  const impactMag = Math.max(4.5, Math.min(18.0, Math.hypot(bvx, bvy, bvz) * 0.55));
  for (const n of net.nodes) {
    const dist = Math.hypot(n.baseY - wy, n.baseZ - wz);
    const falloff = Math.exp(-(dist * dist) / 4.2);
    n.vx += net.endSign * impactMag * falloff;
    n.vy += bvy * 0.16 * falloff;
    n.vz += Math.max(0, bvz) * 0.20 * falloff;
  }
}

export function stepNetRipple(net, dt) {
  const kSpring = 52.0;
  const damping = 5.4;
  for (const n of net.nodes) {
    const ax = -kSpring * n.dx - damping * n.vx;
    const ay = -kSpring * n.dy - damping * n.vy;
    const az = -kSpring * n.dz - damping * n.vz;
    n.vx += ax * dt;
    n.vy += ay * dt;
    n.vz += az * dt;
    n.dx += n.vx * dt;
    n.dy += n.vy * dt;
    n.dz += n.vz * dt;
  }
}
