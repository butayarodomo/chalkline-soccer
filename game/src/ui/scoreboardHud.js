/**
 * Editorial Matchday Programme perimeter HUD strips (top scoreboard + clock, bottom causality & radar).
 */
import { HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { getDisplayClock } from '../match/matchClock.js';
import { getAverageStaminaPct } from '../match/matchStats.js';

function drawClubCrest(ctx, x, y, r, club) {
  ctx.save();
  ctx.fillStyle = club.primary;
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = club.secondary;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderScoreboardHud(ctx, width, height, state) {
  const topH = Math.round(height * 0.068);
  const botH = Math.round(height * 0.072);
  const botY = height - botH;
  const home = state.clubs[0];
  const away = state.clubs[1];
  const clock = getDisplayClock(state);
  const buttons = [];

  ctx.save();

  // === TOP SCOREBOARD MARGIN BAND ===
  ctx.fillStyle = '#F4EBDC';
  ctx.fillRect(0, 0, width, topH);
  ctx.fillStyle = '#1B2430';
  ctx.fillRect(0, topH - 2, width, 2);

  // Left: Brand + Formation pill
  const pad = Math.round(width * 0.014);
  ctx.font = `900 ${Math.round(topH * 0.36)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1B2430';
  ctx.fillText('CHALKLINE', pad, topH * 0.36);

  ctx.font = `700 ${Math.round(topH * 0.21)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = '#5B5347';
  const formText = `SHAPE ${state.formations[0]} [1-3]`;
  ctx.fillText(formText, pad, topH * 0.72);
  buttons.push({ id: 'cycleFormation', x: pad - 4, y: 4, w: 130, h: topH - 8 });

  // Center: Match Scoreboard + Clock Pill
  const sbW = Math.min(460, Math.round(width * 0.40));
  const sbH = topH - 10;
  const sbX = Math.round(width * 0.5 - sbW * 0.5);
  const sbY = 4;

  ctx.fillStyle = '#1B2430';
  ctx.beginPath();
  ctx.roundRect(sbX, sbY, sbW, sbH, 6);
  ctx.fill();

  const scoreBoxW = Math.round(sbW * 0.22);
  const clockBoxW = Math.round(sbW * 0.24);
  const teamZoneW = (sbW - scoreBoxW - clockBoxW) * 0.5;

  // Home crest + name
  drawClubCrest(ctx, sbX + 18, sbY + sbH * 0.5, Math.min(10, sbH * 0.25), home);
  ctx.font = `800 ${Math.round(topH * 0.26)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FAF4E6';
  ctx.fillText(home.code, sbX + 34, sbY + sbH * 0.52);

  // Score pill
  const scX = sbX + teamZoneW;
  ctx.fillStyle = '#FAF4E6';
  ctx.beginPath();
  ctx.roundRect(scX, sbY + 4, scoreBoxW, sbH - 8, 4);
  ctx.fill();
  ctx.font = `900 ${Math.round(topH * 0.42)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1B2430';
  ctx.fillText(`${state.score[0]} — ${state.score[1]}`, scX + scoreBoxW * 0.5, sbY + sbH * 0.53);

  // Away code + crest
  const awX = scX + scoreBoxW;
  ctx.font = `800 ${Math.round(topH * 0.26)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FAF4E6';
  ctx.fillText(away.code, awX + teamZoneW - 34, sbY + sbH * 0.52);
  drawClubCrest(ctx, awX + teamZoneW - 18, sbY + sbH * 0.5, Math.min(10, sbH * 0.25), away);

  // Clock block
  const clkX = sbX + sbW - clockBoxW + 4;
  ctx.fillStyle = state.phase === 'goalCelebration' ? '#F5B841' : '#2C3849';
  ctx.beginPath();
  ctx.roundRect(clkX, sbY + 4, clockBoxW - 8, sbH - 8, 4);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = state.phase === 'goalCelebration' ? '#1B2430' : '#F5B841';
  ctx.font = `900 ${Math.round(topH * 0.30)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillText(clock.text, clkX + (clockBoxW - 8) * 0.5, sbY + sbH * 0.36);
  ctx.fillStyle = state.phase === 'goalCelebration' ? '#1B2430' : '#D5D8DC';
  ctx.font = `700 ${Math.round(topH * 0.17)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillText(clock.halfLabel, clkX + (clockBoxW - 8) * 0.5, sbY + sbH * 0.72);

  // Live tactical state chip beside right of scoreboard
  const moveChipX = sbX + sbW + 14;
  if (state.moveChain.team === 0 && state.moveChain.count >= 1) {
    const label = state.moveChain.count >= 2 ? `MOVE ×${state.moveChain.count} · SHAPED` : `MOVE ×1`;
    ctx.fillStyle = state.moveChain.count >= 2 ? '#F5B841' : '#E5D8C1';
    ctx.strokeStyle = '#1B2430';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(moveChipX, sbY + 6, 136, sbH - 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 ${Math.round(topH * 0.22)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.fillStyle = '#1B2430';
    ctx.fillText(label, moveChipX + 68, sbY + sbH * 0.52);
  }

  // Right utility buttons (Sound M, Pause P)
  const btnW = 68;
  const btnH = sbH - 8;
  const pauseX = width - pad - btnW;
  const muteX = pauseX - btnW - 8;

  for (const [id, bx, label, active] of [
    ['toggleMute', muteX, state.muted ? 'MUTE [M]' : 'SOUND [M]', !state.muted],
    ['togglePause', pauseX, state.phase === 'paused' ? 'PLAY [P]' : 'PAUSE [P]', false],
  ]) {
    ctx.fillStyle = active ? '#E5D8C1' : '#FAF4E6';
    ctx.strokeStyle = '#1B2430';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, sbY + 4, btnW, btnH, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 ${Math.round(topH * 0.21)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.fillStyle = '#1B2430';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx + btnW * 0.5, sbY + sbH * 0.52);
    buttons.push({ id, x: bx, y: sbY + 4, w: btnW, h: btnH });
  }

  // === BOTTOM TELEMETRY, CAUSALITY TICKER & RADAR BAND ===
  ctx.fillStyle = '#F4EBDC';
  ctx.fillRect(0, botY, width, botH);
  ctx.fillStyle = '#1B2430';
  ctx.fillRect(0, botY, width, 2);

  const activePlayer = state.players.find((p) => p.id === state.controlledId) ?? state.players[5];
  const avgHomeStam = getAverageStaminaPct(state.players, 0);

  // Left: Active footballer + stamina bar + team legs %
  ctx.textAlign = 'left';
  ctx.font = `800 ${Math.round(botH * 0.25)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = '#1B2430';
  ctx.fillText(`#${activePlayer.num} ${activePlayer.name}`, pad, botY + botH * 0.30);

  const barW = Math.round(width * 0.13);
  const barY = botY + botH * 0.56;
  ctx.fillStyle = '#D4C5AA';
  ctx.fillRect(pad, barY, barW, 10);
  ctx.fillStyle = activePlayer.tiredFlag ? '#E86B2C' : '#2E7D47';
  ctx.fillRect(pad, barY, Math.round(barW * activePlayer.stamina), 10);
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(pad, barY, barW, 10);

  ctx.font = `700 ${Math.round(botH * 0.20)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = '#4B453C';
  ctx.fillText(`LEGS ${Math.round(activePlayer.stamina * 100)}% · SQUAD ${avgHomeStam}%`, pad + barW + 10, barY + 6);

  // Center: Live Causality Ticker & Concise Key Prompts
  const tickerCenterX = width * 0.52;
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(botH * 0.23)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = '#1B2430';
  ctx.fillText(state.diagnostics.ticker, tickerCenterX, botY + botH * 0.34);

  ctx.font = `700 ${Math.round(botH * 0.19)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = '#5B5347';
  ctx.fillText('WASD Move · SHIFT Sprint · SPACE Pass/Switch · E Thru/Press Trap · F/R-Click Rising Shot · Q Switch · R Rematch', tickerCenterX, botY + botH * 0.72);

  // Right: Mini-Pitch Tactical Radar (14 players + ball + move chain)
  const rW = Math.round(botH * 1.48);
  const rH = botH - 12;
  const rX = width - pad - rW;
  const rY = botY + 6;
  ctx.fillStyle = '#2F8046';
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(rX, rY, rW, rH, 3);
  ctx.fill();
  ctx.stroke();

  // Midfield line on radar
  ctx.strokeStyle = 'rgba(250, 244, 230, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rX + rW * 0.5, rY + 2);
  ctx.lineTo(rX + rW * 0.5, rY + rH - 2);
  ctx.stroke();

  const mapRX = (wx) => rX + ((wx + HALF_L) / (HALF_L * 2)) * (rW - 8) + 4;
  const mapRY = (wy) => rY + ((wy + HALF_W) / (HALF_W * 2)) * (rH - 8) + 4;

  for (const p of state.players) {
    ctx.fillStyle = p.team === 0 ? home.primary : away.primary;
    ctx.strokeStyle = p.id === state.controlledId ? '#F5B841' : '#1B2430';
    ctx.lineWidth = p.id === state.controlledId ? 1.5 : 0.8;
    ctx.beginPath();
    ctx.arc(mapRX(p.x), mapRY(p.y), 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.arc(mapRX(state.ball.x), mapRY(state.ball.y), 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return buttons;
}
