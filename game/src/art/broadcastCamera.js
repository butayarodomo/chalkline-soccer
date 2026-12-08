/**
 * True perspective 3D broadcast TV-gantry camera keeping both goals and stands framed.
 */
import { createSeededRng } from '../core/seededRng.js';

function norm(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

function cross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function stepBroadcastCamera(state, dt) {
  const { camera, ball } = state;
  const targetCamX = Math.max(-9.5, Math.min(9.5, ball.x * 0.16));
  const lerp = 1 - Math.exp(-4.2 * dt);
  camera.x += (targetCamX - camera.x) * lerp;
  camera.targetX += (targetCamX * 0.65 - camera.targetX) * lerp;
  camera.y += (78 - camera.y) * lerp;
  camera.z += (35.5 - camera.z) * lerp;

  const targetZoom = state.phase === 'goalCelebration' ? 0.14 : 0;
  camera.zoomBoost += (targetZoom - camera.zoomBoost) * (1 - Math.exp(-3.5 * dt));
  camera.shake = Math.max(0, camera.shake - 1.8 * dt);
}

export function buildCameraFrame(state, width, height) {
  const { camera } = state;
  const topH = Math.round(height * 0.068);
  const botH = Math.round(height * 0.072);
  const playMidY = topH + (height - topH - botH) * 0.50;

  let shakeX = 0;
  let shakeY = 0;
  if (camera.shake > 0.01) {
    const rng = createSeededRng(Math.floor(state.matchSeconds * 1000) + 17);
    shakeX = (rng.next() - 0.5) * 14 * camera.shake;
    shakeY = (rng.next() - 0.5) * 10 * camera.shake;
  }

  const pos = { x: camera.x, y: camera.y, z: camera.z };
  const look = { x: camera.targetX, y: -3.8, z: 0.4 };
  const fwd = norm(look.x - pos.x, look.y - pos.y, look.z - pos.z);
  const right = norm(...Object.values(cross({ x: 0, y: 0, z: 1 }, fwd)));
  const up = cross(fwd, right);
  const focal = width * 0.695 * (1 + camera.zoomBoost);

  return {
    width,
    height,
    topH,
    botH,
    playMidY,
    pos,
    fwd,
    right,
    up,
    focal,
    shakeX,
    shakeY,
  };
}

export function project3D(cam, wx, wy, wz = 0) {
  const dx = wx - cam.pos.x;
  const dy = wy - cam.pos.y;
  const dz = wz - cam.pos.z;

  const cz = dx * cam.fwd.x + dy * cam.fwd.y + dz * cam.fwd.z;
  const safeCz = Math.max(8, cz);
  const cx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const cy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;

  const scale = cam.focal / safeCz;
  return {
    x: cam.width * 0.5 + cx * scale + cam.shakeX,
    y: cam.playMidY - cy * scale + cam.shakeY,
    scale,
    depth: safeCz,
  };
}

export function unprojectGround(cam, sx, sy) {
  const ndcX = (sx - cam.width * 0.5 - cam.shakeX) / cam.focal;
  const ndcY = (cam.playMidY - sy + cam.shakeY) / cam.focal;
  const rayX = cam.fwd.x + cam.right.x * ndcX + cam.up.x * ndcY;
  const rayY = cam.fwd.y + cam.right.y * ndcX + cam.up.y * ndcY;
  const rayZ = cam.fwd.z + cam.right.z * ndcX + cam.up.z * ndcY;
  if (Math.abs(rayZ) < 0.001) return { x: 0, y: 0 };
  const t = -cam.pos.z / rayZ;
  return {
    x: cam.pos.x + rayX * t,
    y: cam.pos.y + rayY * t,
  };
}
