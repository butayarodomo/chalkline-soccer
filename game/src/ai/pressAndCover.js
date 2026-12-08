/**
 * Assigns primary presser, lane-cutting cover, and trap partner so teams defend cleanly.
 */
import { HALF_L } from '../config/pitchDimensions.js';
import { getAttackDirection } from '../match/kickoffFlow.js';

export function assignDefensiveTargets(state, team) {
  const { ball, players, pressTrap } = state;
  const ownGoalX = -getAttackDirection(state, team) * HALF_L;
  const outfield = players.filter((p) => p.team === team && p.role !== 'GK');

  // Exclude human-controlled player from AI override
  const aiOutfield = team === 0 ? outfield.filter((p) => p.id !== state.controlledId) : outfield;
  if (aiOutfield.length === 0) return new Map();

  const carrier = ball.ownerId ? players.find((p) => p.id === ball.ownerId) : null;
  const threatX = carrier ? carrier.x : ball.x;
  const threatY = carrier ? carrier.y : ball.y;

  // Pick closest AI defender as primary presser (or loose-ball chaser)
  let primary = null;
  let minD = Infinity;
  for (const p of aiOutfield) {
    const d = Math.hypot(p.x - threatX, p.y - threatY);
    if (d < minD) {
      minD = d;
      primary = p;
    }
  }

  const targets = new Map();

  for (const p of aiOutfield) {
    // Check if human Press Trap calls this teammate as the trap partner
    if (team === 0 && pressTrap.active && p.id === pressTrap.partnerId && carrier) {
      const atkDir = getAttackDirection(state, carrier.team);
      const laneX = carrier.x + atkDir * 5.2;
      const laneY = carrier.y * 0.72;
      targets.set(p.id, {
        x: laneX,
        y: laneY,
        sprint: p.stamina > 0.28,
        roleLabel: 'TRAP LANE',
        tackleThreat: false,
      });
      continue;
    }

    if (p.id === primary?.id) {
      const goalDx = ownGoalX - threatX;
      const goalDy = 0 - threatY;
      const gLen = Math.max(1, Math.hypot(goalDx, goalDy));
      const shadeDist = carrier ? 1.15 : 0;
      targets.set(p.id, {
        x: threatX + (goalDx / gLen) * shadeDist,
        y: threatY + (goalDy / gLen) * shadeDist,
        sprint: Math.hypot(p.x - threatX, p.y - threatY) > 2.2 && p.stamina > 0.30,
        roleLabel: carrier ? 'PRESS' : 'CLAIM',
        tackleThreat: Boolean(carrier && Math.hypot(p.x - carrier.x, p.y - carrier.y) < 2.1),
      });
      continue;
    }

    // Hold formation cover shifted slightly goal-side of ball
    const coverX = p.anchorX * 0.78 + threatX * 0.22;
    const coverY = p.anchorY * 0.80 + threatY * 0.20;
    targets.set(p.id, {
      x: coverX,
      y: coverY,
      sprint: Math.hypot(p.x - coverX, p.y - coverY) > 13 && p.stamina > 0.5,
      roleLabel: 'COVER',
      tackleThreat: false,
    });
  }

  return targets;
}
