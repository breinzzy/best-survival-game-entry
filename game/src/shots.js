// The screenshot scenes behind ?shot=dawn|gather|night|rescue. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (walk to the nearest needed node,
// gather it, build when the recipe is affordable, fight the nearest wolf),
// so every frame is what a short game really looks like and the same seed
// always gives the same frame.
import { DAYLIGHT, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const SAMPLE = STEP;

function blankInput() {
  return { vector: { x: 0, y: 0 }, gather: false, attack: false, eatBerry: false, eatMushroom: false, eatMeat: false, buildFire: false, buildShelter: false, buildTrap: false, buildSignal: false };
}

function toward(state, tx, ty) {
  const dx = tx - state.player.x;
  const dy = ty - state.player.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

/** The nearest active node of one of the wanted kinds. */
function nearestWanted(state, kinds) {
  let best = null; let bestDist = Infinity;
  for (const node of state.nodes) {
    if (!node.active || !kinds.includes(node.kind)) continue;
    const d = Math.hypot(node.x - state.player.x, node.y - state.player.y);
    if (d < bestDist) { bestDist = d; best = node; }
  }
  return { node: best, dist: bestDist };
}

function gatherPilot(state, kinds) {
  const input = blankInput();
  const found = nearestWanted(state, kinds);
  if (!found.node) return input;
  if (found.dist > 46) input.vector = toward(state, found.node.x, found.node.y);
  else input.gather = true;
  return input;
}

function fightPilot(state) {
  const input = blankInput();
  let best = null; let bestDist = Infinity;
  for (const wolf of state.wolves) {
    if (!wolf.active) continue;
    const d = Math.hypot(wolf.x - state.player.x, wolf.y - state.player.y);
    if (d < bestDist) { bestDist = d; best = wolf; }
  }
  if (!best) return gatherPilot(state, ['tree', 'rock']);
  if (bestDist > 42) input.vector = toward(state, best.x, best.y);
  else input.attack = true;
  return input;
}

function runSteps(world, seconds, pilot) {
  const state = world.state;
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    const events = world.step(SAMPLE, pilot(state), false);
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names stage the dawn title scene.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'gather') {
    runSteps(world, 26, (s) => gatherPilot(s, ['tree', 'rock', 'bush']));
    runSteps(world, 6, (s) => {
      const input = blankInput();
      if (s.inventory.wood >= 5 && s.inventory.stone >= 3 && !s.structures.some((x) => x.kind === 'campfire')) input.buildFire = true;
      return input;
    });
    runSteps(world, 8, (s) => gatherPilot(s, ['tree', 'bush', 'fibre']));
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'night') {
    runSteps(world, 22, (s) => gatherPilot(s, ['tree', 'rock']));
    runSteps(world, 2, (s) => {
      const input = blankInput();
      if (!s.structures.some((x) => x.kind === 'campfire')) input.buildFire = true;
      return input;
    });
    world.setTime(4, DAYLIGHT + 1);
    runSteps(world, 3, (s) => fightPilot(s));
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'rescue') {
    runSteps(world, 30, (s) => gatherPilot(s, ['tree', 'rock', 'bush', 'fibre']));
    runSteps(world, 4, (s) => {
      const input = blankInput();
      if (!s.structures.some((x) => x.kind === 'campfire')) input.buildFire = true;
      else if (!s.structures.some((x) => x.kind === 'shelter')) input.buildShelter = true;
      return input;
    });
    // Day 4 night: fight the pack first, so the debrief shows real wolf kills.
    world.setTime(4, DAYLIGHT + 1);
    runSteps(world, 12, (s) => fightPilot(s));
    for (const w of state.wolves) w.active = false;
    world.setTime(5, 8);
    runSteps(world, 20, (s) => gatherPilot(s, ['tree', 'rock']));
    runSteps(world, 4, (s) => {
      const input = blankInput();
      if (s.inventory.wood >= 10 && s.inventory.stone >= 5) input.buildSignal = true;
      return input;
    });
    // Hold the signal fire into the night: the win fires at nightfall.
    runSteps(world, 45, (s) => fightPilot(s));
    const won = state.won;
    return { screen: won ? SCREEN_WIN : SCREEN_PLAY, best: won ? state.stats.score : 0 };
  }
  if (name === 'end') {
    runSteps(world, 30, (s) => gatherPilot(s, ['tree', 'rock']));
    world.setTime(2, DAYLIGHT + 2);
    runSteps(world, 40, (s) => fightPilot(s));
    const over = state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
  }
  // Dawn / title: a few seconds of the island breathing behind the panel.
  // Nara stands by the lighthouse, clear of the panel, so the title frame
  // shows the hero as well as the island.
  state.player.x = 1060;
  state.player.y = 390;
  for (let i = 0; i < 4 / SAMPLE; i += 1) world.step(SAMPLE, blankInput(), true);
  return { screen: SCREEN_TITLE, best: 0 };
}
