/**
 * Editorial Matchday Programme screens: Pre-Match Menu, Pause Modal, Half-Time, and Full-Time Report.
 */
import { CLUB_BOOK } from '../config/clubBook.js';
import { WEATHER_ORDER, WEATHER_PLATES } from '../config/weatherPlates.js';
import { HALF_L, HALF_W } from '../config/pitchDimensions.js';
import { computeManOfTheMatch, getAverageStaminaPct, getTeamPossessionPct } from '../match/matchStats.js';

function drawPaperCard(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 26, 34, 0.45)';
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 8, w, h, 8);
  ctx.fill();

  ctx.fillStyle = '#F4EBDC';
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawActionButton(ctx, buttons, id, x, y, w, h, label, primary = false) {
  ctx.save();
  ctx.fillStyle = primary ? '#D63228' : '#FAF4E6';
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 ${Math.max(12, Math.round(h * 0.38))}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = primary ? '#FAF4E6' : '#1B2430';
  ctx.fillText(label, x + w * 0.5, y + h * 0.52);
  ctx.restore();
  buttons.push({ id, x, y, w, h });
}

export function renderMatchOverlayScreen(ctx, width, height, state) {
  const buttons = [];
  if (state.phase === 'menu') return renderMenuScreen(ctx, width, height, state, buttons);
  if (state.phase === 'paused') return renderPauseScreen(ctx, width, height, state, buttons);
  if (state.phase === 'halftime') return renderHalfTimeScreen(ctx, width, height, state, buttons);
  if (state.phase === 'fulltime') return renderFullTimeScreen(ctx, width, height, state, buttons);
  return buttons;
}

function renderMenuScreen(ctx, width, height, state, buttons) {
  const cw = Math.min(680, width - 80);
  const ch = Math.min(430, height - 150);
  const cx = Math.round((width - cw) * 0.5);
  const cy = Math.round((height - ch) * 0.5);

  drawPaperCard(ctx, cx, cy, cw, ch);
  ctx.save();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#D63228';
  ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('MATCHDAY PROGRAMME · BRAMBLEGATE GROUND', cx + cw * 0.5, cy + 28);

  ctx.fillStyle = '#1B2430';
  ctx.font = '900 38px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('CHALKLINE', cx + cw * 0.5, cy + 68);

  ctx.fillStyle = '#4B453C';
  ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('Shape the move · Trap the press · Rise into the roof', cx + cw * 0.5, cy + 94);

  // Fixture Strip
  const home = state.clubs[0];
  const away = state.clubs[1];
  const boxY = cy + 114;
  ctx.fillStyle = '#E8DEC9';
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx + 28, boxY, cw - 56, 76, 6);
  ctx.fill();
  ctx.stroke();

  // Home & Away crests inside fixture strip
  ctx.fillStyle = home.primary;
  ctx.beginPath();
  ctx.arc(cx + 66, boxY + 38, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = home.secondary;
  ctx.beginPath();
  ctx.arc(cx + 66, boxY + 38, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = away.primary;
  ctx.beginPath();
  ctx.arc(cx + cw - 66, boxY + 38, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = away.secondary;
  ctx.beginPath();
  ctx.arc(cx + cw - 66, boxY + 38, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '900 20px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = home.primary;
  ctx.textAlign = 'right';
  ctx.fillText(home.name, cx + cw * 0.43, boxY + 42);

  ctx.fillStyle = '#1B2430';
  ctx.textAlign = 'center';
  ctx.fillText('VS', cx + cw * 0.5, boxY + 42);

  ctx.fillStyle = away.primary;
  ctx.textAlign = 'left';
  ctx.fillText(away.name, cx + cw * 0.57, boxY + 42);

  // Kit/Weather/Difficulty cycle buttons
  const weatherLabel = WEATHER_PLATES[state.weatherId]?.label ?? 'Afternoon Sun';
  const rowY = boxY + 92;
  const colW = (cw - 84) / 3;
  drawActionButton(ctx, buttons, 'cycleHome', cx + 28, rowY, colW, 38, `HOME: ${home.code} ↻`, false);
  drawActionButton(ctx, buttons, 'cycleAway', cx + 42 + colW, rowY, colW, 38, `AWAY: ${away.code} ↻`, false);
  drawActionButton(ctx, buttons, 'cycleWeather', cx + 56 + colW * 2, rowY, colW, 38, `${weatherLabel} ↻`, false);

  const rowY2 = rowY + 50;
  drawActionButton(ctx, buttons, 'cycleDiff', cx + 28, rowY2, (cw - 70) * 0.5, 36, `AI TIER: ${state.difficulty.toUpperCase()} ↻`, false);
  drawActionButton(ctx, buttons, 'cycleFormation', cx + 42 + (cw - 70) * 0.5, rowY2, (cw - 70) * 0.5, 36, `SHAPE: ${state.formations[0]} ↻`, false);

  // Concise visual controls line
  ctx.textAlign = 'center';
  ctx.fillStyle = '#333C48';
  ctx.font = '700 12px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('WASD Move · SHIFT Sprint · SPACE Pass · E Press Trap / Through · F or Right-Click Rising Shot / Tackle', cx + cw * 0.5, rowY2 + 60);

  // Primary KICK OFF button
  drawActionButton(ctx, buttons, 'kickoff', cx + cw * 0.5 - 125, cy + ch - 62, 250, 44, 'KICK OFF MATCH [ENTER]', true);

  ctx.restore();
  return buttons;
}

function renderPauseScreen(ctx, width, height, state, buttons) {
  const cw = 440;
  const ch = 290;
  const cx = Math.round((width - cw) * 0.5);
  const cy = Math.round((height - ch) * 0.5);
  drawPaperCard(ctx, cx, cy, cw, ch);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1B2430';
  ctx.font = '900 26px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('MATCH PAUSED', cx + cw * 0.5, cy + 44);

  ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#4B453C';
  ctx.fillText('WASD / Arrows: Move & Aim   ·   Shift: Sprint', cx + cw * 0.5, cy + 82);
  ctx.fillText('Space / Left-Click: Pass (on ball) or Switch (off ball)', cx + cw * 0.5, cy + 104);
  ctx.fillText('E: Curved Through-Ball (on ball) or 2-Man Press Trap (off)', cx + cw * 0.5, cy + 126);
  ctx.fillText('F / Right-Click: Hold Rising Shot (on) or Tackle (off)', cx + cw * 0.5, cy + 148);

  drawActionButton(ctx, buttons, 'resume', cx + 32, cy + 178, cw - 64, 42, 'RESUME MATCH [P]', true);
  drawActionButton(ctx, buttons, 'rematch', cx + 32, cy + 230, (cw - 76) * 0.5, 38, 'RESTART [R]', false);
  drawActionButton(ctx, buttons, 'toMenu', cx + 44 + (cw - 76) * 0.5, cy + 230, (cw - 76) * 0.5, 38, 'CLUB SELECT', false);
  ctx.restore();
  return buttons;
}

function renderHalfTimeScreen(ctx, width, height, state, buttons) {
  const cw = 520;
  const ch = 280;
  const cx = Math.round((width - cw) * 0.5);
  const cy = Math.round((height - ch) * 0.5);
  drawPaperCard(ctx, cx, cy, cw, ch);

  const poss = getTeamPossessionPct(state.stats);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#D63228';
  ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('INTERVAL NOTES · 45:00', cx + cw * 0.5, cy + 30);

  ctx.fillStyle = '#1B2430';
  ctx.font = '900 28px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`${state.clubs[0].code}  ${state.score[0]} — ${state.score[1]}  ${state.clubs[1].code}`, cx + cw * 0.5, cy + 68);

  ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#4B453C';
  ctx.fillText(`Possession ${poss[0]}% – ${poss[1]}%  ·  Shots ${state.stats.shots[0]} – ${state.stats.shots[1]}  ·  Traps Won ${state.stats.pressTrapsWon[0]} – ${state.stats.pressTrapsWon[1]}`, cx + cw * 0.5, cy + 104);
  ctx.fillText(`Average Squad Legs: ${getAverageStaminaPct(state.players, 0)}% vs ${getAverageStaminaPct(state.players, 1)}% (+35% Interval Recovery)`, cx + cw * 0.5, cy + 128);

  drawActionButton(ctx, buttons, 'cycleFormation', cx + 56, cy + 154, cw - 112, 36, `TEAM SHAPE: ${state.formations[0]} [1-3] ↻`, false);
  drawActionButton(ctx, buttons, 'secondHalf', cx + 56, cy + 204, cw - 112, 44, 'START SECOND HALF [ENTER]', true);
  ctx.restore();
  return buttons;
}

function renderFullTimeScreen(ctx, width, height, state, buttons) {
  const cw = Math.min(760, width - 80);
  const ch = Math.min(480, height - 132);
  const cx = Math.round((width - cw) * 0.5);
  const cy = Math.round((height - ch) * 0.5);
  drawPaperCard(ctx, cx, cy, cw, ch);

  const home = state.clubs[0];
  const away = state.clubs[1];
  const poss = getTeamPossessionPct(state.stats);
  const motm = computeManOfTheMatch(state);

  ctx.save();

  // Header ribbon
  ctx.fillStyle = '#1B2430';
  ctx.fillRect(cx + 2, cy + 2, cw - 4, 40);
  ctx.fillStyle = '#F5B841';
  ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FULL TIME · 90:00 · OFFICIAL MATCHDAY REPORT', cx + 22, cy + 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FAF4E6';
  ctx.fillText('BRAMBLEGATE GROUND', cx + cw - 22, cy + 26);

  // Scoreline Banner
  const winnerLabel =
    state.score[0] > state.score[1]
      ? `${home.name} VICTORY`
      : state.score[1] > state.score[0]
        ? `${away.name} VICTORY`
        : 'HONOURS EVEN · DRAW';

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1B2430';
  ctx.font = '900 30px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`${home.name}  ${state.score[0]} — ${state.score[1]}  ${away.name}`, cx + cw * 0.5, cy + 78);

  ctx.fillStyle = '#D63228';
  ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(winnerLabel, cx + cw * 0.5, cy + 102);

  // Left Column: 6 Head-to-Head Stat Bars + Goal Scorers
  const leftX = cx + 28;
  const leftW = Math.round(cw * 0.50);
  const statsY = cy + 124;
  const rows = [
    ['POSSESSION', `${poss[0]}%`, `${poss[1]}%`, poss[0], poss[1]],
    ['SHAPED MOVES (×2+)', `${state.stats.shapedMoves[0]}`, `${state.stats.shapedMoves[1]}`, state.stats.shapedMoves[0], state.stats.shapedMoves[1]],
    ['PRESS TRAPS WON', `${state.stats.pressTrapsWon[0]}`, `${state.stats.pressTrapsWon[1]}`, state.stats.pressTrapsWon[0], state.stats.pressTrapsWon[1]],
    ['SHOTS (ON TARGET)', `${state.stats.shots[0]} (${state.stats.shotsOnTarget[0]})`, `${state.stats.shots[1]} (${state.stats.shotsOnTarget[1]})`, state.stats.shots[0], state.stats.shots[1]],
    ['PASSES COMPLETED', `${state.stats.passesCompleted[0]}/${state.stats.passesAttempted[0]}`, `${state.stats.passesCompleted[1]}/${state.stats.passesAttempted[1]}`, state.stats.passesCompleted[0], state.stats.passesCompleted[1]],
    ['AVG SQUAD LEGS', `${getAverageStaminaPct(state.players, 0)}%`, `${getAverageStaminaPct(state.players, 1)}%`, getAverageStaminaPct(state.players, 0), getAverageStaminaPct(state.players, 1)],
  ];

  rows.forEach(([label, lVal, rVal, lNum, rNum], idx) => {
    const ry = statsY + idx * 34;
    ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = home.primary;
    ctx.fillText(lVal, leftX, ry);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1B2430';
    ctx.fillText(label, leftX + leftW * 0.5, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = away.primary;
    ctx.fillText(rVal, leftX + leftW, ry);

    const sum = Math.max(1, lNum + rNum);
    const barY = ry + 8;
    ctx.fillStyle = away.primary;
    ctx.fillRect(leftX, barY, leftW, 6);
    ctx.fillStyle = home.primary;
    ctx.fillRect(leftX, barY, Math.round(leftW * (lNum / sum)), 6);
  });

  // Goalscorers two-line summary strictly clipped inside leftW
  const goalY = statsY + rows.length * 34 + 10;
  ctx.textAlign = 'left';
  ctx.font = '800 10.5px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#1B2430';
  if (state.stats.goals.length === 0) {
    ctx.fillText('GOALS: Defensive stalemate — zero goals conceded', leftX, goalY);
  } else {
    const items = state.stats.goals.slice(-4).map((g) => `${g.minute}' ${g.scorerName} (${g.clubCode})`);
    const line1 = 'GOALS: ' + items.slice(0, 2).join(' · ');
    const line2 = items.slice(2).join(' · ');
    ctx.fillText(line1, leftX, goalY);
    if (line2) {
      ctx.fillStyle = '#4B453C';
      ctx.fillText(line2, leftX, goalY + 15);
    }
  }

  // Right Column: Shot Map & Passing Chalk Diagram + Man of the Match
  const rightX = cx + leftW + 52;
  const rightW = cw - leftW - 80;
  const mapH = Math.round(rightW * 0.62);

  ctx.fillStyle = '#2F8046';
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rightX, statsY, rightW, mapH, 4);
  ctx.fill();
  ctx.stroke();

  // Mini pitch chalk lines
  ctx.strokeStyle = 'rgba(250, 244, 230, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(rightX + 8, statsY + 8, rightW - 16, mapH - 16);
  ctx.beginPath();
  ctx.moveTo(rightX + rightW * 0.5, statsY + 8);
  ctx.lineTo(rightX + rightW * 0.5, statsY + mapH - 8);
  ctx.stroke();

  const mx = (wx) => rightX + 8 + ((wx + HALF_L) / (HALF_L * 2)) * (rightW - 16);
  const my = (wy) => statsY + 8 + ((wy + HALF_W) / (HALF_W * 2)) * (mapH - 16);

  // Pass network trace
  for (const seg of state.stats.passNetwork.slice(-16)) {
    ctx.strokeStyle = seg.team === 0 ? 'rgba(245, 212, 112, 0.55)' : 'rgba(166, 220, 240, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(mx(seg.x1), my(seg.y1));
    ctx.lineTo(mx(seg.x2), my(seg.y2));
    ctx.stroke();
  }
  // Shot arrows
  for (const sh of state.stats.shotMap) {
    ctx.strokeStyle = sh.goal ? '#F5B841' : sh.team === 0 ? '#FAF4E6' : '#A6DCF0';
    ctx.lineWidth = sh.goal ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(mx(sh.x), my(sh.y));
    ctx.lineTo(mx(sh.endX), my(sh.endY));
    ctx.stroke();
    ctx.fillStyle = sh.goal ? '#F5B841' : '#1B2430';
    ctx.beginPath();
    ctx.arc(mx(sh.x), my(sh.y), sh.goal ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#4B453C';
  ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('SHOT MAP & PASSING CHALK NETWORK', rightX + rightW * 0.5, statsY + mapH + 14);

  // Man of the Match Medallion
  const motmY = statsY + mapH + 26;
  ctx.fillStyle = '#E8DEC9';
  ctx.strokeStyle = '#1B2430';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(rightX, motmY, rightW, 56, 5);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#D63228';
  ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('MAN OF THE MATCH', rightX + 12, motmY + 18);
  ctx.fillStyle = '#1B2430';
  ctx.font = '900 14px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`#${motm.num} ${motm.name} (${state.clubs[motm.team].code})`, rightX + 12, motmY + 39);

  // Bottom CTA buttons
  drawActionButton(ctx, buttons, 'rematch', cx + cw * 0.5 - 210, cy + ch - 58, 200, 42, 'PLAY REMATCH [R]', true);
  drawActionButton(ctx, buttons, 'toMenu', cx + cw * 0.5 + 10, cy + ch - 58, 200, 42, 'CLUB SELECT', false);

  ctx.restore();
  return buttons;
}

export function cycleOption(state, actionId) {
  if (actionId === 'cycleHome') {
    const idx = CLUB_BOOK.findIndex((c) => c.id === state.clubs[0].id);
    const next = CLUB_BOOK[(idx + 1) % CLUB_BOOK.length];
    state.clubs[0] = next.id === state.clubs[1].id ? CLUB_BOOK[(idx + 2) % CLUB_BOOK.length] : next;
  } else if (actionId === 'cycleAway') {
    const idx = CLUB_BOOK.findIndex((c) => c.id === state.clubs[1].id);
    const next = CLUB_BOOK[(idx + 1) % CLUB_BOOK.length];
    state.clubs[1] = next.id === state.clubs[0].id ? CLUB_BOOK[(idx + 2) % CLUB_BOOK.length] : next;
  } else if (actionId === 'cycleWeather') {
    const idx = WEATHER_ORDER.indexOf(state.weatherId);
    state.weatherId = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
  } else if (actionId === 'cycleDiff') {
    const tiers = ['club', 'league', 'cup'];
    state.difficulty = tiers[(tiers.indexOf(state.difficulty) + 1) % tiers.length];
  }
}
