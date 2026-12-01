// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x480 island is scaled to fit the window and centred. Flat shapes
// with a strong silhouette — trees, rocks, fire glow, wolves with red eyes —
// so the game reads at a glance in a 1280x480 screenshot.

import { FIELD, FONT, PALETTE } from './config.js';
import { daylightFactor, isNight } from './daynight.js';
import { drawAsh } from './ash.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = baseline ?? 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function drawTerrain(state, light) {
    const night = isNight(state.clock);
    // Sea around the island, sand rim, grass middle, ash near the volcano.
    context.fillStyle = night ? PALETTE.seaNight : PALETTE.sea;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = night ? '#2a2f33' : PALETTE.sand;
    context.beginPath();
    context.ellipse(640, 260, 620, 210, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = night ? PALETTE.grassNight : PALETTE.grassDay;
    context.beginPath();
    context.ellipse(640, 260, 585, 185, 0, 0, Math.PI * 2);
    context.fill();
    // Ash field at the volcano's foot, top-left.
    context.fillStyle = night ? '#33302c' : PALETTE.ash;
    context.beginPath();
    context.ellipse(150, 130, 170, 70, 0.3, 0, Math.PI * 2);
    context.fill();
    // Volcano cone, top-left, smoking.
    context.fillStyle = night ? '#241f1e' : '#5a4638';
    context.beginPath();
    context.moveTo(60, 170); context.lineTo(150, 70); context.lineTo(240, 170); context.closePath();
    context.fill();
    context.fillStyle = night ? '#3a2a22' : '#ff7a3c';
    context.beginPath();
    context.moveTo(132, 92); context.lineTo(150, 70); context.lineTo(168, 92); context.lineTo(158, 100); context.lineTo(142, 100); context.closePath();
    context.fill();
    // Smoke puffs, drifting with the elapsed time.
    context.fillStyle = 'rgba(200, 195, 185, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const t = (state.elapsed * 0.12 + i * 0.33) % 1;
      circle(150 + t * 40, 66 - t * 34, 7 + t * 9, 'rgba(200, 195, 185, 0.45)');
    }
    // Lighthouse at the cape, right edge — Nara's home.
    context.fillStyle = '#e8e2d2';
    context.fillRect(1180, 150, 26, 110);
    context.fillStyle = '#c94f3d';
    context.fillRect(1180, 175, 26, 14);
    context.fillRect(1180, 215, 26, 14);
    context.fillStyle = '#2b2b2b';
    context.fillRect(1176, 138, 34, 14);
    if (night) {
      context.fillStyle = 'rgba(255, 230, 120, 0.25)';
      context.beginPath();
      context.moveTo(1193, 145); context.lineTo(1050, 110); context.lineTo(1050, 180); context.closePath();
      context.fill();
    }
    circle(1193, 145, 6, night ? '#ffe678' : '#8a7f5a');
    // Sun / moon dial position is drawn by the HUD; here only the light.
    void light;
  }

  function drawNode(node, elapsed) {
    if (!node.active) return;
    const sway = Math.sin(elapsed * 1.4 + node.sway) * 2;
    if (node.kind === 'tree') {
      context.fillStyle = '#6a4a2a';
      context.fillRect(node.x - 3, node.y - 2, 6, 22);
      circle(node.x + sway, node.y - 16, 20, PALETTE.tree);
      circle(node.x + sway - 10, node.y - 6, 13, PALETTE.treeTop);
      circle(node.x + sway + 10, node.y - 6, 13, PALETTE.treeTop);
    } else if (node.kind === 'rock') {
      context.fillStyle = PALETTE.rock;
      context.beginPath();
      context.moveTo(node.x - 18, node.y + 10); context.lineTo(node.x - 8, node.y - 12); context.lineTo(node.x + 10, node.y - 12); context.lineTo(node.x + 18, node.y + 10); context.closePath();
      context.fill();
      context.fillStyle = PALETTE.rockLight;
      context.beginPath();
      context.moveTo(node.x - 8, node.y - 12); context.lineTo(node.x + 2, node.y - 12); context.lineTo(node.x - 2, node.y + 2); context.closePath();
      context.fill();
    } else if (node.kind === 'bush') {
      circle(node.x - 8, node.y, 11, '#3a6b32');
      circle(node.x + 8, node.y, 11, '#3a6b32');
      circle(node.x, node.y - 8, 11, '#4a8a3e');
      circle(node.x - 6, node.y - 6, 4, PALETTE.berry);
      circle(node.x + 7, node.y - 3, 4, PALETTE.berry);
      circle(node.x + 1, node.y + 3, 4, PALETTE.berry);
    } else if (node.kind === 'mushroom') {
      for (const [dx, dy, r] of [[-8, 4, 7], [6, 6, 6], [0, -2, 8]]) {
        context.fillStyle = '#d8cbb2';
        context.fillRect(node.x + dx - 2, node.y + dy, 4, 8);
        context.fillStyle = PALETTE.mushroom;
        context.beginPath(); context.arc(node.x + dx, node.y + dy, r, Math.PI, 0); context.fill();
        circle(node.x + dx - 2, node.y + dy - 3, 1.5, '#c94f3d');
        circle(node.x + dx + 3, node.y + dy - 4, 1.5, '#c94f3d');
      }
    } else if (node.kind === 'fibre') {
      context.strokeStyle = PALETTE.fibre;
      context.lineWidth = 2;
      for (let i = -2; i <= 2; i += 1) {
        context.beginPath();
        context.moveTo(node.x + i * 6, node.y + 8);
        context.quadraticCurveTo(node.x + i * 6 + sway, node.y - 6, node.x + i * 7 + sway * 1.4, node.y - 14);
        context.stroke();
      }
    }
    // Hits left: small ticks under a damaged node.
    if (node.hits < node.maxHits) {
      context.fillStyle = 'rgba(0,0,0,0.5)';
      context.fillRect(node.x - 12, node.y + 16, 24, 4);
      context.fillStyle = PALETTE.fireCore;
      context.fillRect(node.x - 12, node.y + 16, 24 * (node.hits / node.maxHits), 4);
    }
  }

  function drawStructure(s, elapsed) {
    if (s.kind === 'campfire' || s.kind === 'signal') {
      const big = s.kind === 'signal';
      const flicker = Math.sin(elapsed * 9 + s.x) * 3;
      const glow = context.createRadialGradient(s.x, s.y, 4, s.x, s.y, big ? 120 : 78);
      glow.addColorStop(0, 'rgba(255, 170, 50, 0.55)');
      glow.addColorStop(1, 'rgba(255, 170, 50, 0)');
      context.fillStyle = glow;
      context.beginPath(); context.arc(s.x, s.y, big ? 120 : 78, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#6a4a2a';
      context.beginPath(); context.ellipse(s.x, s.y + 8, big ? 26 : 20, 7, 0, 0, Math.PI * 2); context.fill();
      context.fillStyle = PALETTE.fire;
      context.beginPath();
      context.moveTo(s.x - (big ? 14 : 10), s.y + 8);
      context.quadraticCurveTo(s.x - (big ? 16 : 12) + flicker, s.y - (big ? 26 : 18), s.x, s.y - (big ? 34 : 24) + flicker * 0.4);
      context.quadraticCurveTo(s.x + (big ? 16 : 12) + flicker, s.y - (big ? 26 : 18), s.x + (big ? 14 : 10), s.y + 8);
      context.fill();
      context.fillStyle = PALETTE.fireCore;
      context.beginPath(); context.ellipse(s.x, s.y + 2, big ? 7 : 5, big ? 12 : 9, 0, 0, Math.PI * 2); context.fill();
      if (big) text('SIGNAL', s.x, s.y - 44, 13, PALETTE.fireCore, 'center');
    } else if (s.kind === 'shelter') {
      context.fillStyle = PALETTE.shelter;
      context.beginPath();
      context.moveTo(s.x - 34, s.y + 14); context.lineTo(s.x, s.y - 26); context.lineTo(s.x + 34, s.y + 14); context.closePath();
      context.fill();
      context.fillStyle = '#5a4026';
      context.fillRect(s.x - 6, s.y - 4, 12, 18);
      context.strokeStyle = '#3a2a18'; context.lineWidth = 2;
      context.beginPath(); context.moveTo(s.x - 20, s.y + 2); context.lineTo(s.x + 20, s.y + 2); context.stroke();
    } else if (s.kind === 'trap') {
      context.strokeStyle = s.sprung ? '#7ddc7d' : '#d8cbb2';
      context.lineWidth = 2;
      context.beginPath(); context.arc(s.x, s.y, 14, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.moveTo(s.x - 14, s.y); context.lineTo(s.x + 14, s.y); context.stroke();
      context.beginPath(); context.moveTo(s.x, s.y - 14); context.lineTo(s.x, s.y + 14); context.stroke();
      if (s.sprung) text('+MEAT', s.x, s.y - 20, 11, PALETTE.good, 'center');
    }
  }

  function drawWolf(wolf) {
    const flash = wolf.flash > 0;
    context.fillStyle = flash ? '#c9c9d4' : PALETTE.wolf;
    context.beginPath(); context.ellipse(wolf.x, wolf.y, 26, 15, 0, 0, Math.PI * 2); context.fill();
    const hx = wolf.x + Math.cos(wolf.angle) * 24;
    const hy = wolf.y + Math.sin(wolf.angle) * 13;
    circle(hx, hy, 12, flash ? '#c9c9d4' : PALETTE.wolf);
    // Ears.
    context.beginPath();
    context.moveTo(hx - 6, hy - 7); context.lineTo(hx - 2, hy - 16); context.lineTo(hx + 2, hy - 7); context.closePath();
    context.fill();
    // Red eyes.
    circle(hx + Math.cos(wolf.angle) * 5 - 3, hy - 2, 2.2, PALETTE.wolfEye);
    circle(hx + Math.cos(wolf.angle) * 5 + 3, hy - 2, 2.2, PALETTE.wolfEye);
    // Health pips.
    for (let i = 0; i < 3; i += 1) {
      context.fillStyle = i < wolf.health ? PALETTE.danger : 'rgba(0,0,0,0.4)';
      context.fillRect(wolf.x - 14 + i * 10, wolf.y - 29, 8, 4);
    }
  }

  function drawPlayer(state) {
    const p = state.player;
    const bob = p.moving ? Math.sin(state.elapsed * 12) * 1.5 : 0;
    // Gather ring while chopping/mining.
    if (p.gatherTarget) {
      context.strokeStyle = PALETTE.fireCore;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(p.x, p.y, 22, -Math.PI / 2, -Math.PI / 2 + (p.gatherProgress / 0.55) * Math.PI * 2);
      context.stroke();
    }
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.beginPath(); context.ellipse(p.x, p.y + 12, 13, 5, 0, 0, Math.PI * 2); context.fill();
    // Body: orange coat, yellow hat — Nara reads at any distance.
    circle(p.x, p.y + bob, 13, PALETTE.playerCoat);
    circle(p.x, p.y - 8 + bob, 8, '#e8b98a');
    context.fillStyle = PALETTE.player;
    context.beginPath(); context.arc(p.x, p.y - 10 + bob, 9, Math.PI, 0); context.fill();
    context.fillRect(p.x - 9, p.y - 11 + bob, 18, 3);
    // Axe, swung in the facing direction.
    const swingAngle = p.swing > 0 ? p.facing + Math.sin((0.22 - p.swing) / 0.22 * Math.PI) * 1.1 : p.facing;
    const ax = p.x + Math.cos(swingAngle) * 18;
    const ay = p.y + Math.sin(swingAngle) * 14 + bob;
    context.strokeStyle = '#8a6a42'; context.lineWidth = 3;
    context.beginPath(); context.moveTo(p.x, p.y + bob); context.lineTo(ax, ay); context.stroke();
    context.fillStyle = '#c9d4dc';
    context.beginPath(); context.arc(ax, ay, 5, 0, Math.PI * 2); context.fill();
  }

  function drawNight(state) {
    const light = daylightFactor(state.clock);
    if (light > 0.9) return;
    const alpha = clamp((0.95 - light) * 0.85, 0, 0.52);
    context.fillStyle = `rgba(8, 14, 30, ${alpha})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Firelight cuts holes in the dark.
    for (const s of state.structures) {
      if (s.kind !== 'campfire' && s.kind !== 'signal') continue;
      const r = s.kind === 'signal' ? 170 : 125;
      const g = context.createRadialGradient(s.x, s.y, 6, s.x, s.y, r);
      g.addColorStop(0, 'rgba(255, 190, 80, 0.35)');
      g.addColorStop(1, 'rgba(255, 190, 80, 0)');
      context.fillStyle = g;
      context.beginPath(); context.arc(s.x, s.y, r, 0, Math.PI * 2); context.fill();
    }
  }

  /** Paint one frame of the island, without HUD or panels. */
  function drawWorld(state) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const light = daylightFactor(state.clock);
    drawTerrain(state, light);
    for (const s of state.structures) drawStructure(s, state.elapsed);
    for (const node of state.nodes) drawNode(node, state.elapsed);
    for (const wolf of state.wolves) if (wolf.active) drawWolf(wolf);
    drawPlayer(state);
    drawNight(state);
    drawAsh(context, state.elapsed);
  }

  resize();
  window.addEventListener('resize', resize);
  return { drawWorld, text, circle, resize, context, view: () => view };
      }
