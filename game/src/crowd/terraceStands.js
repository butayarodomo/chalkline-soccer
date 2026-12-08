/**
 * Renders Bramblegate Ground: sky horizon, neighborhood roofs & cypress trees, North timber stand,
 * East/West goal-end terraces, floodlight pylons, team dugouts, and animated perimeter ad boards.
 */
import { HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { project3D } from '../art/broadcastCamera.js';

const AD_COPY = ['BRAMBLE MILL', 'KETTLE & CO', 'CHALKLINE PRESS', 'NORTHRAIL', 'OLD CLOCKWORKS'];

function projectPoly(ctx, cam, pts) {
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    const pr = project3D(cam, pt[0], pt[1], pt[2] ?? 0);
    if (idx === 0) ctx.moveTo(pr.x, pr.y);
    else ctx.lineTo(pr.x, pr.y);
  });
  ctx.closePath();
}

export function renderStadiumEnvironment(ctx, cam, palette, state) {
  const { width, height, topH, botH } = cam;
  const playBot = height - botH;

  // 1. Sky backdrop filling behind stands
  const horizonPt = project3D(cam, 0, -56, 13.5);
  const horizonY = Math.max(topH + 24, Math.min(topH + 130, horizonPt.y));

  const skyGrad = ctx.createLinearGradient(0, topH, 0, horizonY + 40);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(1, palette.skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, topH, width, horizonY - topH + 60);

  // Subtle sunlit clouds & distant hills
  ctx.save();
  ctx.fillStyle = state.weatherId === 'passingShower' ? 'rgba(220,232,238,0.35)' : 'rgba(255,250,236,0.52)';
  for (let i = 0; i < 4; i++) {
    const cx = width * (0.14 + i * 0.24) + Math.sin(state.matchSeconds * 0.15 + i) * 14;
    const cy = topH + 22 + (i % 2) * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 76, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38, cy - 6, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling horizon ridges + brick & stone stadium perimeter wall behind stands
  ctx.fillStyle = '#5A8759';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 12);
  for (let x = 0; x <= width; x += 32) {
    const hill = Math.sin(x * 0.0055 + 0.6) * 12 + Math.cos(x * 0.011) * 5;
    ctx.lineTo(x, horizonY - 10 + hill);
  }
  ctx.lineTo(width, horizonY + 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#48744B';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 14);
  for (let x = 0; x <= width; x += 32) {
    const hill = Math.sin(x * 0.008 + 2.2) * 8 + Math.cos(x * 0.015) * 4;
    ctx.lineTo(x, horizonY - 2 + hill);
  }
  ctx.lineTo(width, horizonY + 14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#6F5846';
  ctx.fillRect(0, horizonY + 10, width, 34);
  ctx.fillStyle = '#D9CCB7';
  ctx.fillRect(0, horizonY + 8, width, 4);
  ctx.fillStyle = palette.turfBorder;
  ctx.fillRect(0, horizonY + 42, width, playBot - (horizonY + 42));

  // Iconic Bramblegate Brick Clocktower peeking left-center behind North Stand roof
  const roofTopY = project3D(cam, 0, -53, 14.5).y;
  const clkTower = project3D(cam, -21, -61, 12.0);
  if (clkTower.x > 20 && clkTower.x < width - 20) {
    ctx.fillStyle = '#8F503B';
    ctx.fillRect(clkTower.x - 13, roofTopY - 34, 26, 36);
    ctx.fillStyle = '#2B3340';
    ctx.beginPath();
    ctx.moveTo(clkTower.x - 16, roofTopY - 34);
    ctx.lineTo(clkTower.x, roofTopY - 49);
    ctx.lineTo(clkTower.x + 16, roofTopY - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF4E6';
    ctx.strokeStyle = '#1B2430';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(clkTower.x, roofTopY - 21, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(clkTower.x, roofTopY - 21);
    ctx.lineTo(clkTower.x, roofTopY - 25);
    ctx.moveTo(clkTower.x, roofTopY - 21);
    ctx.lineTo(clkTower.x + 3.5, roofTopY - 19);
    ctx.stroke();
  }

  // Asymmetric neighborhood brick cottages + varied seeded cypress clusters
  const skylineNodes = [
    [-72, 'tree', 1.15], [-60, 'cottage', 1.0], [-49, 'tree', 0.9], [-40, 'tree', 1.25],
    [-31, 'cottage', 0.92], [-10, 'tree', 1.1], [2, 'cottage', 1.08], [14, 'tree', 0.85],
    [22, 'tree', 1.3], [35, 'cottage', 0.95], [47, 'tree', 1.05], [58, 'cottage', 1.0], [70, 'tree', 1.15],
  ];
  for (const [wx, kind, scale] of skylineNodes) {
    const tx = project3D(cam, wx, -60, 12.2);
    if (tx.x < -30 || tx.x > width + 30) continue;
    if (kind === 'cottage') {
      const cw = 30 * scale;
      ctx.fillStyle = '#DFC9B1';
      ctx.fillRect(tx.x - cw * 0.5, roofTopY - 3, cw, 15);
      ctx.fillStyle = '#8F503B';
      ctx.fillRect(tx.x + cw * 0.22, roofTopY - 17 * scale, 4, 9);
      ctx.fillStyle = '#B86A4D';
      ctx.beginPath();
      ctx.moveTo(tx.x - cw * 0.62, roofTopY - 2);
      ctx.lineTo(tx.x - cw * 0.08, roofTopY - 15 * scale);
      ctx.lineTo(tx.x + cw * 0.62, roofTopY - 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#255238';
      ctx.beginPath();
      ctx.ellipse(tx.x, roofTopY - 6 * scale, 9 * scale, 16 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#336B49';
      ctx.beginPath();
      ctx.ellipse(tx.x - 2, roofTopY - 9 * scale, 5 * scale, 10.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Four corner steel floodlight pylons
  const pylonCoords = [
    [-HALF_L - 15, -HALF_W - 14],
    [HALF_L + 15, -HALF_W - 14],
    [-HALF_L - 14, HALF_W + 6],
    [HALF_L + 14, HALF_W + 6],
  ];
  for (const [px, py] of pylonCoords) {
    if (py > 20) continue; // keep near foreground clear
    const base = project3D(cam, px, py, 0);
    const top = project3D(cam, px, py, 21.5);
    ctx.save();
    ctx.strokeStyle = '#33404F';
    ctx.lineWidth = Math.max(2.5, 0.35 * base.scale);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();

    // Lamp bank
    const bankW = Math.max(14, 2.2 * top.scale);
    const bankH = Math.max(8, 1.1 * top.scale);
    ctx.fillStyle = '#1B2430';
    ctx.fillRect(top.x - bankW * 0.5, top.y - bankH * 0.5, bankW, bankH);
    ctx.fillStyle = state.weatherId === 'goldenHour' ? '#FFE4A3' : '#FFFBF0';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(
          top.x - bankW * 0.42 + c * (bankW * 0.23),
          top.y - bankH * 0.36 + r * (bankH * 0.4),
          bankW * 0.16,
          bankH * 0.28
        );
      }
    }
    ctx.restore();
  }

  // 3. West (Home) & East (Away) Goal-End Terraces
  for (const endSign of [-1, 1]) {
    const xFront = endSign * (HALF_L + 7.2);
    const xBack = endSign * (HALF_L + 16.0);
    const yMax = HALF_W + 5.5;
    const club = endSign < 0 ? state.clubs[0] : state.clubs[1];

    projectPoly(ctx, cam, [
      [xFront, -yMax, 0.4],
      [xBack, -yMax, 7.6],
      [xBack, yMax, 7.6],
      [xFront, yMax, 0.4],
    ]);
    ctx.fillStyle = '#343D49';
    ctx.fill();
    ctx.strokeStyle = '#1B2430';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Concrete terrace steps
    ctx.strokeStyle = 'rgba(244, 235, 220, 0.18)';
    ctx.lineWidth = 1;
    for (let step = 1; step <= 5; step++) {
      const t = step / 6;
      const sx = xFront + (xBack - xFront) * t;
      const sz = 0.4 + 7.2 * t;
      const a = project3D(cam, sx, -yMax, sz);
      const b = project3D(cam, sx, yMax, sz);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Club banner ribbon on front fascia
    projectPoly(ctx, cam, [
      [xFront, -15, 0.2],
      [xFront, -15, 1.35],
      [xFront, 15, 1.35],
      [xFront, 15, 0.2],
    ]);
    ctx.fillStyle = club.primary;
    ctx.fill();
    ctx.strokeStyle = '#1B2430';
    ctx.stroke();
  }

  // 4. North Main Grandstand behind far touchline
  const nx1 = -HALF_L - 7.0;
  const nx2 = HALF_L + 7.0;
  const nyFront = -HALF_W - 6.4;
  const nyBack = -HALF_W - 18.0;

  // Tiered concrete seating bowl
  projectPoly(ctx, cam, [
    [nx1, nyFront, 0.6],
    [nx2, nyFront, 0.6],
    [nx2, nyBack, 9.2],
    [nx1, nyBack, 9.2],
  ]);
  ctx.fillStyle = '#2B3340';
  ctx.fill();
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Horizontal tier steps
  ctx.strokeStyle = 'rgba(244, 235, 220, 0.16)';
  ctx.lineWidth = 1;
  for (let row = 1; row <= 5; row++) {
    const t = row / 6;
    const y = nyFront + (nyBack - nyFront) * t;
    const z = 0.6 + 8.6 * t;
    const a = project3D(cam, nx1, y, z);
    const b = project3D(cam, nx2, y, z);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Perimeter wooden advertising boards along North touchline
  const boardCount = 5;
  const boardSpan = (nx2 - nx1) / boardCount;
  const isGoalFlash = state.diagnostics.boardBannerTimer > 0;
  for (let i = 0; i < boardCount; i++) {
    const bx0 = nx1 + i * boardSpan + 0.5;
    const bx1 = nx1 + (i + 1) * boardSpan - 0.5;
    projectPoly(ctx, cam, [
      [bx0, nyFront + 0.4, 0],
      [bx1, nyFront + 0.4, 0],
      [bx1, nyFront + 0.4, 1.45],
      [bx0, nyFront + 0.4, 1.45],
    ]);
    const flashOn = isGoalFlash && Math.floor(state.diagnostics.boardBannerTimer * 8) % 2 === 0;
    ctx.fillStyle = flashOn ? '#F5B841' : i % 2 === 0 ? '#1B2430' : '#293545';
    ctx.fill();
    ctx.strokeStyle = '#FAF4E6';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const mid = project3D(cam, (bx0 + bx1) * 0.5, nyFront + 0.4, 0.72);
    ctx.font = `800 ${Math.max(8, Math.round(0.95 * mid.scale))}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = flashOn ? '#1B2430' : '#F4EBDC';
    const label = isGoalFlash ? `GOAL! ${state.clubs[state.crowd.eruptionTeam === 1 ? 1 : 0].code}!` : AD_COPY[i % AD_COPY.length];
    ctx.fillText(label, mid.x, mid.y);
  }

  // Low South touchline wooden trackside rail grounding near camera foreground
  const southRailY = HALF_W + 6.4;
  projectPoly(ctx, cam, [
    [-HALF_L - 7.0, southRailY, 0],
    [HALF_L + 7.0, southRailY, 0],
    [HALF_L + 7.0, southRailY, 0.9],
    [-HALF_L - 7.0, southRailY, 0.9],
  ]);
  ctx.fillStyle = '#202935';
  ctx.fill();
  ctx.strokeStyle = '#F4EBDC';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Team technical dugouts flanking center tunnel on North touchline
  for (const s of [-1, 1]) {
    const dx0 = s * 6;
    const dx1 = s * 15;
    const a = Math.min(dx0, dx1);
    const b = Math.max(dx0, dx1);
    projectPoly(ctx, cam, [
      [a, nyFront + 0.2, 0],
      [b, nyFront + 0.2, 0],
      [b, nyFront - 1.5, 2.3],
      [a, nyFront - 1.5, 2.3],
    ]);
    ctx.fillStyle = s < 0 ? state.clubs[0].primary : state.clubs[1].primary;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#FAF4E6';
    ctx.stroke();
  }
}

export function renderNorthStandRoof(ctx, cam) {
  const nx1 = -HALF_L - 7.8;
  const nx2 = HALF_L + 7.8;
  const nyFront = -HALF_W - 8.0;
  const nyBack = -HALF_W - 19.0;

  // Slate timber grandstand roof canopy & steel columns
  ctx.save();
  projectPoly(ctx, cam, [
    [nx1, nyBack, 11.4],
    [nx2, nyBack, 11.4],
    [nx2, nyFront, 14.0],
    [nx1, nyFront, 14.0],
  ]);
  ctx.fillStyle = '#202A36';
  ctx.fill();
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Warm cream fascia trim reading BRAMBLEGATE GROUND
  projectPoly(ctx, cam, [
    [nx1, nyFront, 12.9],
    [nx2, nyFront, 12.9],
    [nx2, nyFront, 14.1],
    [nx1, nyFront, 14.1],
  ]);
  ctx.fillStyle = '#F4EBDC';
  ctx.fill();
  ctx.stroke();

  const mid = project3D(cam, 0, nyFront, 13.5);
  ctx.font = `900 ${Math.max(10, Math.round(1.1 * mid.scale))}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1B2430';
  ctx.fillText('BRAMBLEGATE GROUND · EST. 1924', mid.x, mid.y);

  // Subtle roof support posts at outer edges only (keeps crowd clear!)
  ctx.strokeStyle = '#384454';
  ctx.lineWidth = 3;
  for (const px of [nx1 + 1.2, -26, 26, nx2 - 1.2]) {
    const bot = project3D(cam, px, nyFront - 1.2, 1.5);
    const top = project3D(cam, px, nyFront, 13.0);
    ctx.beginPath();
    ctx.moveTo(bot.x, bot.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
  }
  ctx.restore();
}
