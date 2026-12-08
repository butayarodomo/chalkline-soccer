/**
 * Deterministic ?shot= simulation scenarios stepping real 120 Hz physics for screenshot capture.
 */
import { FIXED_DT } from '../core/fixedStepLoop.js';
import { stepMatchSimulation } from '../core/simulationStep.js';
import { setDiagnosticCallout } from '../match/matchState.js';
import { executePass } from '../play/passWeightAndLead.js';
import { executeRisingShot } from '../play/risingShotArc.js';

const NULL_INPUT = {
  moveX: 0,
  moveY: 0,
  sprint: false,
  mouseWorld: null,
  passBuffer: 0,
  throughOrTrapBuffer: 0,
  switchBuffer: 0,
  tackleBuffer: 0,
  shootHeld: false,
  shootRelease: false,
};

function stepSimTicks(state, seconds) {
  const ticks = Math.round(seconds / FIXED_DT);
  for (let i = 0; i < ticks; i++) {
    stepMatchSimulation(state, NULL_INPUT, FIXED_DT);
  }
}

export function applyStagedShot(state, shotName) {
  if (shotName === 'hero') {
    state.phase = 'live';
    state.half = 2;
    state.matchSeconds = 124.5;
    state.score = [1, 1];
    state.weatherId = 'afternoon';
    state.camera.x = 0;
    state.camera.targetX = 0;
    state.camera.zoomBoost = 0;

    // Position 14 players cleanly across full sunlit broadcast field in crisp 7v7 shape
    const homeCoords = [
      [-48.5, 0, 0],
      [-26, -15, 0.2],
      [-22, 13, -0.1],
      [-4, -18, 0.15],
      [6, 15, -0.25],
      [21, -7, 0.1],
      [13, 2, -0.3],
    ];
    const awayCoords = [
      [48.6, 0.4, 3.1],
      [29, -11, 2.9],
      [28, 11, -2.9],
      [14, -15, 2.8],
      [11, 13, -2.7],
      [-9, -6, 3.0],
      [-14, 9, -2.9],
    ];
    for (let i = 0; i < 7; i++) {
      const hp = state.players[i];
      hp.x = homeCoords[i][0];
      hp.y = homeCoords[i][1];
      hp.facing = homeCoords[i][2];
      hp.stamina = i === 5 ? 0.86 : 0.78;
      hp.stride = 0.85;
      hp.gaitPhase = i * 1.1;

      const ap = state.players[7 + i];
      ap.x = awayCoords[i][0];
      ap.y = awayCoords[i][1];
      ap.facing = awayCoords[i][2];
      ap.stamina = 0.72;
      ap.stride = 0.75;
      ap.gaitPhase = i * 0.9 + 1;
    }

    // Build real 3-pass chalk combination triangle leading to an aerial switch pass to #9
    state.moveChain.team = 0;
    state.moveChain.count = 3;
    state.moveChain.segments = [
      { team: 0, x1: -22, y1: 13, x2: -4, y2: -18, age: 1.8 },
      { team: 0, x1: -4, y1: -18, x2: 6, y2: 15, age: 0.9 },
      { team: 0, x1: 6, y1: 15, x2: 13, y2: 2, age: 0.3 },
    ];
    const passer = state.players[4];
    state.ball.x = passer.x;
    state.ball.y = passer.y;
    state.ball.z = 0;
    state.ball.ownerId = passer.id;
    executePass(state, passer, 21 - passer.x, -7 - passer.y, true);
    stepSimTicks(state, 0.46);
    state.controlledId = '0-5';
    setDiagnosticCallout(
      state,
      'MOVE ×3 · SHAPED SWITCH',
      'gold',
      2.0,
      '3-pass triangle builds +21% shot composure as Takahashi bends a switch pass to Okafor'
    );
  } else if (shotName === 'press') {
    state.phase = 'live';
    state.half = 1;
    state.matchSeconds = 68.6;
    state.score = [1, 0];
    state.weatherId = 'goldenHour';

    const homeCoords = [
      [-48.2, 0, 0],
      [-28, -12, 0.1],
      [-24, 14, -0.2],
      [-3, -8, 0.3],
      [6, 12, -1.9],
      [3, -1, 0.25],
      [22, -16, 0.1],
    ];
    const awayCoords = [
      [48.5, 0, 3.1],
      [30, -14, 3.0],
      [29, 10, -2.9],
      [9, 4, 2.5],
      [14, -9, 2.9],
      [-10, 2, 0.2],
      [18, 16, -2.8],
    ];
    for (let i = 0; i < 7; i++) {
      const hp = state.players[i];
      hp.x = homeCoords[i][0];
      hp.y = homeCoords[i][1];
      hp.facing = homeCoords[i][2];
      hp.stamina = i === 5 ? 0.64 : i === 4 ? 0.58 : 0.80;
      hp.stride = 0.9;
      hp.gaitPhase = i * 0.8;

      const ap = state.players[7 + i];
      ap.x = awayCoords[i][0];
      ap.y = awayCoords[i][1];
      ap.facing = awayCoords[i][2];
      ap.stamina = i === 3 ? 0.21 : 0.74;
      ap.tiredFlag = i === 3;
      ap.stride = 0.85;
      ap.gaitPhase = i * 1.3;
    }

    const carrier = state.players[10]; // NPT #10
    state.ball.ownerId = carrier.id;
    state.ball.x = carrier.x + 0.8;
    state.ball.y = carrier.y;
    state.ball.z = 0;

    state.controlledId = '0-5';
    state.pressTrap.active = true;
    state.pressTrap.team = 0;
    state.pressTrap.presserId = '0-5';
    state.pressTrap.partnerId = '0-4';
    state.pressTrap.targetId = carrier.id;
    state.pressTrap.tightness = 0.88;
    state.camera.x = 1.5;
    state.camera.targetX = 1.5;

    setDiagnosticCallout(
      state,
      'PRESS TRAP 88% · TIRED CARRIER',
      'gold',
      2.0,
      'Okafor & Takahashi pinch the lane on fatigued Solberg — forcing a turnover restores +16% stamina'
    );
  } else if (shotName === 'goal') {
    state.phase = 'live';
    state.half = 2;
    state.matchSeconds = 157.4;
    state.score = [1, 1];
    state.kickoffTeam = 1;
    state.weatherId = 'afternoon';

    // Half 2 attacks West (-X)! Place Vale attacking West goal with Northport GK diving
    const homeCoords = [
      [48.2, 0, Math.PI],
      [18, -14, Math.PI],
      [15, 13, Math.PI],
      [-12, -11, 2.9],
      [-23, 8.5, -2.7],
      [-34, 4.2, -2.85],
      [-29, -11, 2.7],
    ];
    const awayCoords = [
      [-49.5, 1.5, 2.9],
      [-39, -12, 2.9],
      [-37, 10.5, -2.8],
      [-24, -6, 3.0],
      [-16, 13, -2.9],
      [-6, -9, 3.0],
      [4, 8, -3.0],
    ];
    for (let i = 0; i < 7; i++) {
      const hp = state.players[i];
      hp.x = homeCoords[i][0];
      hp.y = homeCoords[i][1];
      hp.facing = homeCoords[i][2];
      hp.stamina = 0.84;
      hp.stride = 0.95;

      const ap = state.players[7 + i];
      ap.x = awayCoords[i][0];
      ap.y = awayCoords[i][1];
      ap.facing = awayCoords[i][2];
      ap.stamina = 0.66;
      ap.stride = 0.85;
    }

    state.moveChain.team = 0;
    state.moveChain.count = 3;
    state.moveChain.segments = [
      { team: 0, x1: -12, y1: -11, x2: -23, y2: 8.5, age: 1.5 },
      { team: 0, x1: -23, y1: 8.5, x2: -34, y2: 4.2, age: 0.7 },
    ];

    const shooter = state.players[5];
    const gk = state.players[7];
    gk.y = 2.4;
    gk.x = -49.2;
    // Place outfield defenders cleanly in pursuit behind/beside the shot arc
    state.players[8].x = -38;
    state.players[8].y = -9.5;
    state.players[9].x = -36;
    state.players[9].y = 10.5;
    state.ball.ownerId = shooter.id;
    state.ball.x = shooter.x - 0.6;
    state.ball.y = shooter.y;
    state.ball.z = 0;

    // Fire genuine rising upper-90 shot into top-left corner and stop right as ball bulges the net
    executeRisingShot(state, shooter, 0.78, -1, -0.82);
    for (let t = 0; t < 180; t++) {
      stepMatchSimulation(state, NULL_INPUT, FIXED_DT);
      if (state.phase === 'goalCelebration' && state.ball.x < -53.6) break;
    }
    state.controlledId = '0-5';
  } else if (shotName === 'fulltime') {
    state.phase = 'fulltime';
    state.half = 2;
    state.matchSeconds = 180;
    state.score = [3, 1];
    state.weatherId = 'afternoon';
    state.crowd.eruption = 0.75;
    state.crowd.eruptionTeam = 0;
    state.stats.possessionTicks = [5840, 4210];
    state.stats.passesAttempted = [48, 37];
    state.stats.passesCompleted = [42, 29];
    state.stats.shapedMoves = [7, 3];
    state.stats.maxMoveChain = [5, 3];
    state.stats.pressTrapsWon = [5, 2];
    state.stats.tacklesWon = [9, 6];
    state.stats.shots = [11, 6];
    state.stats.shotsOnTarget = [7, 3];
    state.stats.saves = [2, 4];
    state.players[5].passCount = 11;
    state.players[5].trapWonCount = 2;
    const homeEndStam = [0.92, 0.64, 0.68, 0.62, 0.66, 0.71, 0.69];
    const awayEndStam = [0.89, 0.44, 0.48, 0.41, 0.46, 0.52, 0.49];
    for (let i = 0; i < 7; i++) {
      state.players[i].stamina = homeEndStam[i];
      state.players[7 + i].stamina = awayEndStam[i];
    }
    state.stats.goals = [
      { team: 0, clubCode: 'VAL', scorerName: '#9 K. Okafor', assistName: '#6 L. Bellini', minute: 19, speedKmh: 98, heightM: 0.75, chainBonus: 3, xStart: 31, yStart: -7, yTarget: 2.1, zTarget: 0.8 },
      { team: 1, clubCode: 'NPT', scorerName: '#9 J. Morales', assistName: '#10 A. Diallo', minute: 41, speedKmh: 91, heightM: 1.40, chainBonus: 2, xStart: -28, yStart: 8, yTarget: -1.9, zTarget: 1.4 },
      { team: 0, clubCode: 'VAL', scorerName: '#11 R. Lindholm', assistName: '#8 S. Takahashi', minute: 64, speedKmh: 102, heightM: 1.85, chainBonus: 4, xStart: -33, yStart: 9, yTarget: 2.6, zTarget: 1.9 },
      { team: 0, clubCode: 'VAL', scorerName: '#9 K. Okafor', assistName: '#8 S. Takahashi', minute: 82, speedKmh: 108, heightM: 2.15, chainBonus: 3, xStart: -34, yStart: -5.5, yTarget: -2.8, zTarget: 2.1 },
    ];
    state.stats.passNetwork = [
      { team: 0, x1: 12, y1: 14, x2: 24, y2: -10 },
      { team: 0, x1: 24, y1: -10, x2: 31, y2: -7 },
      { team: 0, x1: -10, y1: -13, x2: -21, y2: 9 },
      { team: 0, x1: -21, y1: 9, x2: -34, y2: -5.5 },
    ];
    state.stats.shotMap = [
      { team: 0, x: 31, y: -7, endX: 52, endY: 2.1, goal: true, onTarget: true },
      { team: 0, x: 35, y: 11, endX: 52, endY: -3.2, goal: false, onTarget: true },
      { team: 0, x: -33, y: 9, endX: -52, endY: 2.6, goal: true, onTarget: true },
      { team: 0, x: -34, y: -5.5, endX: -52, endY: -2.8, goal: true, onTarget: true },
      { team: 1, x: -28, y: 8, endX: -52, endY: -1.9, goal: true, onTarget: true },
      { team: 1, x: 30, y: -9, endX: 52, endY: 4.5, goal: false, onTarget: false },
    ];
    setDiagnosticCallout(state, 'FULL TIME · VALE ATHLETIC 3 — 1 NORTHPORT FC', 'gold', 2.0);
  }
}
