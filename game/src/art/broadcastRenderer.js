/**
 * Master broadcast frame compositor uniting stadium, crowd, 3D pitch, goals, players, ball, and HUD.
 */
import { buildCameraFrame, project3D } from './broadcastCamera.js';
import { resolveMatchPalette } from './matchPalette.js';
import { renderPitchMarkings } from './pitchMarkings.js';
import { renderGoalNetsAndFrames } from './goalFrameRenderer.js';
import { renderPlayerFigure } from './kitRenderer.js';
import { renderBallAtSpeed } from './ballAtSpeed.js';
import { renderTacticalOverlays } from './tacticalOverlays.js';
import { renderNorthStandRoof, renderStadiumEnvironment } from '../crowd/terraceStands.js';
import { renderStadiumCrowd } from '../crowd/stadiumCrowdWave.js';
import { renderCrowdConfettiAndRain } from '../crowd/goalLineEruption.js';
import { renderScoreboardHud } from '../ui/scoreboardHud.js';
import { renderMatchOverlayScreen } from '../ui/matchScreens.js';

export function renderMatchFrame(ctx, width, height, state, inputState) {
  const palette = resolveMatchPalette(state);
  const cam = buildCameraFrame(state, width, height);

  ctx.clearRect(0, 0, width, height);

  // 1. Stadium architecture, sky horizon, floodlights & terraces
  renderStadiumEnvironment(ctx, cam, palette, state);

  // 2. Seated & reacting spectators + North stand roof overhang
  renderStadiumCrowd(ctx, cam, state);
  renderNorthStandRoof(ctx, cam);

  // 3. Perspective pitch stripes, roof shadow & crisp chalk markings
  renderPitchMarkings(ctx, cam, palette, state);

  // 4. Chalk move-chain triangles, pass target hints & Press Trap brackets
  renderTacticalOverlays(ctx, cam, state, inputState);

  // 5. Rear goal netting & steel stanchions
  renderGoalNetsAndFrames(ctx, cam, state, 'back');

  // 6. Depth-sorted players + ball (painter's order by world Y, plus Z elevation tie-break)
  const drawList = state.players.map((p) => ({
    kind: 'player',
    depth: project3D(cam, p.x, p.y, 0).depth,
    p,
  }));
  drawList.push({
    kind: 'ball',
    depth: project3D(cam, state.ball.x, state.ball.y, state.ball.z).depth - 0.12,
  });
  drawList.sort((a, b) => b.depth - a.depth);

  for (const item of drawList) {
    if (item.kind === 'ball') {
      renderBallAtSpeed(ctx, cam, state);
    } else {
      const p = item.p;
      renderPlayerFigure(
        ctx,
        cam,
        p,
        state.clubs[p.team],
        p.id === state.controlledId,
        p.id === state.ball.ownerId,
        state
      );
    }
  }

  // 7. Foreground white/ink goalposts & crossbar
  renderGoalNetsAndFrames(ctx, cam, state, 'front');

  // 8. Celebration ticker-tape confetti & shower streaks
  renderCrowdConfettiAndRain(ctx, cam, palette, state);

  // 9. Perimeter programme HUD & full-screen match overlays
  const hudButtons = renderScoreboardHud(ctx, width, height, state);
  const screenButtons = renderMatchOverlayScreen(ctx, width, height, state);
  state.uiRegions = [...hudButtons, ...screenButtons];

  return cam;
}
