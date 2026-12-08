/**
 * Tracks per-team possession, pass network, shaped moves, press traps, and shot maps.
 */
export function createEmptyMatchStats() {
  return {
    possessionTicks: [0, 0],
    passesAttempted: [0, 0],
    passesCompleted: [0, 0],
    maxMoveChain: [0, 0],
    shapedMoves: [0, 0],
    pressTrapsWon: [0, 0],
    tacklesWon: [0, 0],
    shots: [0, 0],
    shotsOnTarget: [0, 0],
    saves: [0, 0],
    goals: [],
    shotMap: [],
    passNetwork: [],
  };
}

export function recordPossessionTick(state) {
  if (state.phase !== 'live') return;
  const { ball } = state;
  let team = -1;
  if (ball.ownerId) {
    const owner = state.players.find((p) => p.id === ball.ownerId);
    if (owner) team = owner.team;
  } else if (ball.lastTouchTeam === 0 || ball.lastTouchTeam === 1) {
    team = ball.lastTouchTeam;
  }
  if (team === 0 || team === 1) {
    state.stats.possessionTicks[team] += 1;
  }
}

export function getTeamPossessionPct(stats) {
  const total = stats.possessionTicks[0] + stats.possessionTicks[1];
  if (total <= 0) return [50, 50];
  const home = Math.round((stats.possessionTicks[0] / total) * 100);
  return [home, 100 - home];
}

export function getAverageStaminaPct(players, team) {
  const squad = players.filter((p) => p.team === team);
  if (!squad.length) return 100;
  const avg = squad.reduce((sum, p) => sum + p.stamina, 0) / squad.length;
  return Math.round(avg * 100);
}

export function computeManOfTheMatch(state) {
  let best = state.players[5];
  let bestScore = -1;
  for (const p of state.players) {
    const goalCount = state.stats.goals.filter((g) => g.scorerName.startsWith(`#${p.num} `)).length;
    const assistCount = state.stats.goals.filter((g) => g.assistName && g.assistName.startsWith(`#${p.num} `)).length;
    const teamWinBonus = state.score[p.team] > state.score[1 - p.team] ? 12 : 0;
    const val = goalCount * 35 + assistCount * 20 + p.passCount * 2.5 + p.trapWonCount * 14 + teamWinBonus + p.stamina * 8;
    if (val > bestScore) {
      bestScore = val;
      best = p;
    }
  }
  return best;
}
