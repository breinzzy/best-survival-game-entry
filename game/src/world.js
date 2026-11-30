// The game's rules and state, with no drawing and no browser in it: Nara,
// the island's resource nodes, the structures she builds, the wolves, the
// vitals (health / hunger / warmth / stamina), the five-day campaign and the
// debrief stats. step() advances one fixed step and returns what happened as
// bit flags, so the caller can react without the world knowing about screens
// or sound. Nothing here allocates after createWorld returns.

import { CAMPAIGN_DAYS, DAYLIGHT, DAY_LENGTH, FIELD, FIRE_RADIUS, FIRE_WARMTH, NODES, NODE_HITS, NODE_YIELD, PLAYER, RECIPES, SCORE, TRAP_YIELD_SECONDS, VITALS, WOLF } from './config.js';
import { createWolves } from './enemies.js';
import { isNight } from './daynight.js';
import { DAYS } from './story.js';
import { randomInt } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_MUSHROOM = 'mushroom';
export const KIND_FIBRE = 'fibre';

export const EVENT_HIT = 1;
export const EVENT_GATHER = 2;
export const EVENT_BUILD = 4;
export const EVENT_OVER = 8;
export const EVENT_WIN = 16;
export const EVENT_DAY = 32;
export const EVENT_WOLF_DOWN = 64;
export const EVENT_EAT = 128;
export const EVENT_TRAP = 256;

const YIELD_OF = { tree: 'wood', rock: 'stone', bush: 'berry', mushroom: 'mushroom', fibre: 'fibre' };
const CAMP = { x: FIELD.width / 2, y: FIELD.height / 2 + 40 };

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const wolves = createWolves(random);
  const nodes = [];
  const structures = [];
  const player = { x: CAMP.x, y: CAMP.y, radius: PLAYER.radius, facing: -Math.PI / 2, moving: false, axeCooldown: 0, gatherProgress: 0, gatherTarget: null, swing: 0 };
  const inventory = { wood: 0, stone: 0, berry: 2, mushroom: 1, fibre: 0, pelt: 0, meat: 0 };
  const stats = { gathered: 0, built: 0, wolvesDown: 0, daysSurvived: 1, eaten: 0, trapsSprung: 0, won: false, score: 0 };
  const state = {
    player, nodes, structures, wolves: wolves.pack, inventory, stats,
    health: VITALS.healthMax, hunger: VITALS.hungerMax, warmth: VITALS.warmthMax, stamina: VITALS.staminaMax,
    day: 1, clock: 0, elapsed: 0, over: false, won: false, message: '', messageTimer: 0,
    dayGoalDone: false, nightSpawned: false, wolvesToRepel: 0, wolvesRepelled: 0,
  };

  function scatterNodes() {
    nodes.length = 0;
    const kinds = [];
    for (let i = 0; i < NODES.trees; i += 1) kinds.push(KIND_TREE);
    for (let i = 0; i < NODES.rocks; i += 1) kinds.push(KIND_ROCK);
    for (let i = 0; i < NODES.bushes; i += 1) kinds.push(KIND_BUSH);
    for (let i = 0; i < NODES.mushrooms; i += 1) kinds.push(KIND_MUSHROOM);
    for (let i = 0; i < NODES.fibre; i += 1) kinds.push(KIND_FIBRE);
    for (const kind of kinds) {
      let x = 0; let y = 0; let tries = 0;
      do {
        x = 70 + random() * (FIELD.width - 140);
        y = 95 + random() * (FIELD.height - 165);
        tries += 1;
      } while (dist(x, y, CAMP.x, CAMP.y) < 110 && tries < 20);
      nodes.push({ kind, x, y, hits: NODE_HITS[kind], maxHits: NODE_HITS[kind], active: true, sway: random() * Math.PI * 2 });
    }
  }

  function reset() {
    scatterNodes();
    structures.length = 0;
    wolves.clear();
    player.x = CAMP.x; player.y = CAMP.y; player.facing = -Math.PI / 2;
    player.axeCooldown = 0; player.gatherProgress = 0; player.gatherTarget = null; player.swing = 0;
    inventory.wood = 0; inventory.stone = 0; inventory.berry = 2; inventory.mushroom = 1;
    inventory.fibre = 0; inventory.pelt = 0; inventory.meat = 0;
    stats.gathered = 0; stats.built = 0; stats.wolvesDown = 0; stats.daysSurvived = 1;
    stats.eaten = 0; stats.trapsSprung = 0; stats.won = false; stats.score = 0;
    state.health = VITALS.healthMax; state.hunger = VITALS.hungerMax;
    state.warmth = VITALS.warmthMax; state.stamina = VITALS.staminaMax;
    state.day = 1; state.clock = 2; state.elapsed = 0; state.over = false; state.won = false;
    state.message = DAYS[0].objective; state.messageTimer = 6;
    state.dayGoalDone = false; state.nightSpawned = false;
    state.wolvesToRepel = 0; state.wolvesRepelled = 0;
  }

  function say(text, seconds) {
    state.message = text;
    state.messageTimer = seconds ?? 4;
  }

  function nearestNode() {
    let best = null; let bestDist = PLAYER.gatherRange;
    for (const node of nodes) {
      if (!node.active) continue;
      const d = dist(player.x, player.y, node.x, node.y);
      if (d < bestDist) { bestDist = d; best = node; }
    }
    return best;
  }

  function nearFire() {
    for (const s of structures) {
      if ((s.kind === 'campfire' || s.kind === 'signal') && dist(player.x, player.y, s.x, s.y) < FIRE_RADIUS) return true;
    }
    return false;
  }

  function hasShelter() {
    return structures.some((s) => s.kind === 'shelter');
  }

  function canAfford(recipe) {
    return Object.entries(recipe).every(([key, cost]) => typeof cost !== 'number' || (inventory[key] ?? 0) >= cost);
  }

  function pay(recipe) {
    for (const [key, cost] of Object.entries(recipe)) {
      if (typeof cost === 'number') inventory[key] -= cost;
    }
  }

  /** Build a structure at the player's feet. Returns true when it went up. */
  function build(kind) {
    const recipe = RECIPES[kind];
    if (!recipe || state.over || state.won) return false;
    if (kind === 'signal' && state.day < CAMPAIGN_DAYS) { say('The signal fire is a Day 5 job — survive until then.', 3); return false; }
    if (!canAfford(recipe)) { say(`Not enough: need ${Object.entries(recipe).filter(([, v]) => typeof v === 'number').map(([k, v]) => `${v} ${k}`).join(' + ')}.`, 3); return false; }
    pay(recipe);
    const spot = { kind, x: player.x + 34, y: player.y + 10, timer: 0, lit: true };
    if (spot.x > FIELD.width - 40) spot.x = player.x - 44;
    structures.push(spot);
    stats.built += 1;
    if (kind === 'campfire') say('Campfire lit. Warmth and light — the night just got smaller.', 4);
    else if (kind === 'shelter') say('Shelter raised. Tonight the cold bites half as hard.', 4);
    else if (kind === 'trap') say('Snare trap set. Something will blunder into it.', 4);
    else if (kind === 'signal') say('SIGNAL FIRE LIT! The rescue boat will see it at dawn!', 5);
    return true;
  }

  function gather(node) {
    const yieldKey = YIELD_OF[node.kind];
    node.hits -= 1;
    inventory[yieldKey] += NODE_YIELD[node.kind] / node.maxHits >= 1 ? 1 : 1;
    // Whole-number yields: a node pays its full yield across its hits.
    inventory[yieldKey] += 0;
    stats.gathered += 1;
    if (node.hits <= 0) {
      node.active = false;
      inventory[yieldKey] += NODE_YIELD[node.kind] - node.maxHits;
      if (inventory[yieldKey] < 0) inventory[yieldKey] = 0;
    }
  }

  function eat(kind) {
    if (kind === 'berry' && inventory.berry > 0) {
      inventory.berry -= 1; state.hunger = Math.min(VITALS.hungerMax, state.hunger + 25); stats.eaten += 1; say('Ate a berry. +25 hunger.', 2); return true;
    }
    if (kind === 'mushroom' && inventory.mushroom > 0) {
      inventory.mushroom -= 1; state.health = Math.min(VITALS.healthMax, state.health + 12); stats.eaten += 1; say('Ate a mushroom. +12 health.', 2); return true;
    }
    if (kind === 'meat' && inventory.meat > 0) {
      inventory.meat -= 1; state.hunger = Math.min(VITALS.hungerMax, state.hunger + 45); state.health = Math.min(VITALS.healthMax, state.health + 8); stats.eaten += 1; say('Ate smoked meat. +45 hunger, +8 health.', 2); return true;
    }
    return false;
  }

  function checkDayGoal() {
    const goal = DAYS[state.day - 1].goal;
    if (state.dayGoalDone) return;
    if (goal === 'campfire' && structures.some((s) => s.kind === 'campfire')) state.dayGoalDone = true;
    else if (goal === 'stockpile' && inventory.wood >= 12 && inventory.stone >= 6) state.dayGoalDone = true;
    else if (goal === 'shelter' && hasShelter()) state.dayGoalDone = true;
    else if (goal === 'wolves' && state.wolvesToRepel > 0 && state.wolvesRepelled >= state.wolvesToRepel) state.dayGoalDone = true;
    else if (goal === 'signal' && structures.some((s) => s.kind === 'signal')) state.dayGoalDone = true;
    if (state.dayGoalDone) say(`Day ${state.day} goal done! ${DAYS[state.day - 1].title} — hold on until dawn.`, 5);
  }

  function computeScore() {
    stats.score = stats.daysSurvived * SCORE.day + stats.gathered * SCORE.gather + stats.built * SCORE.build + stats.wolvesDown * SCORE.wolf + (stats.won ? SCORE.signal : 0);
    return stats.score;
  }

  /**
   * One fixed step. `input` carries the steering vector and the one-shot
   * action flags for this step; `harmless` (title backdrop) lets the world
   * breathe without touching the player.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over || state.won) return events;
    state.elapsed += dt;
    state.clock += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (player.axeCooldown > 0) player.axeCooldown -= dt;
    if (player.swing > 0) player.swing -= dt;

    // Day rollover.
    if (state.clock >= DAY_LENGTH) {
      state.clock -= DAY_LENGTH;
      state.day += 1;
      state.nightSpawned = false;
      state.dayGoalDone = false;
      state.wolvesToRepel = 0;
      state.wolvesRepelled = 0;
      stats.daysSurvived = state.day;
      events |= EVENT_DAY;
      if (state.day > CAMPAIGN_DAYS) {
        // Survived past Day 5 without a signal fire: the boat never came.
        state.over = true;
        computeScore();
        return events | EVENT_OVER;
      }
      say(`${DAYS[state.day - 1].title} — ${DAYS[state.day - 1].objective}`, 6);
    }

    // Night: the wolves come once per night, a pack sized to the day.
    if (isNight(state.clock) && !state.nightSpawned) {
      state.nightSpawned = true;
      const count = state.day >= 4 ? 3 + state.day - 3 : 1 + Math.floor(state.day / 2);
      state.wolvesToRepel = count;
      state.wolvesRepelled = 0;
      wolves.spawn(count);
      say(count > 1 ? `Night falls — ${count} ash wolves close in!` : 'Night falls — an ash wolf closes in!', 4);
    }

    // Movement, with stamina: sprinting is just holding a direction while
    // stamina lasts; walking is free.
    const moving = input.vector.x !== 0 || input.vector.y !== 0;
    player.moving = moving;
    if (moving) {
      player.facing = Math.atan2(input.vector.y, input.vector.x);
      const sprint = state.stamina > 0;
      const speed = PLAYER.speed * (sprint ? 1.35 : 1);
      if (sprint) state.stamina = Math.max(0, state.stamina - VITALS.staminaDrain * dt);
      player.x = Math.min(FIELD.width - 24, Math.max(24, player.x + input.vector.x * speed * dt));
      player.y = Math.min(FIELD.height - 24, Math.max(84, player.y + input.vector.y * speed * dt));
    } else {
      state.stamina = Math.min(VITALS.staminaMax, state.stamina + VITALS.staminaRegen * dt);
    }

    // Gathering: hold E beside a node; each finished gather pays out.
    if (input.gather) {
      const node = nearestNode();
      if (node) {
        if (player.gatherTarget !== node) { player.gatherTarget = node; player.gatherProgress = 0; }
        player.gatherProgress += dt;
        if (player.gatherProgress >= PLAYER.gatherTime) {
          player.gatherProgress = 0;
          gather(node);
          events |= EVENT_GATHER;
          if (!node.active) player.gatherTarget = null;
        }
      }
    } else {
      player.gatherProgress = 0;
      player.gatherTarget = null;
    }

    // Axe swing.
    if (input.attack && player.axeCooldown <= 0) {
      player.axeCooldown = PLAYER.axeCooldown;
      player.swing = 0.22;
      const downed = wolves.axeHit(player, PLAYER.axeRange, player.facing);
      if (downed > 0) {
        stats.wolvesDown += downed;
        state.wolvesRepelled += downed;
        inventory.pelt += downed;
        events |= EVENT_WOLF_DOWN;
        say(downed > 1 ? `${downed} wolves down! Their pelts are yours.` : 'Wolf down! One pelt earned.', 3);
      }
    }

    if (input.eatBerry && eat('berry')) events |= EVENT_EAT;
    if (input.eatMushroom && eat('mushroom')) events |= EVENT_EAT;
    if (input.eatMeat && eat('meat')) events |= EVENT_EAT;
    if (input.buildFire && build('campfire')) events |= EVENT_BUILD;
    if (input.buildShelter && build('shelter')) events |= EVENT_BUILD;
    if (input.buildTrap && build('trap')) events |= EVENT_BUILD;
    if (input.buildSignal && build('signal')) events |= EVENT_BUILD;

    // Snare traps: after their timer they catch meat, once each.
    for (const s of structures) {
      if (s.kind !== 'trap' || s.sprung) continue;
      s.timer += dt;
      if (s.timer >= TRAP_YIELD_SECONDS) {
        s.sprung = true;
        inventory.meat += 2;
        stats.trapsSprung += 1;
        events |= EVENT_TRAP;
        say('Your snare caught meat! +2 meat (press M to eat).', 4);
      }
    }

    // Vitals: hunger always falls; warmth falls at night unless by a fire;
    // a fed, warm player slowly heals.
    if (!harmless) {
      state.hunger = Math.max(0, state.hunger - VITALS.hungerDrain * dt);
      const night = isNight(state.clock);
      if (nearFire()) state.warmth = Math.min(VITALS.warmthMax, state.warmth + FIRE_WARMTH * dt);
      else if (night) state.warmth = Math.max(0, state.warmth - VITALS.warmthNightDrain * (hasShelter() ? 0.5 : 1) * dt);
      else state.warmth = Math.max(0, state.warmth - VITALS.warmthDayDrain * dt);
      if (state.hunger <= 0) state.health -= VITALS.starveDamage * dt;
      if (state.warmth <= 0) state.health -= VITALS.freezeDamage * dt;
      if (state.hunger > 40 && state.warmth > 40 && state.health > 0) {
        state.health = Math.min(VITALS.healthMax, state.health + VITALS.regenRate * dt);
      }
    }

    // Wolves hunt.
    if (!harmless) {
      const bites = wolves.step(dt, player, null);
      for (let i = 0; i < bites; i += 1) {
        state.health -= WOLF.damage;
        events |= EVENT_HIT;
        say('A wolf bit you! -12 health.', 2);
      }
    }

    checkDayGoal();

    // Win: a lit signal fire on Day 5, held until the next dawn.
    if (state.day === CAMPAIGN_DAYS && structures.some((s) => s.kind === 'signal') && state.clock >= DAYLIGHT) {
      state.won = true;
      stats.won = true;
      computeScore();
      return events | EVENT_WIN;
    }
    // Also: signal fire lit and the day rolls over to dawn.
    if (state.day === CAMPAIGN_DAYS && structures.some((s) => s.kind === 'signal') && state.clock < 2 && state.elapsed > 10) {
      state.won = true;
      stats.won = true;
      computeScore();
      return events | EVENT_WIN;
    }

    if (state.health <= 0) {
      state.health = 0;
      state.over = true;
      computeScore();
      return events | EVENT_OVER;
    }
    // Live score, so the HUD always shows the run's real value.
    computeScore();
    return events;
  }

  /** Jump the clock (screenshot staging only): set day and clock directly. */
  function setTime(day, clock) {
    state.day = day;
    state.clock = clock;
    stats.daysSurvived = day;
  }

  reset();
  return { state, reset, step, build, eat, nearestNode, nearFire, hasShelter, setTime, computeScore, camp: CAMP };
                             }
