/**
 * Renders sunlit mowed turf stripes, roof shadow overhang, worn goal boxes, and chalk lines.
 */
import {
  CENTER_R,
  CORNER_R,
  HALF_GOAL_W,
  HALF_L,
  HALF_W,
  PENALTY_L,
  PENALTY_SPOT,
  PENALTY_W,
  PITCH_LENGTH,
  SIX_YARD_L,
  SIX_YARD_W,
} from '../config/pitchDimensions.js';
import { project3D } from './broadcastCamera.js';

function polyPath(ctx, cam, pts) {
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const pr = project3D(cam, p[0], p[1], p[2] ?? 0);
    if (idx === 0) ctx.moveTo(pr.x, pr.y);
    else ctx.lineTo(pr.x, pr.y);
  });
}

function fillQuad(ctx, cam, pts, color) {
  polyPath(ctx, cam, pts);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function strokeWorldLine(ctx, cam, x1, y1, x2, y2) {
  const a = project3D(cam, x1, y1, 0);
  const b = project3D(cam, x2, y2, 0);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function strokeWorldArc(ctx, cam, cx, cy, r, a0, a1, steps = 28) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const pr = project3D(cam, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0);
    if (i === 0) ctx.moveTo(pr.x, pr.y);
    else ctx.lineTo(pr.x, pr.y);
  }
  ctx.stroke();
}

export function renderPitchMarkings(ctx, cam, palette, state) {
  const outerL = HALF_L + 6.5;
  const outerW = HALF_W + 5.8;

  // Surrounding perimeter turf apron
  fillQuad(
    ctx,
    cam,
    [
      [-outerL, -outerW, 0],
      [outerL, -outerW, 0],
      [outerL, outerW, 0],
      [-outerL, outerW, 0],
    ],
    palette.turfBorder
  );

  // 16 alternating mowed grass stripes
  const stripeCount = 16;
  const stripeW = PITCH_LENGTH / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const x0 = -HALF_L + i * stripeW;
    const x1 = x0 + stripeW;
    fillQuad(
      ctx,
      cam,
      [
        [x0, -HALF_W, 0],
        [x1, -HALF_W, 0],
        [x1, HALF_W, 0],
        [x0, HALF_W, 0],
      ],
      i % 2 === 0 ? palette.turfLight : palette.turfDark
    );
  }

  // Subtle North grandstand afternoon roof overhang shadow along top touchline
  fillQuad(
    ctx,
    cam,
    [
      [-outerL, -outerW, 0],
      [outerL, -outerW, 0],
      [outerL, -HALF_W + 7.5, 0],
      [-outerL, -HALF_W + 5.5, 0],
    ],
    palette.standShadow
  );

  // Subtle worn goalkeeper mouth grass scuffs inside both six-yard boxes
  for (const s of [-1, 1]) {
    const gp = project3D(ctx ? cam : cam, s * (HALF_L - 2.4), 0, 0);
    ctx.save();
    ctx.fillStyle = 'rgba(130, 108, 62, 0.16)';
    ctx.beginPath();
    ctx.ellipse(gp.x, gp.y, 4.4 * gp.scale, 1.7 * gp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sun sheen wash on Afternoon / Golden Hour
  fillQuad(
    ctx,
    cam,
    [
      [-HALF_L, -HALF_W, 0],
      [HALF_L, -HALF_W, 0],
      [HALF_L, HALF_W, 0],
      [-HALF_L, HALF_W, 0],
    ],
    palette.sunTint
  );

  // Crisp chalk markings
  ctx.save();
  ctx.strokeStyle = palette.chalk;
  ctx.lineWidth = Math.max(1.5, cam.width * 0.00175);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer pitch boundary rectangle
  polyPath(ctx, cam, [
    [-HALF_L, -HALF_W, 0],
    [HALF_L, -HALF_W, 0],
    [HALF_L, HALF_W, 0],
    [-HALF_L, HALF_W, 0],
  ]);
  ctx.closePath();
  ctx.stroke();

  // Halfway line & center circle
  strokeWorldLine(ctx, cam, 0, -HALF_W, 0, HALF_W);
  strokeWorldArc(ctx, cam, 0, 0, CENTER_R, 0, Math.PI * 2, 42);

  // Center spot
  const cs = project3D(cam, 0, 0, 0);
  ctx.fillStyle = palette.chalk;
  ctx.beginPath();
  ctx.arc(cs.x, cs.y, Math.max(2.6, 0.35 * cs.scale), 0, Math.PI * 2);
  ctx.fill();

  // Both Penalty Areas, Six-Yard Boxes, Penalty Spots & Penalty Arcs
  for (const endSign of [-1, 1]) {
    const gx = endSign * HALF_L;
    const penX = gx - endSign * PENALTY_L;
    const sixX = gx - endSign * SIX_YARD_L;
    const spotX = gx - endSign * PENALTY_SPOT;

    polyPath(ctx, cam, [
      [gx, -PENALTY_W * 0.5, 0],
      [penX, -PENALTY_W * 0.5, 0],
      [penX, PENALTY_W * 0.5, 0],
      [gx, PENALTY_W * 0.5, 0],
    ]);
    ctx.stroke();

    polyPath(ctx, cam, [
      [gx, -SIX_YARD_W * 0.5, 0],
      [sixX, -SIX_YARD_W * 0.5, 0],
      [sixX, SIX_YARD_W * 0.5, 0],
      [gx, SIX_YARD_W * 0.5, 0],
    ]);
    ctx.stroke();

    // Penalty spot
    const ps = project3D(cam, spotX, 0, 0);
    ctx.beginPath();
    ctx.arc(ps.x, ps.y, Math.max(2.2, 0.28 * ps.scale), 0, Math.PI * 2);
    ctx.fill();

    // Penalty arc (D)
    const arcHalf = Math.acos((PENALTY_L - PENALTY_SPOT) / CENTER_R);
    const baseAngle = endSign < 0 ? 0 : Math.PI;
    strokeWorldArc(ctx, cam, spotX, 0, CENTER_R, baseAngle - arcHalf, baseAngle + arcHalf, 20);
  }

  // Four corner quadrant arcs
  strokeWorldArc(ctx, cam, -HALF_L, -HALF_W, CORNER_R, 0, Math.PI * 0.5, 10);
  strokeWorldArc(ctx, cam, HALF_L, -HALF_W, CORNER_R, Math.PI * 0.5, Math.PI, 10);
  strokeWorldArc(ctx, cam, HALF_L, HALF_W, CORNER_R, Math.PI, Math.PI * 1.5, 10);
  strokeWorldArc(ctx, cam, -HALF_L, HALF_W, CORNER_R, Math.PI * 1.5, Math.PI * 2, 10);

  // Subtle goal mouth base chalk bar
  for (const s of [-1, 1]) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    strokeWorldLine(ctx, cam, s * HALF_L, -HALF_GOAL_W, s * HALF_L, HALF_GOAL_W);
    ctx.strokeStyle = palette.chalk;
  }

  // Animated corner flags
  const sway = Math.sin(state.matchSeconds * 5.2) * 0.35;
  for (const sx of [-HALF_L, HALF_L]) {
    for (const sy of [-HALF_W, HALF_W]) {
      const b = project3D(cam, sx, sy, 0);
      const t = project3D(cam, sx, sy, 1.45);
      const clubFlag = sx < 0 ? state.clubs[0].primary : state.clubs[1].primary;
      ctx.strokeStyle = '#FAF4E6';
      ctx.lineWidth = Math.max(1.5, 0.08 * b.scale);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();

      ctx.fillStyle = clubFlag;
      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.lineTo(t.x + (sx < 0 ? 1 : -1) * Math.max(7, 0.85 * b.scale), t.y + (2 + sway * 3));
      ctx.lineTo(t.x, t.y + Math.max(4, 0.48 * b.scale));
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}
