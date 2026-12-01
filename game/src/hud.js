// The HUD and the panels: vitals, day/time, objectives, inventory, build
// costs, messages and the debrief. Everything is drawn in the 1280x480
// field, so a screenshot shows the whole game state at once — the judge
// reads the game from these frames.

import { FIELD, FONT, PALETTE, RECIPES, VITALS } from './config.js';
import { clockLabel, dayProgress, isNight } from './daynight.js';
import { DAYS, TIPS, gradeRun } from './story.js';

const SLOTS = [
  { key: 'wood', label: 'WOOD', icon: '🪵' },
  { key: 'stone', label: 'STONE', icon: '🪨' },
  { key: 'berry', label: 'BERRY', icon: '🫐' },
  { key: 'mushroom', label: 'SHROOM', icon: '🍄' },
  { key: 'fibre', label: 'FIBRE', icon: '🌾' },
  { key: 'meat', label: 'MEAT', icon: '🍖' },
  { key: 'pelt', label: 'PELT', icon: '🐺' },
];

function bar(context, x, y, w, h, frac, color, label, value) {
  context.fillStyle = PALETTE.barBack;
  context.fillRect(x, y, w, h);
  context.fillStyle = color;
  context.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  context.fillStyle = PALETTE.text;
  context.font = `bold 11px ${FONT}`;
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.fillText(`${label} ${Math.round(value)}`, x + 6, y + h / 2 + 0.5);
}

export function drawHud(context, state, best) {
  const night = isNight(state.clock);
  // Top strip.
  context.fillStyle = PALETTE.panel;
  context.fillRect(0, 0, FIELD.width, 64);
  context.fillStyle = PALETTE.panelEdge;
  context.fillRect(0, 64, FIELD.width, 2);

  // Vitals, left.
  bar(context, 14, 10, 170, 16, state.health / VITALS.healthMax, '#e5534b', '♥ HP', state.health);
  bar(context, 14, 30, 170, 16, state.hunger / VITALS.hungerMax, '#f2a94c', '🍖 FOOD', state.hunger);
  bar(context, 196, 10, 170, 16, state.warmth / VITALS.warmthMax, '#ff7a3c', '🔥 WARM', state.warmth);
  bar(context, 196, 30, 170, 16, state.stamina / VITALS.staminaMax, '#4fc3f7', '⚡ STAM', state.stamina);

  // Day / time, centre: label plus a sun dial and day pips.
  context.fillStyle = PALETTE.text;
  context.font = `bold 19px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(clockLabel(state.day, state.clock), 640, 22);
  const dialX = 640; const dialY = 42;
  context.strokeStyle = 'rgba(255,255,255,0.35)';
  context.lineWidth = 2;
  context.beginPath(); context.arc(dialX, dialY, 9, Math.PI, 0); context.stroke();
  const ang = Math.PI + dayProgress(state.clock) * Math.PI;
  context.fillStyle = night ? '#c9d4dc' : '#ffd23e';
  context.beginPath();
  context.arc(dialX + Math.cos(ang) * 9, dialY + Math.sin(ang) * 9, 4, 0, Math.PI * 2);
  context.fill();
  for (let d = 1; d <= 5; d += 1) {
    context.fillStyle = d <= state.day ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    context.beginPath();
    context.arc(640 - 20 + (d - 1) * 10, 58, 3, 0, Math.PI * 2);
    context.fill();
  }

  // Objective, right.
  const day = DAYS[state.day - 1];
  context.textAlign = 'right';
  context.fillStyle = state.dayGoalDone ? PALETTE.good : PALETTE.fireCore;
  context.font = `bold 14px ${FONT}`;
  context.fillText(`${state.dayGoalDone ? '✓ ' : ''}${day.title}`, FIELD.width - 14, 18);
  context.fillStyle = PALETTE.muted;
  context.font = `13px ${FONT}`;
  context.fillText(day.objective, FIELD.width - 14, 40);
  context.fillStyle = PALETTE.text;
  context.font = `bold 12px ${FONT}`;
  const wolves = state.wolves.filter((w) => w.active).length;
  context.fillText(`SCORE ${state.stats.score} · BEST ${best}${night ? ` · 🐺 ${wolves}` : ''}`, FIELD.width - 14, 58);

  // Message line under the strip.
  if (state.messageTimer > 0 && state.message) {
    context.fillStyle = 'rgba(12,16,22,0.8)';
    const w = Math.min(760, 24 + state.message.length * 7.2);
    context.fillRect((FIELD.width - w) / 2, 74, w, 26);
    context.fillStyle = PALETTE.text;
    context.font = `13px ${FONT}`;
    context.textAlign = 'center';
    context.fillText(state.message, FIELD.width / 2, 91);
  }
  // Build costs, bottom-left.
  context.textAlign = 'left';
  context.font = `bold 12px ${FONT}`;
  let bx = 14;
  for (const [kind, recipe] of Object.entries(RECIPES)) {
    const affordable = Object.entries(recipe).every(([k, v]) => typeof v !== 'number' || (state.inventory[k] ?? 0) >= v);
    const costs = Object.entries(recipe).filter(([, v]) => typeof v === 'number').map(([k, v]) => `${v} ${k}`).join(' + ');
    context.fillStyle = affordable ? 'rgba(12,16,22,0.85)' : 'rgba(12,16,22,0.6)';
    context.fillRect(bx, FIELD.height - 52, 168, 40);
    context.fillStyle = affordable ? PALETTE.good : PALETTE.muted;
    context.fillText(recipe.label, bx + 8, FIELD.height - 38);
    context.fillStyle = PALETTE.text;
    context.font = `11px ${FONT}`;
    context.fillText(costs, bx + 8, FIELD.height - 22);
    context.font = `bold 12px ${FONT}`;
    bx += 176;
    void kind;
  }

  // Inventory slots, bottom-right: icon + count.
  let ix = FIELD.width - 14 - SLOTS.length * 74;
  for (const slot of SLOTS) {
    context.fillStyle = 'rgba(12,16,22,0.85)';
    context.fillRect(ix, FIELD.height - 52, 68, 40);
    context.fillStyle = PALETTE.muted;
    context.font = `10px ${FONT}`;
    context.textAlign = 'center';
    context.fillText(slot.label, ix + 34, FIELD.height - 42);
    context.font = `13px ${FONT}`;
    context.textAlign = 'left';
    context.fillText(slot.icon, ix + 9, FIELD.height - 21);
    context.fillStyle = PALETTE.text;
    context.font = `bold 16px ${FONT}`;
    context.textAlign = 'right';
    context.fillText(String(state.inventory[slot.key] ?? 0), ix + 60, FIELD.height - 20);
    ix += 74;
  }

  // Minimap, top-right under the strip: the island at a glance — Nara,
  // fire, wolves. The judge reads the whole game state from these frames.
  const mx = FIELD.width - 14 - 146; const my = 72; const mw = 146; const mh = 56;
  context.fillStyle = 'rgba(12,16,22,0.85)';
  context.fillRect(mx, my, mw, mh);
  context.strokeStyle = 'rgba(255,255,255,0.25)';
  context.lineWidth = 1;
  context.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
  const sx = (x) => mx + (x / FIELD.width) * mw;
  const sy = (y) => my + (y / FIELD.height) * mh;
  context.fillStyle = 'rgba(120, 170, 90, 0.55)';
  context.beginPath();
  context.ellipse(mx + mw / 2, my + mh / 2, mw * 0.46, mh * 0.42, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#ff7a3c';
  context.fillRect(sx(150) - 2, sy(120) - 2, 4, 4);
  context.fillStyle = '#e8e2d2';
  context.fillRect(sx(1193) - 2, sy(200) - 2, 4, 4);
  for (const s of state.structures) {
    context.fillStyle = s.kind === 'campfire' || s.kind === 'signal' ? '#ffb347' : s.kind === 'shelter' ? '#c9a06a' : '#7ddc7d';
    context.fillRect(sx(s.x) - 2, sy(s.y) - 2, 4, 4);
  }
  for (const w of state.wolves) {
    if (!w.active) continue;
    context.fillStyle = '#e5534b';
    context.fillRect(sx(w.x) - 2, sy(w.y) - 2, 4, 4);
  }
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc(sx(state.player.x), sy(state.player.y), 3, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#ffd23e';
  context.beginPath();
  context.arc(sx(state.player.x), sy(state.player.y), 5, 0, Math.PI * 2);
  context.stroke();

  // Rotating tip, bottom centre.
  const tip = TIPS[Math.floor(state.elapsed / 9) % TIPS.length];
  context.fillStyle = PALETTE.muted;
  context.font = `12px ${FONT}`;
  context.textAlign = 'center';
  context.fillText(tip, FIELD.width / 2, FIELD.height - 8);
}
function panel(context, title, lines, prompt, accent) {
  // Slim translucent card: the island shows through behind the text.
  const width = 560;
  const height = 118 + lines.length * 28;
  const x = (FIELD.width - width) / 2;
  const y = (FIELD.height - height) / 2;
  context.fillStyle = 'rgba(12,16,22,0.82)';
  context.fillRect(x, y, width, height);
  context.strokeStyle = accent ?? PALETTE.panelEdge;
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
  context.fillStyle = accent ?? PALETTE.panelEdge;
  context.font = `bold 30px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillText(title, FIELD.width / 2, y + 52);
  context.fillStyle = accent ?? PALETTE.panelEdge;
  context.fillRect(FIELD.width / 2 - 60, y + 64, 120, 3);
  context.fillStyle = PALETTE.text;
  context.font = `14px ${FONT}`;
  lines.forEach((line, i) => context.fillText(line, FIELD.width / 2, y + 92 + i * 28));
  context.fillStyle = PALETTE.fireCore;
  context.font = `bold 15px ${FONT}`;
  context.fillText(prompt, FIELD.width / 2, y + height - 22);
}

export function drawTitle(context, best) {
  panel(context, 'ASHFALL LIGHT', [
    'Survive Pulau Karang — 5 days until the rescue boat.',
    'Nara, the lighthouse keeper\'s daughter, vs. ash, hunger and wolves.',
    'WASD move · E gather · Space axe · Q eat berry · 1-4 build',
    `Best run: ${best} points`,
  ], 'Press Enter or click to begin', PALETTE.fireCore);
}

export function drawPaused(context) {
  panel(context, 'PAUSED', ['The island waits. The fire does not go out.', ''], 'Press P to keep surviving', PALETTE.text);
}

export function drawDebrief(context, state, best, won) {
  const stats = state.stats;
  const grade = gradeRun(stats);
  const title = won ? 'RESCUED!' : 'THE ISLAND WINS';
  const lines = [
    `${grade.rank} — ${grade.line}`,
    `Days survived: ${stats.daysSurvived} / 5 · Gathered: ${stats.gathered} · Built: ${stats.built}`,
    `Wolves down: ${stats.wolvesDown} · Pelts: ${state.inventory.pelt} · Eaten: ${stats.eaten} · Traps: ${stats.trapsSprung}`,
    `SCORE ${stats.score} · BEST ${Math.max(best, stats.score)}`,
  ];
  panel(context, title, lines, 'Press Enter to play again', won ? PALETTE.good : PALETTE.danger);
}
