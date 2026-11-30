// The ash wolves: where they spawn, how they hunt, and what they drop.
// Wolves only come at night, from the island's edges, in a pack sized to the
// day. They chase the player, bite on a cooldown, and die to three axe hits,
// dropping a pelt the player can count on the debrief screen.

import { FIELD, WOLF } from './config.js';

export function createWolves(random) {
  const pack = [];
  for (let i = 0; i < 8; i += 1) {
    pack.push({ active: false, x: 0, y: 0, health: WOLF.health, cooldown: 0, flash: 0, angle: 0 });
  }

  function freeWolf() {
    for (const wolf of pack) if (!wolf.active) return wolf;
    return null;
  }

  /** Spawn `count` wolves at the island's edges. */
  function spawn(count) {
    let made = 0;
    for (let i = 0; i < count; i += 1) {
      const wolf = freeWolf();
      if (wolf === null) break;
      const edge = Math.floor(random() * 4);
      wolf.x = edge === 0 ? 20 : edge === 1 ? FIELD.width - 20 : 40 + random() * (FIELD.width - 80);
      wolf.y = edge === 2 ? 60 : edge === 3 ? FIELD.height - 30 : 60 + random() * (FIELD.height - 120);
      wolf.health = WOLF.health;
      wolf.cooldown = 0;
      wolf.flash = 0;
      wolf.active = true;
      made += 1;
    }
    return made;
  }

  /** Chase the player; return the number of bites landed this step. */
  function step(dt, player, onBite) {
    let bites = 0;
    for (const wolf of pack) {
      if (!wolf.active) continue;
      if (wolf.flash > 0) wolf.flash -= dt;
      if (wolf.cooldown > 0) wolf.cooldown -= dt;
      const dx = player.x - wolf.x;
      const dy = player.y - wolf.y;
      const dist = Math.hypot(dx, dy) || 1;
      wolf.angle = Math.atan2(dy, dx);
      if (dist > WOLF.attackRange) {
        wolf.x += (dx / dist) * WOLF.speed * dt;
        wolf.y += (dy / dist) * WOLF.speed * dt;
      } else if (wolf.cooldown <= 0) {
        wolf.cooldown = WOLF.attackCooldown;
        bites += 1;
        if (onBite) onBite(wolf);
      }
    }
    return bites;
  }

  /** The axe swing: wolves inside range and in front of the player take a hit. */
  function axeHit(player, range, facing) {
    let downed = 0;
    for (const wolf of pack) {
      if (!wolf.active) continue;
      const dx = wolf.x - player.x;
      const dy = wolf.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range + WOLF.radius) continue;
      const angle = Math.atan2(dy, dx);
      let diff = Math.abs(angle - facing);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > 1.2 && dist > 26) continue;
      wolf.health -= 1;
      wolf.flash = 0.18;
      if (wolf.health <= 0) {
        wolf.active = false;
        downed += 1;
      }
    }
    return downed;
  }

  function count() {
    let n = 0;
    for (const wolf of pack) if (wolf.active) n += 1;
    return n;
  }

  function clear() {
    for (const wolf of pack) wolf.active = false;
  }

  return { pack, spawn, step, axeHit, count, clear };
}
