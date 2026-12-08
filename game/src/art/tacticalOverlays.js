/**
 * Renders in-pitch chalk passing-triangle segments, Press Trap bracket, pass hints, and callouts.
 */
import { project3D } from './broadcastCamera.js';
import { findBestPassTarget } from '../play/passWeightAndLead.js';

export function renderTacticalOverlays(ctx, cam, state, inputState) {
  const { moveChain, pressTrap, diagnostics, ball, players } = state;

  // 1. Shaped Move chalk triangle segments on the pitch
  if (moveChain.segments.length > 0 && (state.phase === 'live' || state.phase === 'goalCelebration')) {
    ctx.save();
    for (let i = 0; i < moveChain.segments.length; i++) {
      const seg = moveChain.segments[i];
      const a = project3D(cam, seg.x1, seg.y1, 0.05);
      const b = project3D(cam, seg.x2, seg.y2, 0.05);
      const alpha = Math.max(0.15, Math.min(0.82, 1 - seg.age / 5.5));
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = Math.max(1.8, cam.width * 0.0020);
      ctx.strokeStyle = `rgba(245, 212, 112, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Chalk node pip at pass junction
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(250, 244, 230, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(a.x, a.y, Math.max(3, 0.35 * a.scale), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Intended Pass Target dashed lead line & target ring when human has ball
  const carrier = ball.ownerId ? players.find((p) => p.id === ball.ownerId) : null;
  if (carrier && carrier.id === state.controlledId && state.phase === 'live') {
    let aimX = inputState.moveX;
    let aimY = inputState.moveY;
    if (inputState.mouseWorld && (Math.abs(aimX) < 0.1 && Math.abs(aimY) < 0.1)) {
      aimX = inputState.mouseWorld.x - carrier.x;
      aimY = inputState.mouseWorld.y - carrier.y;
    }
    const mate = findBestPassTarget(state, carrier, aimX, aimY);
    if (mate) {
      const a = project3D(cam, carrier.x, carrier.y, 0.08);
      const b = project3D(cam, mate.x, mate.y, 0.08);
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(250, 244, 230, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(245, 184, 65, 0.80)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 7.5 * (b.scale / 10), 3.4 * (b.scale / 10), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Coordinated 2-Player Press Trap amber dashed closing triangle
  if ((pressTrap.active || pressTrap.tightness > 0.22) && state.phase === 'live') {
    const p1 = players.find((p) => p.id === pressTrap.presserId);
    const p2 = players.find((p) => p.id === pressTrap.partnerId);
    const tgt = players.find((p) => p.id === pressTrap.targetId);
    if (p1 && p2 && tgt) {
      const a = project3D(cam, p1.x, p1.y, 0.1);
      const b = project3D(cam, p2.x, p2.y, 0.1);
      const t = project3D(cam, tgt.x, tgt.y, 0.1);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = 'rgba(245, 168, 42, 0.92)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(t.x, t.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(a.x, a.y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(27, 36, 48, 0.92)';
      const badgeX = (a.x + b.x + t.x) / 3;
      const badgeY = Math.max(a.y, b.y, t.y) + 22;
      ctx.beginPath();
      ctx.roundRect(badgeX - 54, badgeY - 11, 108, 20, 4);
      ctx.fill();
      ctx.strokeStyle = '#F5B841';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F5B841';
      ctx.fillText(`PRESS TRAP ${Math.round(pressTrap.tightness * 100)}%`, badgeX, badgeY - 1);
      ctx.restore();
    }
  }

  // 4. Crisp in-pitch diagnostic callout banner (suppressed behind Menu / Fulltime cards)
  if (
    diagnostics.callout &&
    diagnostics.calloutTimer > 0 &&
    state.phase !== 'menu' &&
    state.phase !== 'fulltime'
  ) {
    ctx.save();
    const alpha = Math.min(1, diagnostics.calloutTimer * 2.2);
    ctx.globalAlpha = alpha;
    const bx = cam.width * 0.5;
    const by = cam.topH + 30;
    ctx.font = `900 ${Math.max(13, Math.round(cam.width * 0.0145))}px ui-sans-serif, system-ui, sans-serif`;
    const txtW = ctx.measureText(diagnostics.callout).width + 32;
    const fill =
      diagnostics.calloutTone === 'gold'
        ? '#F5B841'
        : diagnostics.calloutTone === 'amber'
          ? '#E86B2C'
          : '#F4EBDC';
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#1B2430';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(bx - txtW * 0.5, by - 16, txtW, 28, 5);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1B2430';
    ctx.fillText(diagnostics.callout, bx, by - 2);
    ctx.restore();
  }
}
