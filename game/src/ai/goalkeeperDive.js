/**
 * Goalkeeper positioning, incoming shot impact prediction, horizontal dives, and saves.
 */
import { GOAL_HEIGHT, HALF_GOAL_W, HALF_L } from '../config/pitchDimensions.js';
import { getAttackDirection } from '../match/kickoffFlow.js';
import { parryOrCatchShot } from '../play/ballControlDribble.js';
import { executePass, findBestPassTarget } from '../play/passWeightAndLead.js';

export function stepGoalkeeperAi(state, gk, dt) {
  const { ball } = state;
  const atkDir = getAttackDirection(state, gk.team);
  const goalLineX = -atkDir * HALF_L;
  const defendDir = -atkDir; // vector pointing into own goal

  // Distribution if GK currently holds the ball
  if (ball.ownerId === gk.id) {
    gk.aiDecisionTimer -= dt;
    if (gk.aiDecisionTimer <= 0) {
      gk.aiDecisionTimer = 0.4;
      const target = findBestPassTarget(state, gk, atkDir, 0);
      if (target) executePass(state, gk, target.x - gk.x, target.y - gk.y, false);
      else executePass(state, gk, atkDir, 0.2, true);
    }
    return { desireX: 0, desireY: 0, sprint: false };
  }

  // Incoming shot prediction
  const velTowardGoal = ball.vx * defendDir;
  const distFromGoal = Math.abs(ball.x - goalLineX);
  const isIncomingShot = !ball.ownerId && velTowardGoal > 10.5 && distFromGoal < 36;

  if (isIncomingShot) {
    const tToLine = Math.max(0.02, distFromGoal / velTowardGoal);
    const predY = ball.y + ball.vy * tToLine;
    const predZ = Math.max(0, ball.z + ball.vz * tToLine - 0.5 * 15.4 * tToLine * tToLine);

    if (Math.abs(predY) < HALF_GOAL_W + 2.2 && predZ < GOAL_HEIGHT + 1.1) {
      // Check immediate save reach against live ball position (realistic horizontal dive span)
      const ballDist = Math.hypot(ball.x - gk.x, ball.y - gk.y);
      const reachXY = gk.diveTimer > 0 ? 1.32 : 1.12;
      const bodyMidZ = gk.z + (gk.diveTimer > 0 ? 0.42 : 0.90);
      const halfSpanZ = gk.diveTimer > 0 ? 0.68 : 1.05;
      if (ballDist < reachXY && Math.abs(ball.z - bodyMidZ) < halfSpanZ && gk.touchLockout <= 0) {
        const catchable = Math.hypot(ball.vx, ball.vy, ball.vz) < 22 && predZ < 1.3;
        parryOrCatchShot(state, gk, catchable);
        return { desireX: 0, desireY: 0, sprint: false };
      }

      // Trigger diving lunge when shot will cross within 0.40s
      const dyDive = predY - gk.y;
      if (tToLine < 0.40 && Math.abs(dyDive) > 1.15 && gk.diveTimer <= 0 && gk.touchLockout <= 0) {
        gk.diveTimer = 0.54;
        gk.diveDirY = Math.sign(dyDive);
        gk.divePeakZ = Math.min(0.75, Math.max(0.22, predZ * 0.42));
        gk.vx = 0;
        gk.vy = gk.diveDirY * Math.min(6.2, Math.abs(dyDive) / Math.max(0.24, tToLine));
        gk.facing = Math.atan2(gk.diveDirY, atkDir * 0.25);
        return { desireX: 0, desireY: 0, sprint: false };
      }
    }
  }

  // Standard arc positioning along goal mouth
  const idealX = goalLineX + atkDir * Math.min(4.2, 2.2 + distFromGoal * 0.035);
  const idealY = Math.max(-HALF_GOAL_W * 0.72, Math.min(HALF_GOAL_W * 0.72, ball.y * 0.28));
  const dx = idealX - gk.x;
  const dy = idealY - gk.y;
  const d = Math.hypot(dx, dy);

  // Face the ball cleanly
  if (d < 0.5) {
    const faceAngle = Math.atan2(ball.y - gk.y, ball.x - gk.x);
    gk.facing = faceAngle;
    return { desireX: 0, desireY: 0, sprint: false };
  }

  return {
    desireX: dx / d,
    desireY: dy / d,
    sprint: d > 2.4,
  };
}
