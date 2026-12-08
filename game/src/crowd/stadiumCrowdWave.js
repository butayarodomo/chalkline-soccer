/**
 * Generates ~420 animated spectators across North, West, and East stands with matchday scarves.
 */
import { HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { createSeededRng } from '../core/seededRng.js';
import { project3D } from '../art/broadcastCamera.js';

const COAT_NEUTRALS = ['#3A4659', '#6B5C4D', '#D7CCB8', '#29323D', '#7A6856', '#4E5D52'];

export function ensureSpectatorsInitialized(state) {
  if (state.crowd.spectators.length > 0) return;
  const rng = createSeededRng(state.seed + 77);
  const spectators = [];

  // North Stand spectators (6 rows)
  for (let row = 0; row < 6; row++) {
    const t = (row + 0.45) / 6.1;
    const wy = -HALF_W - 6.8 - t * 10.6;
    const wz = 1.0 + t * 8.1;
    for (let x = -HALF_L - 5; x <= HALF_L + 5; x += 2.15) {
      const teamBias = x < -8 ? 0 : x > 8 ? 1 : rng.next() > 0.5 ? 0 : 1;
      const wearsColors = rng.next() < 0.62;
      spectators.push({
        stand: 'north',
        teamBias,
        x: x + rng.range(-0.5, 0.5),
        y: wy + rng.range(-0.25, 0.25),
        z: wz,
        phase: rng.range(0, Math.PI * 2),
        wearsColors,
        coat: rng.pick(COAT_NEUTRALS),
        hasScarf: rng.next() < 0.46,
      });
    }
  }

  // West (Home) & East (Away) End Terraces (5 rows each)
  for (const endSign of [-1, 1]) {
    const teamBias = endSign < 0 ? 0 : 1;
    for (let row = 0; row < 5; row++) {
      const t = (row + 0.45) / 5.2;
      const wx = endSign * (HALF_L + 7.6 + t * 8.0);
      const wz = 0.8 + t * 6.8;
      for (let y = -HALF_W - 3.5; y <= HALF_W + 3.5; y += 2.3) {
        spectators.push({
          stand: endSign < 0 ? 'west' : 'east',
          teamBias,
          x: wx + rng.range(-0.25, 0.25),
          y: y + rng.range(-0.45, 0.45),
          z: wz,
          phase: rng.range(0, Math.PI * 2),
          wearsColors: rng.next() < 0.78,
          coat: rng.pick(COAT_NEUTRALS),
          hasScarf: rng.next() < 0.62,
        });
      }
    }
  }

  state.crowd.spectators = spectators;
}

export function renderStadiumCrowd(ctx, cam, state) {
  ensureSpectatorsInitialized(state);
  const { spectators, eruption, eruptionTeam, anticipation } = state.crowd;
  const time = state.matchSeconds;

  ctx.save();
  for (let i = 0; i < spectators.length; i++) {
    const sp = spectators[i];
    const club = state.clubs[sp.teamBias];
    const teamCelebrates = eruption > 0.05 && (eruptionTeam === -1 || sp.teamBias === eruptionTeam);
    const bounceWave = teamCelebrates
      ? Math.abs(Math.sin(time * 13.5 + sp.phase)) * 1.15 * eruption
      : Math.sin(time * 2.4 + sp.phase) * (0.04 + anticipation * 0.14);

    const pr = project3D(cam, sp.x, sp.y, sp.z + bounceWave);
    const s = Math.max(0.55, pr.scale / 8.0);
    const bodyColor = sp.wearsColors ? club.primary : sp.coat;

    // Torso
    ctx.fillStyle = bodyColor;
    ctx.fillRect(pr.x - 2.6 * s, pr.y - 6.8 * s, 5.2 * s, 6.2 * s);

    // Raised arms & waving team scarf on box excitement or goal eruption
    if (teamCelebrates || (anticipation > 0.45 && i % 3 === 0)) {
      const waveY = Math.sin(time * 15 + sp.phase) * 2.4 * s;
      ctx.strokeStyle = sp.hasScarf ? club.secondary : bodyColor;
      ctx.lineWidth = Math.max(1.2, 1.5 * s);
      ctx.beginPath();
      ctx.moveTo(pr.x - 2.2 * s, pr.y - 6 * s);
      ctx.lineTo(pr.x - 4.2 * s, pr.y - 11.2 * s + waveY);
      ctx.moveTo(pr.x + 2.2 * s, pr.y - 6 * s);
      ctx.lineTo(pr.x + 4.2 * s, pr.y - 11.2 * s - waveY);
      ctx.stroke();

      if (sp.hasScarf && teamCelebrates) {
        ctx.strokeStyle = club.primary;
        ctx.lineWidth = Math.max(1.4, 1.8 * s);
        ctx.beginPath();
        ctx.moveTo(pr.x - 4.4 * s, pr.y - 12.2 * s + waveY);
        ctx.lineTo(pr.x + 4.4 * s, pr.y - 12.2 * s - waveY);
        ctx.stroke();
      }
    }

    // Head
    ctx.fillStyle = i % 2 === 0 ? '#E8BD9B' : '#A97856';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y - 8.2 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
