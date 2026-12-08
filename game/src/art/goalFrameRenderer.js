/**
 * Depth-ordered 3D goalpost frames, crossbar, back stanchions, and spring-rippled mesh nets.
 */
import { GOAL_DEPTH, GOAL_HEIGHT, HALF_GOAL_W, HALF_L } from '../config/pitchDimensions.js';
import { project3D } from './broadcastCamera.js';

function drawSeg3D(ctx, cam, x1, y1, z1, x2, y2, z2) {
  const a = project3D(cam, x1, y1, z1);
  const b = project3D(cam, x2, y2, z2);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

export function renderGoalNetsAndFrames(ctx, cam, state, pass = 'full') {
  for (const endSign of [-1, 1]) {
    const net = endSign < 0 ? state.nets.west : state.nets.east;
    const gx = endSign * HALF_L;
    const bx = endSign * (HALF_L + GOAL_DEPTH);

    if (pass === 'back' || pass === 'full') {
      // Soft ground shadow under crossbar & side frame
      ctx.save();
      ctx.fillStyle = 'rgba(18, 28, 22, 0.22)';
      const p0 = project3D(cam, gx, -HALF_GOAL_W, 0);
      const p1 = project3D(cam, bx, -HALF_GOAL_W, 0);
      const p2 = project3D(cam, bx, HALF_GOAL_W, 0);
      const p3 = project3D(cam, gx, HALF_GOAL_W, 0);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Dynamic back-net spring mesh grid
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 244, 232, 0.62)';
      ctx.lineWidth = Math.max(0.9, cam.width * 0.0009);

      const { cols, rows, nodes } = net;
      for (let r = 0; r < rows; r++) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const n = nodes[r * cols + c];
          const pr = project3D(cam, n.baseX + n.dx, n.baseY + n.dy, n.baseZ + n.dz);
          if (c === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.stroke();
      }
      for (let c = 0; c < cols; c++) {
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const n = nodes[r * cols + c];
          const pr = project3D(cam, n.baseX + n.dx, n.baseY + n.dy, n.baseZ + n.dz);
          if (r === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.stroke();
      }

      // Roof & side netting meshes
      const roofSteps = 4;
      for (let i = 1; i < roofSteps; i++) {
        const t = i / roofSteps;
        const rx = gx + (bx - gx) * t;
        drawSeg3D(ctx, cam, rx, -HALF_GOAL_W, GOAL_HEIGHT, rx, HALF_GOAL_W, GOAL_HEIGHT);
      }
      for (let c = 0; c < cols; c++) {
        const nTop = nodes[(rows - 1) * cols + c];
        drawSeg3D(ctx, cam, gx, nTop.baseY, GOAL_HEIGHT, nTop.baseX + nTop.dx, nTop.baseY + nTop.dy, nTop.baseZ + nTop.dz);
      }
      for (const ySign of [-1, 1]) {
        const wy = ySign * HALF_GOAL_W;
        const colIdx = ySign < 0 ? 0 : cols - 1;
        for (let r = 1; r < rows; r++) {
          const n = nodes[r * cols + colIdx];
          drawSeg3D(ctx, cam, gx, wy, n.baseZ, n.baseX + n.dx, n.baseY + n.dy, n.baseZ + n.dz);
        }
        for (let i = 1; i < 4; i++) {
          const rx = gx + (bx - gx) * (i / 4);
          drawSeg3D(ctx, cam, rx, wy, 0, rx, wy, GOAL_HEIGHT);
        }
      }

      // Rear steel support stanchions
      const clubTint = endSign < 0 ? state.clubs[0].primary : state.clubs[1].primary;
      ctx.strokeStyle = clubTint;
      ctx.lineWidth = Math.max(1.8, cam.width * 0.0018);
      drawSeg3D(ctx, cam, bx, -HALF_GOAL_W, 0, bx, -HALF_GOAL_W, GOAL_HEIGHT);
      drawSeg3D(ctx, cam, bx, HALF_GOAL_W, 0, bx, HALF_GOAL_W, GOAL_HEIGHT);
      drawSeg3D(ctx, cam, bx, -HALF_GOAL_W, GOAL_HEIGHT, bx, HALF_GOAL_W, GOAL_HEIGHT);
      drawSeg3D(ctx, cam, gx, -HALF_GOAL_W, 0, bx, -HALF_GOAL_W, 0);
      drawSeg3D(ctx, cam, gx, HALF_GOAL_W, 0, bx, HALF_GOAL_W, 0);
      ctx.restore();
    }

    if (pass === 'front' || pass === 'full') {
      // Crisp white painted 3D goalposts + crossbar with dark ink edge for sharp broadcast contrast
      const postPx = Math.max(3.2, cam.width * 0.0033);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.strokeStyle = '#1B2430';
      ctx.lineWidth = postPx + 2.2;
      drawSeg3D(ctx, cam, gx, -HALF_GOAL_W, 0, gx, -HALF_GOAL_W, GOAL_HEIGHT);
      drawSeg3D(ctx, cam, gx, HALF_GOAL_W, 0, gx, HALF_GOAL_W, GOAL_HEIGHT);
      drawSeg3D(ctx, cam, gx, -HALF_GOAL_W, GOAL_HEIGHT, gx, HALF_GOAL_W, GOAL_HEIGHT);

      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = postPx;
      drawSeg3D(ctx, cam, gx, -HALF_GOAL_W, 0, gx, -HALF_GOAL_W, GOAL_HEIGHT);
      drawSeg3D(ctx, cam, gx, HALF_GOAL_W, 0, gx, HALF_GOAL_W, GOAL_HEIGHT);
      drawSeg3D(ctx, cam, gx, -HALF_GOAL_W, GOAL_HEIGHT, gx, HALF_GOAL_W, GOAL_HEIGHT);
      ctx.restore();
    }
  }
}
