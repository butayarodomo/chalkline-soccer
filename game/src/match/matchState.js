/**
 * Central mutable match snapshot covering 14 players, 3D ball, nets, crowd, stats, and diagnostics.
 */
import { getClubById } from '../config/clubBook.js';
import { FORMATIONS } from '../config/formations.js';
import { HALF_L } from '../config/pitchDimensions.js';
import { createSeededRng } from '../core/seededRng.js';
import { createGoalNetState } from '../ball/netRipplePhysics.js';
import { createEmptyMatchStats } from './matchStats.js';

export function createPlayersForMatch(clubs, formationIds, rng) {
  const players = [];
  for (let team = 0; team < 2; team++) {
    const club = clubs[team];
    const form = FORMATIONS[formationIds[team]] ?? FORMATIONS['2-2-2'];
    const dir = team === 0 ? 1 : -1;
    club.squad.forEach((member, idx) => {
      const anchor = form.anchors[idx];
      const wx = anchor.xFrac * (HALF_L * 0.85) * dir;
      const wy = anchor.yFrac * 26;
      players.push({
        id: `${team}-${idx}`,
        team,
        slotIndex: idx,
        num: member.num,
        role: member.role,
        name: member.name,
        skin: member.skin,
        hair: member.hair,
        speedStat: member.speed,
        passStat: member.pass,
        shotStat: member.shot,
        x: wx,
        y: wy,
        z: 0,
        vx: 0,
        vy: 0,
        facing: dir > 0 ? 0 : Math.PI,
        anchorX: wx,
        anchorY: wy,
        stamina: 1.0,
        tiredFlag: false,
        gaitPhase: rng.range(0, Math.PI * 2),
        stride: 0,
        kickTimer: 0,
        kickFoot: 1,
        tackleTimer: 0,
        tackleCooldown: 0,
        tackleDirX: dir,
        tackleDirY: 0,
        touchLockout: 0,
        diveTimer: 0,
        diveDirY: 0,
        divePeakZ: 0,
        celebrateTimer: 0,
        aiDecisionTimer: rng.range(0.05, 0.25),
        aiRoleLabel: member.role,
        shotCharge: 0,
        passCount: 0,
        trapWonCount: 0,
      });
    });
  }
  return players;
}

export function createMatchState(options = {}) {
  const seed = options.seed ?? 20261208;
  const rng = createSeededRng(seed);
  const homeClub = getClubById(options.homeClubId ?? 'vale');
  const awayClub = getClubById(options.awayClubId ?? 'northport');
  const clubs = [homeClub, awayClub];
  const formations = [options.homeFormation ?? '2-2-2', options.awayFormation ?? '3-2-1'];

  const state = {
    seed,
    rng,
    clubs,
    weatherId: options.weatherId ?? 'afternoon',
    difficulty: options.difficulty ?? 'league',
    formations,
    phase: options.phase ?? 'menu',
    phaseTimer: 0,
    half: 1,
    matchSeconds: 0,
    stoppageSeconds: 0,
    score: [0, 0],
    lastGoal: null,
    kickoffTeam: 0,
    controlledId: '0-5',
    lastControlledTeam: 0,
    muted: Boolean(options.muted),
    showControlsHint: true,
    players: createPlayersForMatch(clubs, formations, rng),
    ball: {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spinY: 0,
      spinZ: 0,
      rollAngle: 0,
      ownerId: null,
      lastTouchId: null,
      lastTouchTeam: -1,
      prevTouchId: null,
      prevTouchTeam: -1,
      shotType: 'none',
      trail: [],
      sparks: [],
      inNetSide: 0,
    },
    nets: {
      west: createGoalNetState(-1),
      east: createGoalNetState(1),
    },
    moveChain: {
      team: -1,
      count: 0,
      bonus: 0,
      segments: [],
      passStartPos: null,
      inFlight: false,
      inFlightTeam: -1,
      inFlightFromId: null,
      inFlightIsProgressive: false,
    },
    pressTrap: {
      active: false,
      team: 0,
      presserId: null,
      partnerId: null,
      targetId: null,
      tightness: 0,
      wonFlash: 0,
    },
    crowd: {
      eruption: 0,
      eruptionTeam: -1,
      anticipation: 0,
      confetti: [],
      spectators: [],
    },
    camera: {
      x: 0,
      y: 78,
      z: 35.5,
      targetX: 0,
      targetY: -3.8,
      shake: 0,
      zoomBoost: 0,
    },
    diagnostics: {
      ticker: 'Shape passing triangles to unlock rising-shot poise · Press E off-ball to spring a 2-player Press Trap',
      callout: null,
      calloutTimer: 0,
      calloutTone: 'gold',
      boardBanner: null,
      boardBannerTimer: 0,
    },
    stats: createEmptyMatchStats(),
    setPiece: null,
    soundQueue: [],
    uiRegions: [],
  };

  return state;
}

export function setDiagnosticCallout(state, text, tone = 'gold', duration = 2.0, tickerText = null) {
  state.diagnostics.callout = text;
  state.diagnostics.calloutTone = tone;
  state.diagnostics.calloutTimer = duration;
  if (tickerText) state.diagnostics.ticker = tickerText;
}
