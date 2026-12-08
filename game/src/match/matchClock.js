/**
 * Match timer scaling 90 real seconds per half into 45:00 football minutes + stoppage time.
 */
import { HALF_L } from '../config/pitchDimensions.js';
import { setDiagnosticCallout } from './matchState.js';

export const HALF_REAL_SECONDS = 90;
export const TOTAL_REAL_SECONDS = HALF_REAL_SECONDS * 2;

export function getDisplayClock(state) {
  const clamped = Math.max(0, Math.min(TOTAL_REAL_SECONDS + 12, state.matchSeconds));
  const scaledSeconds = Math.floor((clamped / TOTAL_REAL_SECONDS) * 5400);
  const mins = Math.floor(scaledSeconds / 60);
  const secs = scaledSeconds % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  const halfLabel = state.half === 1 ? '1ST HALF' : '2ND HALF';
  if (state.phase === 'halftime') return { text: 'HT · 45:00', halfLabel: 'HALF TIME', minute: 45 };
  if (state.phase === 'fulltime') return { text: 'FT · 90:00', halfLabel: 'FULL TIME', minute: 90 };
  if (state.phase === 'menu') return { text: '00:00', halfLabel: 'PRE-MATCH', minute: 0 };
  return { text: `${mm}:${ss}`, halfLabel, minute: mins + 1 };
}

export function stepMatchClock(state, dt) {
  if (state.phase !== 'live') return;
  state.matchSeconds += dt;

  const endTarget = state.half === 1 ? HALF_REAL_SECONDS : TOTAL_REAL_SECONDS;
  const ballInDangerZone = Math.abs(state.ball.x) > HALF_L - 22;

  if (state.matchSeconds >= endTarget) {
    if (ballInDangerZone && state.stoppageSeconds < 6.0) {
      state.stoppageSeconds += dt;
      return;
    }
    state.matchSeconds = endTarget;
    state.stoppageSeconds = 0;
    state.ball.ownerId = null;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;

    if (state.half === 1) {
      state.phase = 'halftime';
      state.phaseTimer = 0;
      state.soundQueue.push('whistleFull');
      setDiagnosticCallout(state, 'HALF TIME', 'ink', 2.4, 'First half complete — review stats or switch shape for the second half');
    } else {
      state.phase = 'fulltime';
      state.phaseTimer = 0;
      state.soundQueue.push('whistleFull');
      state.crowd.eruption = Math.max(state.crowd.eruption, 0.7);
      setDiagnosticCallout(state, 'FULL TIME!', 'gold', 3.0, `Full time at Bramblegate Ground: ${state.clubs[0].code} ${state.score[0]} — ${state.score[1]} ${state.clubs[1].code}`);
    }
  }
}
