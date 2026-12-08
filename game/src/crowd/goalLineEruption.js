/**
 * Goal-line crowd eruption state, box anticipation meter, and world-space ticker-tape confetti.
 */
import { HALF_L } from '../config/pitchDimensions.js';
import { createSeededRng } from '../core/seededRng.js';
import { project3D } from '../art/broadcastCamera.js';

export function spawnGoalConfetti(state, endSign, scoringTeam) {
  const rng = createSeededRng(Math.floor(state.matchSeconds * 1000) + 911);
  const club = state.clubs[scoringTeam];
  const originX = endSign * (HALF_L + 4.0);
  const palette = [club.primary, club.secondary, '#F5B841', '#FAF4E6'];

  for (let i = 0; i < 95; i++) {
    state.crowd.confetti.push({
      x: originX + rng.range(-8, 12) * -endSign,
      y: rng.range(-26, 26),
      z: rng.range(2.2, 9.5),
      vx: -endSign * rng.range(1.5, 9.5) + rng.range(-2, 2),
      vy: rng.range(-4.5, 4.5),
      vz: rng.range(2.5, 9.0),
      rot: rng.range(0, Math.PI * 2),
      color: rng.pick(palette),
      life: rng.range(1.9, 3.2),
    });
  }
}

export function stepCrowdAndConfetti(state, dt) {
  const { ball, crowd } = state;

  // Box excitement when ball speeds toward either penalty area
  const inBoxThreat = Math.abs(ball.x) > HALF_L - 22 && Math.hypot(ball.vx, ball.vy, ball.vz) > 8;
  const targetAntic = state.phase === 'live' && inBoxThreat ? 0.85 : 0.1;
  crowd.anticipation += (targetAntic - crowd.anticipation) * Math.min(1, 5 * dt);

  if (state.phase !== 'goalCelebration' && state.phase !== 'fulltime') {
    crowd.eruption = Math.max(0, crowd.eruption - 0.8 * dt);
  }

  for (let i = crowd.confetti.length - 1; i >= 0; i--) {
    const c = crowd.confetti[i];
    c.vz = Math.max(-3.2, c.vz - 5.8 * dt);
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.z += c.vz * dt;
    c.vx *= Math.pow(0.7, dt);
    c.rot += 7.5 * dt;
    c.life -= dt;
    if (c.life <= 0 || c.z < 0) crowd.confetti.splice(i, 1);
  }
}

export function renderCrowdConfettiAndRain(ctx, cam, palette, state) {
  // Goal celebration ticker tape
  if (state.crowd.confetti.length > 0) {
    ctx.save();
    for (const c of state.crowd.confetti) {
      const p = project3D(cam, c.x, c.y, c.z);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.globalAlpha = Math.max(0.2, Math.min(1, c.life));
      ctx.fillRect(-3.6, -1.6, 7.2, 3.2);
      ctx.restore();
    }
    ctx.restore();
  }

  // Subtle diagonal rain streaks in Passing Shower weather plate
  if (palette.rainCount > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 246, 250, 0.28)';
    ctx.lineWidth = 1.1;
    const t = state.matchSeconds * 580;
    for (let i = 0; i < palette.rainCount; i++) {
      const rx = ((i * 97 + t * 0.35) % (cam.width + 80)) - 40;
      const ry = cam.topH + ((i * 61 + t) % (cam.height - cam.topH - cam.botH));
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
    ctx.restore();
  }
}
