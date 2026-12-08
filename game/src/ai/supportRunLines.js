/**
 * Off-ball attacking support runs creating passing triangles, overlaps, and half-space outlets.
 */
import { HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { getAttackDirection } from '../match/kickoffFlow.js';

export function computeSupportRunTarget(state, p, carrier) {
  const dir = getAttackDirection(state, p.team);
  let tx = p.anchorX;
  let ty = p.anchorY;

  if (!carrier) return { x: tx, y: ty, sprint: false };

  // Check if player is on the attacking side of ball vs support behind ball
  const relX = (p.x - carrier.x) * dir;
  const distToCarrier = Math.hypot(p.x - carrier.x, p.y - carrier.y);

  if (p.role === 'FWD') {
    // Stretch backline cleanly into half-spaces ahead of the ball
    tx = Math.max(-HALF_L + 8, Math.min(HALF_L - 6.5, carrier.x + dir * (16 + p.slotIndex * 2)));
    const side = p.slotIndex % 2 === 0 ? -1 : 1;
    ty = Math.max(-HALF_W + 5, Math.min(HALF_W - 5, side * 12 + (carrier.y * -0.25)));
    return { x: tx, y: ty, sprint: Math.hypot(tx - p.x, ty - p.y) > 8 && p.stamina > 0.42 };
  }

  if (p.role === 'MID') {
    // Form a 13-17m diagonal triangle outlet away from carrier Y
    const angleSide = carrier.y >= 0 ? -1 : 1;
    const offY = p.slotIndex === 3 ? angleSide * 14 : -angleSide * 13;
    tx = Math.max(-HALF_L + 10, Math.min(HALF_L - 10, carrier.x + dir * (relX > 0 ? 11 : 6)));
    ty = Math.max(-HALF_W + 4.5, Math.min(HALF_W - 4.5, carrier.y + offY));
    return { x: tx, y: ty, sprint: distToCarrier > 26 && p.stamina > 0.48 };
  }

  // DEF holds clean rest-defense support behind ball
  tx = Math.max(-HALF_L + 7, Math.min(HALF_L - 18, carrier.x - dir * 16));
  return { x: tx, y: ty, sprint: false };
}
