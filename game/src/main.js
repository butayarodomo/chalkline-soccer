/**
 * CHALKLINE game bootstrap: canvas resize, input binding, HUD click actions, 120 Hz loop, audio.
 */
import { FORMATION_ORDER } from './config/formations.js';
import { createFixedStepLoop } from './core/fixedStepLoop.js';
import { createInputController } from './core/inputController.js';
import { stepMatchSimulation } from './core/simulationStep.js';
import { unprojectGround } from './art/broadcastCamera.js';
import { renderMatchFrame } from './art/broadcastRenderer.js';
import { createMatchAudio } from './audio/crowdAndWhistleAudio.js';
import { beginSecondHalf, startMatchKickoff } from './match/kickoffFlow.js';
import { getDisplayClock } from './match/matchClock.js';
import { createMatchState, setDiagnosticCallout } from './match/matchState.js';
import { cycleOption } from './ui/matchScreens.js';

const canvas = document.getElementById('pitch');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed')) || 20261208;

const state = createMatchState({ seed: seedParam, phase: 'menu' });
const audio = createMatchAudio();

let viewW = 1280;
let viewH = 800;
let lastCam = null;

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  viewW = Math.max(480, window.innerWidth);
  viewH = Math.max(360, window.innerHeight);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function handleUiAction(actionId) {
  audio.unlock();
  if (actionId === 'kickoff') {
    startMatchKickoff(state);
    inputCtrl.clearActions();
  } else if (actionId === 'secondHalf') {
    beginSecondHalf(state);
    inputCtrl.clearActions();
  } else if (actionId === 'rematch') {
    startMatchKickoff(state);
    inputCtrl.clearActions();
  } else if (actionId === 'resume' || actionId === 'togglePause') {
    if (state.phase === 'live') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'live';
  } else if (actionId === 'toggleMute') {
    state.muted = !state.muted;
  } else if (actionId === 'toMenu') {
    state.phase = 'menu';
  } else if (actionId === 'cycleFormation') {
    const idx = FORMATION_ORDER.indexOf(state.formations[0]);
    state.formations[0] = FORMATION_ORDER[(idx + 1) % FORMATION_ORDER.length];
    setDiagnosticCallout(state, `SHAPE: ${state.formations[0]}`, 'ink', 1.2);
  } else {
    cycleOption(state, actionId);
  }
}

const inputCtrl = createInputController(canvas, (code, pointer) => {
  audio.unlock();
  if (code === 'POINTER_DOWN' && pointer && pointer.button === 0) {
    for (const btn of state.uiRegions) {
      if (pointer.x >= btn.x && pointer.x <= btn.x + btn.w && pointer.y >= btn.y && pointer.y <= btn.y + btn.h) {
        handleUiAction(btn.id);
        return true;
      }
    }
    return state.phase !== 'live';
  }

  if (code === 'Enter') {
    if (state.phase === 'menu') handleUiAction('kickoff');
    else if (state.phase === 'halftime') handleUiAction('secondHalf');
    else if (state.phase === 'fulltime') handleUiAction('rematch');
  } else if (code === 'KeyP' || code === 'Escape') {
    if (state.phase === 'live' || state.phase === 'paused') handleUiAction('togglePause');
  } else if (code === 'KeyM') {
    handleUiAction('toggleMute');
  } else if (code === 'KeyR' && state.phase !== 'menu') {
    handleUiAction('rematch');
  } else if (code === 'Digit1') {
    state.formations[0] = FORMATION_ORDER[0];
    setDiagnosticCallout(state, `SHAPE: ${state.formations[0]}`, 'ink', 1.1);
  } else if (code === 'Digit2') {
    state.formations[0] = FORMATION_ORDER[1];
    setDiagnosticCallout(state, `SHAPE: ${state.formations[0]}`, 'ink', 1.1);
  } else if (code === 'Digit3') {
    state.formations[0] = FORMATION_ORDER[2];
    setDiagnosticCallout(state, `SHAPE: ${state.formations[0]}`, 'ink', 1.1);
  }
  return false;
});

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Expose read-only inspection snapshot for automated browser QA
window.__CHALKLINE_STATE__ = state;

let statusTimer = 0;

function onStep(dt) {
  inputCtrl.tickBuffers(dt);
  if (lastCam && inputCtrl.state.mouseActive) {
    inputCtrl.state.mouseWorld = unprojectGround(lastCam, inputCtrl.state.mouseX, inputCtrl.state.mouseY);
  }
  stepMatchSimulation(state, inputCtrl.state, dt);
  audio.flushQueue(state);
}

function onRender(dt) {
  lastCam = renderMatchFrame(ctx, viewW, viewH, state, inputCtrl.state);
  statusTimer += dt;
  if (statusTimer > 0.35) {
    statusTimer = 0;
    const clk = getDisplayClock(state);
    statusEl.textContent = `${state.phase} ${clk.text} ${state.clubs[0].code} ${state.score[0]}-${state.score[1]} ${state.clubs[1].code}`;
  }
}

const loop = createFixedStepLoop(onStep, onRender);

if (shotParam) {
  import('./shots/stagedShots.js').then(({ applyStagedShot }) => {
    applyStagedShot(state, shotParam);
    lastCam = renderMatchFrame(ctx, viewW, viewH, state, inputCtrl.state);
    window.__SHOT_READY__ = true;
  });
} else {
  loop.start();
}
