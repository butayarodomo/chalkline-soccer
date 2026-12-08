/**
 * CPU ball-carrier AI: scans for rising shots, triangle passes, or carries into open space.
 */
import { HALF_GOAL_W, HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { getAttackDirection } from '../match/kickoffFlow.js';
import { executePass, findBestPassTarget } from '../play/passWeightAndLead.js';
import { executeRisingShot } from '../play/risingShotArc.js';

export function stepAiCarrierDecision(state, p, dt) {
  p.aiDecisionTimer -= dt;
  const dir = getAttackDirection(state, p.team);
  const goalX = dir * HALF_L;
  const distToGoal = Math.hypot(goalX - p.x, p.y);

  // Measure nearest opponent pressure
  let nearestOppDist = Infinity;
  let nearestOppX = p.x;
  let nearestOppY = p.y;
  for (const opp of state.players) {
    if (opp.team === p.team) continue;
    const d = Math.hypot(opp.x - p.x, opp.y - p.y);
    if (d < nearestOppDist) {
      nearestOppDist = d;
      nearestOppX = opp.x;
      nearestOppY = opp.y;
    }
  }

  // Trigger tactical decision when timer ticks or immediate pressure hits
  if (p.aiDecisionTimer <= 0 || (nearestOppDist < 4.2 && p.aiDecisionTimer < 0.22)) {
    p.aiDecisionTimer = state.difficulty === 'cup' ? 0.24 : state.difficulty === 'league' ? 0.34 : 0.48;

    // 1. Shoot if inside range with reasonable angle
    const angleOpen = Math.abs(p.y) < 18 || distToGoal < 20;
    if (distToGoal < 25 && angleOpen && (distToGoal < 16 || Math.random() < 0.45)) {
      const oppGk = state.players.find((o) => o.team !== p.team && o.role === 'GK');
      const aimY = oppGk && oppGk.y > 0.3 ? -0.76 : oppGk && oppGk.y < -0.3 ? 0.76 : (Math.random() > 0.5 ? 0.7 : -0.7);
      const charge = distToGoal > 18 ? 0.68 : 0.48 + Math.random() * 0.25;
      executeRisingShot(state, p, charge, dir, aimY);
      return { desireX: 0, desireY: 0, sprint: false };
    }

    // 2. Pass when pressed or an advanced teammate is open in a passing triangle
    const mate = findBestPassTarget(state, p, dir, (0 - p.y) * 0.03);
    if (mate) {
      const forwardGain = (mate.x - p.x) * dir;
      const shouldPass = nearestOppDist < 6.0 || (forwardGain > 7 && Math.random() < 0.58) || p.role === 'GK';
      if (shouldPass) {
        const through = forwardGain > 11 && Math.abs(mate.y) > 8 && Math.random() < 0.45;
        executePass(state, p, mate.x - p.x, mate.y - p.y, through);
        return { desireX: 0, desireY: 0, sprint: false };
      }
    }
  }

  // Otherwise dribble into open lane toward opponent box, steering away from nearest defender
  let dx = goalX - p.x;
  let dy = (Math.abs(p.y) > HALF_W - 6 ? -Math.sign(p.y) * 14 : 0) - p.y * 0.35;
  if (nearestOppDist < 7.5) {
    dx += (p.x - nearestOppX) * 1.4;
    dy += (p.y - nearestOppY) * 1.8;
  }
  const len = Math.max(0.01, Math.hypot(dx, dy));
  return {
    desireX: dx / len,
    desireY: dy / len,
    sprint: nearestOppDist > 6.5 && distToGoal > 18 && p.stamina > 0.45,
  };
}
