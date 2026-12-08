/**
 * High-contrast match ball at speed: separated ground shadow, velocity ribbons, seam spin, sparks.
 */
import { BALL_RADIUS } from '../config/pitchDimensions.js';
import { project3D } from './broadcastCamera.js';

export function renderBallAtSpeed(ctx, cam, state) {
  const { ball } = state;

  // 1. Velocity-coded trajectory ribbon (ivory-cyan on passes, amber-gold on rising shots)
  if (ball.trail.length > 1) {
    ctx.save();
    for (let i = 1; i < ball.trail.length; i++) {
      const a = ball.trail[i - 1];
      const b = ball.trail[i];
      const pa = project3D(cam, a.x, a.y, a.z);
      const pb = project3D(cam, b.x, b.y, b.z);
      const frac = i / ball.trail.length;
      const alpha = Math.max(0.08, frac * (1 - b.age * 1.4));
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2.0, (b.kind === 'shot' ? 0.58 : 0.30) * pb.scale * frac);
      ctx.strokeStyle =
        b.kind === 'shot'
          ? `rgba(245, 178, 52, ${(alpha * 0.94).toFixed(3)})`
          : `rgba(250, 244, 230, ${(alpha * 0.78).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();

      // Inner glowing core on rising shots
      if (b.kind === 'shot') {
        ctx.lineWidth = Math.max(1.2, 0.24 * pb.scale * frac);
        ctx.strokeStyle = `rgba(255, 250, 224, ${(alpha * 0.96).toFixed(3)})`;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 2. Impact / woodwork sparks
  for (const sp of ball.sparks) {
    const p = project3D(cam, sp.x, sp.y, sp.z);
    ctx.fillStyle = sp.color;
    ctx.globalAlpha = Math.max(0, Math.min(1, sp.life * 2.5));
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.6, 0.14 * p.scale), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 3. Separate Ground Shadow at (x, y, 0) + crisp elevation marker when ball rises > 0.65m
  const gnd = project3D(cam, ball.x, ball.y, 0);
  const air = project3D(cam, ball.x, ball.y, ball.z);

  const shadowScale = Math.max(0.45, 1 - ball.z * 0.14);
  const shadowAlpha = Math.max(0.14, 0.36 - ball.z * 0.06);
  ctx.fillStyle = `rgba(18, 28, 22, ${shadowAlpha.toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(gnd.x, gnd.y, Math.max(3.6, 0.42 * gnd.scale * shadowScale), Math.max(1.8, 0.21 * gnd.scale * shadowScale), 0, 0, Math.PI * 2);
  ctx.fill();

  if (ball.z > 0.65) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(250, 244, 230, 0.62)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(gnd.x, gnd.y);
    ctx.lineTo(air.x, air.y);
    ctx.stroke();
    ctx.restore();
  }

  // Compact elevation tag on rising shot so height reads at thumbnail scale
  if (ball.shotType === 'shot' && ball.z > 1.0) {
    ctx.save();
    const label = `z=${ball.z.toFixed(1)}m ↑`;
    ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 10;
    const tx = air.x + 12;
    const ty = air.y - 16;
    ctx.fillStyle = 'rgba(27, 36, 48, 0.88)';
    ctx.beginPath();
    ctx.roundRect(tx, ty - 8, tw, 15, 3);
    ctx.fill();
    ctx.strokeStyle = '#F5B841';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#F5B841';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, tx + 5, ty);
    ctx.restore();
  }

  // 4. Crisp match ball sphere with rotating panel markings
  const r = Math.max(5.0, BALL_RADIUS * air.scale * 1.48);
  ctx.save();
  ctx.translate(air.x, air.y);

  // Subtle warm halo at speed so the ball never vanishes in stills
  if (Math.hypot(ball.vx, ball.vy, ball.vz) > 12) {
    ctx.fillStyle = ball.shotType === 'shot' ? 'rgba(245, 184, 65, 0.35)' : 'rgba(250, 244, 230, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.55, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = Math.max(1.3, r * 0.24);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating pentagon seam patches
  ctx.rotate(ball.rollAngle);
  ctx.fillStyle = '#1B2430';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.28, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
