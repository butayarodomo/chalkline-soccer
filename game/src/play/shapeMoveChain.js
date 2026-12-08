/**
 * Tracks progressive passing chains (MOVE x2 -> x4), chalk triangle trails, and composure bonus.
 */
import { getAttackDirection } from '../match/kickoffFlow.js';
import { setDiagnosticCallout } from '../match/matchState.js';

export function startMovePassSegment(state, passer, targetX, targetY) {
  const { moveChain } = state;
  if (moveChain.team !== passer.team) {
    moveChain.team = passer.team;
    moveChain.count = 0;
    moveChain.segments = [];
  }
  const atkDir = getAttackDirection(state, passer.team);
  const dist = Math.hypot(targetX - passer.x, targetY - passer.y);
  const forwardProg = (targetX - passer.x) * atkDir;
  const isProgressive = dist >= 6.5 || forwardProg >= 3.5;

  moveChain.passStartPos = { x: passer.x, y: passer.y };
  moveChain.inFlight = true;
  moveChain.inFlightTeam = passer.team;
  moveChain.inFlightFromId = passer.id;
  moveChain.inFlightIsProgressive = isProgressive;
}

export function resolveMoveReceptionOnTouch(state, receiver) {
  const { moveChain } = state;
  if (!moveChain.inFlight) {
    if (moveChain.team !== receiver.team) {
      moveChain.team = receiver.team;
      moveChain.count = 0;
      moveChain.segments = [];
    }
    return;
  }

  moveChain.inFlight = false;
  if (receiver.team !== moveChain.inFlightTeam || receiver.id === moveChain.inFlightFromId) {
    moveChain.team = receiver.team;
    moveChain.count = 0;
    moveChain.segments = [];
    return;
  }

  state.stats.passesCompleted[receiver.team] += 1;

  if (moveChain.passStartPos) {
    const seg = {
      team: receiver.team,
      x1: moveChain.passStartPos.x,
      y1: moveChain.passStartPos.y,
      x2: receiver.x,
      y2: receiver.y,
      age: 0,
    };
    moveChain.segments.push(seg);
    if (moveChain.segments.length > 4) moveChain.segments.shift();
    state.stats.passNetwork.push({ ...seg });
  }

  if (moveChain.inFlightIsProgressive) {
    moveChain.count = Math.min(6, moveChain.count + 1);
    if (moveChain.count > state.stats.maxMoveChain[receiver.team]) {
      state.stats.maxMoveChain[receiver.team] = moveChain.count;
    }
    if (moveChain.count === 2) {
      state.stats.shapedMoves[receiver.team] += 1;
    }
    if (moveChain.count >= 2 && receiver.team === 0) {
      setDiagnosticCallout(
        state,
        `MOVE ×${moveChain.count} · SHAPED!`,
        'gold',
        1.35,
        `${moveChain.count}-pass chalk combination builds +${Math.min(24, moveChain.count * 7)}% rising-shot composure`
      );
    }
  }
}

export function stepMoveChainSegments(state, dt) {
  const segs = state.moveChain.segments;
  for (let i = segs.length - 1; i >= 0; i--) {
    segs[i].age += dt;
    if (segs[i].age > 5.5) segs.splice(i, 1);
  }
}

export function resetMoveChainOnShot(state) {
  state.moveChain.count = 0;
  state.moveChain.inFlight = false;
}
