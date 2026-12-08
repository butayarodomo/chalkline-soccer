/**
 * 2-player Press Trap mechanic (E off-ball): closes passing lane and restores stamina on turnover.
 */
import { setDiagnosticCallout } from '../match/matchState.js';

export function updatePressTrap(state, trapHeld, dt) {
  const { pressTrap, ball, players } = state;
  if (pressTrap.wonFlash > 0) pressTrap.wonFlash = Math.max(0, pressTrap.wonFlash - dt);

  const carrier = ball.ownerId ? players.find((p) => p.id === ball.ownerId) : null;
  if (!carrier || carrier.team === 0 || state.phase !== 'live') {
    pressTrap.active = false;
    pressTrap.tightness = Math.max(0, pressTrap.tightness - 2.5 * dt);
    return;
  }

  if (!trapHeld) {
    pressTrap.active = false;
    pressTrap.tightness = Math.max(0, pressTrap.tightness - 2.2 * dt);
    return;
  }

  const human = players.find((p) => p.id === state.controlledId) ?? players.find((p) => p.team === 0 && p.role !== 'GK');
  if (!human) return;

  // Pick nearest teammate to the carrier (excluding human and GK) to pinch passing lane
  let partner = null;
  let bestDist = 24;
  for (const mate of players) {
    if (mate.team !== 0 || mate.id === human.id || mate.role === 'GK') continue;
    const d = Math.hypot(mate.x - carrier.x, mate.y - carrier.y);
    if (d < bestDist) {
      bestDist = d;
      partner = mate;
    }
  }

  if (!partner) {
    pressTrap.active = false;
    return;
  }

  pressTrap.active = true;
  pressTrap.team = 0;
  pressTrap.presserId = human.id;
  pressTrap.partnerId = partner.id;
  pressTrap.targetId = carrier.id;

  const dHuman = Math.hypot(human.x - carrier.x, human.y - carrier.y);
  const dPartner = Math.hypot(partner.x - carrier.x, partner.y - carrier.y);
  const avgDist = (dHuman + dPartner) * 0.5;
  pressTrap.tightness = Math.max(0, Math.min(1, 1 - (avgDist - 2.5) / 11));
}

export function rewardPressTrapTurnover(state, winner) {
  const { pressTrap } = state;
  if (!pressTrap.active && pressTrap.tightness < 0.25) return;
  if (winner.team !== pressTrap.team) return;

  const presser = state.players.find((p) => p.id === pressTrap.presserId);
  const partner = state.players.find((p) => p.id === pressTrap.partnerId);
  if (presser) presser.stamina = Math.min(1, presser.stamina + 0.16);
  if (partner) partner.stamina = Math.min(1, partner.stamina + 0.16);

  winner.trapWonCount += 1;
  state.stats.pressTrapsWon[winner.team] += 1;
  pressTrap.wonFlash = 1.4;
  pressTrap.active = false;
  pressTrap.tightness = 0;

  setDiagnosticCallout(
    state,
    'PRESS TRAP WON · +16% STAMINA',
    'gold',
    1.6,
    `#${winner.num} ${winner.name} springs the 2-player press trap and wins possession cleanly!`
  );
}
