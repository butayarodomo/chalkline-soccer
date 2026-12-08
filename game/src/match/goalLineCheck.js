/**
 * Detects valid goal-line crossings under the crossbar and triggers net ripple & crowd eruption.
 */
import { BALL_RADIUS, GOAL_HEIGHT, HALF_GOAL_W, HALF_L, POST_RADIUS } from '../config/pitchDimensions.js';
import { getAttackDirection } from './kickoffFlow.js';
import { getDisplayClock } from './matchClock.js';
import { setDiagnosticCallout } from './matchState.js';
import { injectNetImpact } from '../ball/netRipplePhysics.js';
import { spawnGoalConfetti } from '../crowd/goalLineEruption.js';

export function checkGoalScored(state) {
  if (state.phase !== 'live') return false;
  const { ball } = state;

  if (Math.abs(ball.x) <= HALF_L + BALL_RADIUS * 0.5) return false;
  if (Math.abs(ball.y) >= HALF_GOAL_W - POST_RADIUS) return false;
  if (ball.z >= GOAL_HEIGHT - POST_RADIUS) return false;

  const endSign = Math.sign(ball.x);
  const scoringTeam = getAttackDirection(state, 0) === endSign ? 0 : 1;
  const scorer = state.players.find((p) => p.id === ball.lastTouchId) ?? state.players.find((p) => p.team === scoringTeam && p.role === 'FWD');
  const assister = ball.prevTouchTeam === scoringTeam && ball.prevTouchId !== scorer?.id
    ? state.players.find((p) => p.id === ball.prevTouchId)
    : null;

  const clock = getDisplayClock(state);
  const speedKmh = Math.round(Math.hypot(ball.vx, ball.vy, ball.vz) * 3.6);
  const heightM = Number(ball.z.toFixed(2));
  const chainBonus = state.moveChain.team === scoringTeam ? state.moveChain.count : 0;

  state.score[scoringTeam] += 1;
  ball.ownerId = null;
  ball.inNetSide = endSign;

  const net = endSign < 0 ? state.nets.west : state.nets.east;
  injectNetImpact(net, ball.y, ball.z, ball.vx, ball.vy, ball.vz);

  const goalRecord = {
    team: scoringTeam,
    clubCode: state.clubs[scoringTeam].code,
    scorerName: scorer ? `#${scorer.num} ${scorer.name}` : state.clubs[scoringTeam].code,
    assistName: assister ? `#${assister.num} ${assister.name}` : null,
    minute: clock.minute,
    speedKmh,
    heightM,
    chainBonus,
    xStart: Number((ball.shotOriginX ?? ball.x).toFixed(1)),
    yStart: Number((ball.shotOriginY ?? ball.y).toFixed(1)),
    yTarget: Number(ball.y.toFixed(1)),
    zTarget: heightM,
  };
  state.lastGoal = goalRecord;
  state.stats.goals.push(goalRecord);
  state.stats.shotMap.push({
    team: scoringTeam,
    x: goalRecord.xStart,
    y: goalRecord.yStart,
    endX: endSign * HALF_L,
    endY: ball.y,
    goal: true,
    onTarget: true,
  });

  state.phase = 'goalCelebration';
  state.phaseTimer = 2.6;
  state.kickoffTeam = 1 - scoringTeam;
  state.crowd.eruption = 1.0;
  state.crowd.eruptionTeam = scoringTeam;
  state.camera.shake = 0.55;
  state.camera.zoomBoost = 0.12;
  spawnGoalConfetti(state, endSign, scoringTeam);

  for (const p of state.players) {
    if (p.team === scoringTeam) p.celebrateTimer = 2.4;
  }

  state.soundQueue.push('goalRoar');
  state.soundQueue.push('netSwish');
  state.diagnostics.boardBanner = `GOAL! ${state.clubs[scoringTeam].name}`;
  state.diagnostics.boardBannerTimer = 2.6;

  const riseDesc = heightM >= 1.55 ? 'TOP CORNER' : heightM >= 0.85 ? 'RISING STRIKE' : 'LOW DRIVE';
  const chainTag = chainBonus >= 2 ? ` · ${chainBonus}-PASS SHAPE` : '';
  setDiagnosticCallout(
    state,
    `GOAL! ${riseDesc} ${speedKmh} KM/H`,
    'gold',
    2.5,
    `${clock.minute}' GOAL ${goalRecord.scorerName} (${speedKmh} km/h, z=${heightM}m${chainTag}) — Crowd erupts as the net ripples!`
  );

  return true;
}
