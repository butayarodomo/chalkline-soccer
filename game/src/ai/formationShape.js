/**
 * Dynamic 7v7 team formation anchors shifted smoothly by ball territory and possession state.
 */
import { FORMATIONS } from '../config/formations.js';
import { HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { getAttackDirection } from '../match/kickoffFlow.js';

export function computeTeamAnchors(state, team) {
  const form = FORMATIONS[state.formations[team]] ?? FORMATIONS['2-2-2'];
  const dir = getAttackDirection(state, team);
  const { ball, players } = state;

  const owner = ball.ownerId ? players.find((p) => p.id === ball.ownerId) : null;
  const teamHasBall = owner ? owner.team === team : ball.lastTouchTeam === team;

  const ballShiftX = ball.x * 0.38 + (teamHasBall ? dir * 7.5 : -dir * 6.5);
  const ballShiftY = ball.y * 0.34;

  const teamPlayers = players.filter((p) => p.team === team);
  teamPlayers.forEach((p, idx) => {
    const base = form.anchors[idx];
    if (base.role === 'GK') {
      p.anchorX = -dir * (HALF_L - 2.9);
      p.anchorY = Math.max(-3.1, Math.min(3.1, ball.y * 0.16));
      return;
    }

    const spreadX = teamHasBall ? 0.92 : 0.78;
    const spreadY = teamHasBall ? 27.5 : 22.0;
    let ax = base.xFrac * (HALF_L * 0.72) * spreadX * dir + ballShiftX;
    let ay = base.yFrac * spreadY + ballShiftY * 0.55;

    ax = Math.max(-HALF_L + 4.5, Math.min(HALF_L - 4.5, ax));
    ay = Math.max(-HALF_W + 3.2, Math.min(HALF_W - 3.2, ay));
    p.anchorX = ax;
    p.anchorY = ay;
  });
}
