/**
 * Intelligent defensive player switching (Q / Tab / Space off-ball) prioritizing ball threat.
 */
import { HALF_L } from '../config/pitchDimensions.js';
import { getAttackDirection } from '../match/kickoffFlow.js';

export function switchControlledPlayer(state) {
  const { ball, players } = state;
  const homeGoalX = -getAttackDirection(state, 0) * HALF_L;
  const currentId = state.controlledId;

  const candidates = players.filter((p) => p.team === 0 && p.id !== currentId && p.role !== 'GK');
  if (candidates.length === 0) return currentId;

  candidates.sort((a, b) => {
    const dBallA = Math.hypot(a.x - ball.x, a.y - ball.y);
    const dBallB = Math.hypot(b.x - ball.x, b.y - ball.y);
    // Slight preference for goal-side defender
    const goalSideA = Math.abs(a.x - homeGoalX) < Math.abs(ball.x - homeGoalX) ? -2.0 : 0;
    const goalSideB = Math.abs(b.x - homeGoalX) < Math.abs(ball.x - homeGoalX) ? -2.0 : 0;
    return (dBallA + goalSideA) - (dBallB + goalSideB);
  });

  state.controlledId = candidates[0].id;
  return state.controlledId;
}
