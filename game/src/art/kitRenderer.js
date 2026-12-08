/**
 * Articulated gouache-ink footballer sprite renderer with patterned kits, gait, dive, and tackle poses.
 */
import { project3D } from './broadcastCamera.js';
import { getShotBandInfo } from '../play/risingShotArc.js';

export function renderPlayerFigure(ctx, cam, p, club, isControlled, isCarrier, state) {
  const base = project3D(cam, p.x, p.y, 0);
  const top = project3D(cam, p.x, p.y, 1.85 + p.z);
  const bodyH = Math.max(19, (base.y - top.y) * 1.26);
  const s = bodyH / 22;

  ctx.save();

  // 1. Ground shadow at z = 0
  ctx.fillStyle = 'rgba(18, 28, 22, 0.30)';
  ctx.beginPath();
  ctx.ellipse(base.x, base.y + 1.5 * s, 6.8 * s, 2.7 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Active controlled player ring + stamina arc + directional chevron
  if (isControlled) {
    const ringR = 9.2 * s;
    ctx.strokeStyle = 'rgba(27, 36, 48, 0.65)';
    ctx.lineWidth = Math.max(2.2, 2.6 * s);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 1 * s, ringR, ringR * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = p.tiredFlag ? '#E87328' : '#F8EFE0';
    ctx.lineWidth = Math.max(1.8, 2.0 * s);
    ctx.beginPath();
    ctx.ellipse(
      base.x,
      base.y + 1 * s,
      ringR,
      ringR * 0.44,
      0,
      -Math.PI * 0.5,
      -Math.PI * 0.5 + Math.PI * 2 * Math.max(0.08, p.stamina)
    );
    ctx.stroke();

    // Directional aim chevron in front of feet
    const fx = Math.cos(p.facing);
    const fy = Math.sin(p.facing);
    const tip = project3D(cam, p.x + fx * 1.45, p.y + fy * 1.45, 0);
    ctx.fillStyle = '#F5B841';
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, Math.max(2.4, 2.6 * s), 0, Math.PI * 2);
    ctx.fill();
  } else if (p.tiredFlag || (state.pressTrap.active && (p.id === state.pressTrap.partnerId || p.id === state.pressTrap.targetId))) {
    // Subtle diagnostic stamina halo for tired or press-trapped players
    ctx.strokeStyle = p.tiredFlag ? 'rgba(232, 115, 40, 0.78)' : 'rgba(245, 184, 65, 0.85)';
    ctx.lineWidth = Math.max(1.4, 1.5 * s);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 1 * s, 7.6 * s, 3.3 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Compute screen-space horizontal facing direction for torso tilt & arms
  const screenFaceX = Math.cos(p.facing);
  const hipProj = project3D(cam, p.x, p.y, p.z + 0.78);
  const cx = hipProj.x;
  const footY = project3D(cam, p.x, p.y, p.z).y;

  // Diving goalkeeper horizontal stretch pose
  if (p.diveTimer > 0) {
    const dirSign = p.diveDirY >= 0 ? 1 : -1;
    ctx.translate(cx, hipProj.y);
    ctx.rotate(dirSign * 1.18);
    drawArticulatedBody(ctx, s, p, club, screenFaceX, true);
    ctx.restore();
    return;
  }

  // Sliding lunge tackle tilt
  if (p.tackleTimer > 0) {
    const lean = p.tackleDirX >= 0 ? 0.58 : -0.58;
    ctx.translate(cx, footY - 4 * s);
    ctx.rotate(lean);
    ctx.translate(0, -(footY - 4 * s));
  }

  // Celebration jump offset
  const jumpOffset = p.celebrateTimer > 0 ? Math.abs(Math.sin(p.celebrateTimer * 9)) * 6.5 * s : 0;
  ctx.translate(cx, footY - jumpOffset);
  drawArticulatedBody(ctx, s, p, club, screenFaceX, false);

  // Shot charge curved gauge right beside shooter's boots
  if (p.shotCharge > 0.04) {
    const chain = state.moveChain.team === p.team ? state.moveChain.count : 0;
    const band = getShotBandInfo(p.shotCharge, chain);
    ctx.strokeStyle = '#1B2430';
    ctx.lineWidth = Math.max(4, 4.5 * s);
    ctx.beginPath();
    ctx.arc(0, -10 * s, 14 * s, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.1);
    ctx.stroke();

    ctx.strokeStyle = band.color;
    ctx.lineWidth = Math.max(2.6, 2.8 * s);
    ctx.beginPath();
    ctx.arc(0, -10 * s, 14 * s, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.1 * Math.min(1, p.shotCharge));
    ctx.stroke();

    ctx.font = `700 ${Math.max(9, Math.round(9.5 * s))}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1B2430';
    ctx.fillText(band.label, 1, -29 * s);
    ctx.fillStyle = band.color;
    ctx.fillText(band.label, 0, -30 * s);
  }

  // Floating tag only for active carrier or human-controlled player
  if (isControlled || isCarrier) {
    ctx.font = `700 ${Math.max(9, Math.round(8.8 * s))}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const tag = `#${p.num} ${p.name.split(' ')[1] ?? p.name}`;
    const tw = ctx.measureText(tag).width + 8;
    ctx.fillStyle = isControlled ? 'rgba(244, 235, 220, 0.92)' : 'rgba(27, 36, 48, 0.80)';
    ctx.beginPath();
    ctx.roundRect(-tw * 0.5, -34 * s, tw, 12.5 * s, 3);
    ctx.fill();
    ctx.fillStyle = isControlled ? '#1B2430' : '#FAF4E6';
    ctx.fillText(tag, 0, -24.5 * s);
  }

  ctx.restore();
}

function drawArticulatedBody(ctx, s, p, club, screenFaceX, isDiving) {
  const isGk = p.role === 'GK';
  const kitPrimary = isGk ? club.gkPrimary : club.primary;
  const kitSecondary = isGk ? club.gkSecondary : club.secondary;
  const shortsColor = isGk ? '#1B2430' : club.shorts;
  const socksColor = isGk ? club.gkPrimary : club.socks;

  const swing = isDiving ? 0.6 : Math.sin(p.gaitPhase) * (0.2 + p.stride * 0.9);
  const kickBias = p.kickTimer > 0 ? Math.sin((p.kickTimer / 0.28) * Math.PI) * 5.2 * p.kickFoot : 0;

  // Back & front legs (shorts thigh + socks + dark boots)
  const legSpread = swing * 4.2 * s;
  drawLeg(ctx, s, -2.0 * s - legSpread * 0.5, -1 * s, shortsColor, socksColor);
  drawLeg(ctx, s, 2.0 * s + legSpread * 0.5 + kickBias * s * 0.5, -kickBias * s * 0.25, shortsColor, socksColor);

  // Shorts pelvis
  ctx.fillStyle = shortsColor;
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = Math.max(1.0, 1.1 * s);
  ctx.beginPath();
  ctx.roundRect(-4.2 * s, -9.8 * s, 8.4 * s, 4.4 * s, 1.5 * s);
  ctx.fill();
  ctx.stroke();

  // Back arm
  const armReach = isDiving ? -7.5 * s : -swing * 3.8 * s;
  drawArm(ctx, s, -4.5 * s, -15.5 * s, -5.8 * s + armReach * 0.4, -10.5 * s + armReach * 0.5, kitPrimary, p.skin, isGk);

  // Torso Jersey with bespoke club pattern
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-4.8 * s, -17.5 * s, 9.6 * s, 8.6 * s, 2.2 * s);
  ctx.clip();
  ctx.fillStyle = kitPrimary;
  ctx.fillRect(-5 * s, -18 * s, 10 * s, 9 * s);

  if (!isGk) {
    ctx.fillStyle = kitSecondary;
    if (club.kitPattern === 'sash') {
      ctx.beginPath();
      ctx.moveTo(-5 * s, -17.5 * s);
      ctx.lineTo(-1.8 * s, -17.5 * s);
      ctx.lineTo(5 * s, -9 * s);
      ctx.lineTo(1.8 * s, -9 * s);
      ctx.closePath();
      ctx.fill();
    } else if (club.kitPattern === 'shoulders') {
      ctx.fillRect(-5 * s, -17.8 * s, 10 * s, 3.0 * s);
    } else if (club.kitPattern === 'hoops') {
      ctx.fillRect(-5 * s, -14.8 * s, 10 * s, 2.2 * s);
      ctx.fillRect(-5 * s, -11.2 * s, 10 * s, 1.8 * s);
    } else if (club.kitPattern === 'stripes') {
      ctx.fillRect(-3.4 * s, -18 * s, 2.0 * s, 9 * s);
      ctx.fillRect(1.4 * s, -18 * s, 2.0 * s, 9 * s);
    } else if (club.kitPattern === 'halves') {
      ctx.fillRect(0, -18 * s, 5 * s, 9 * s);
    }
  }
  ctx.restore();

  // Crisp jersey ink outline
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = Math.max(1.1, 1.2 * s);
  ctx.beginPath();
  ctx.roundRect(-4.8 * s, -17.5 * s, 9.6 * s, 8.6 * s, 2.2 * s);
  ctx.stroke();

  // Crisp readable shirt number
  ctx.font = `800 ${Math.max(7, Math.round(6.6 * s))}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1B2430';
  ctx.fillText(String(p.num), 0.5 * s, -10.9 * s);
  ctx.fillStyle = '#FFFDF7';
  ctx.fillText(String(p.num), 0, -11.3 * s);

  // Front arm (celebration raised arms or running counterbalance)
  const frontArmY = p.celebrateTimer > 0 ? -21 * s : isDiving ? -23 * s : -10.5 * s - armReach * 0.4;
  drawArm(ctx, s, 4.5 * s, -15.5 * s, 5.8 * s, frontArmY, kitPrimary, p.skin, isGk);

  // Head + hair cap
  const headX = screenFaceX * 0.7 * s;
  const headY = -20.6 * s;
  ctx.fillStyle = p.skin;
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = Math.max(1.0, 1.1 * s);
  ctx.beginPath();
  ctx.arc(headX, headY, 3.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(headX, headY - 0.7 * s, 3.15 * s, Math.PI * 1.02, Math.PI * 2.02);
  ctx.closePath();
  ctx.fill();
}

function drawLeg(ctx, s, footX, liftY, shortsColor, socksColor) {
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = Math.max(2.2, 2.8 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(footX * 0.35, -6.2 * s);
  ctx.lineTo(footX, -0.8 * s + liftY);
  ctx.stroke();

  ctx.strokeStyle = socksColor;
  ctx.lineWidth = Math.max(1.8, 2.0 * s);
  ctx.beginPath();
  ctx.moveTo(footX * 0.65, -3.5 * s + liftY * 0.4);
  ctx.lineTo(footX, -0.8 * s + liftY);
  ctx.stroke();

  // Boot
  ctx.fillStyle = '#1B2430';
  ctx.beginPath();
  ctx.ellipse(footX + 0.6 * s, -0.5 * s + liftY, 2.0 * s, 1.0 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawArm(ctx, s, sx, sy, ex, ey, sleeveColor, skinColor, isGk) {
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = Math.max(1.6, 2.1 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.strokeStyle = sleeveColor;
  ctx.lineWidth = Math.max(1.2, 1.5 * s);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo((sx + ex) * 0.5, (sy + ey) * 0.5);
  ctx.stroke();

  ctx.fillStyle = isGk ? '#FFFDF7' : skinColor;
  ctx.beginPath();
  ctx.arc(ex, ey, isGk ? 1.7 * s : 1.15 * s, 0, Math.PI * 2);
  ctx.fill();
}
