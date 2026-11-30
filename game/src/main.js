// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens:
// title, play, paused, game over and rescued.
//
// ?seed=N fixes the island. ?shot=dawn|gather|night|rescue|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUILD, EVENT_DAY, EVENT_EAT, EVENT_GATHER, EVENT_HIT, EVENT_OVER, EVENT_WIN, EVENT_WOLF_DOWN } from './world.js';
import { ACTION_ATTACK, ACTION_BUILD_FIRE, ACTION_BUILD_SHELTER, ACTION_BUILD_SIGNAL, ACTION_BUILD_TRAP, ACTION_CONFIRM, ACTION_EAT_BERRY, ACTION_EAT_MEAT, ACTION_EAT_MUSHROOM, ACTION_GATHER, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { drawDebrief, drawHud, drawPaused, drawTitle } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const ctx = renderer.context;
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.drawWorld(world.state);
    const state = world.state;
    if (scene.screen === SCREEN_TITLE) drawTitle(ctx, scene.best);
    else if (scene.screen === SCREEN_WIN) drawDebrief(ctx, state, scene.best, true);
    else if (scene.screen === SCREEN_OVER) drawDebrief(ctx, state, scene.best, false);
    else drawHud(ctx, state, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Day 1: build a campfire before dark.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.stats.score > best) {
      best = world.state.stats.score;
      saveBest(best);
    }
    announce(won ? `Rescued! Score ${world.state.stats.score}.` : `Game over. Score ${world.state.stats.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { vector: { x: 0, y: 0 }, gather: false, attack: false, eatBerry: false, eatMushroom: false, eatMeat: false, buildFire: false, buildShelter: false, buildTrap: false, buildSignal: false }, true);
      return;
    }
    const actions = input.takeActions();
    const frameInput = {
      vector: input.vector(),
      gather: input.gatherHeld() || Boolean(actions & ACTION_GATHER),
      attack: Boolean(actions & ACTION_ATTACK),
      eatBerry: Boolean(actions & ACTION_EAT_BERRY),
      eatMushroom: Boolean(actions & ACTION_EAT_MUSHROOM),
      eatMeat: Boolean(actions & ACTION_EAT_MEAT),
      buildFire: Boolean(actions & ACTION_BUILD_FIRE),
      buildShelter: Boolean(actions & ACTION_BUILD_SHELTER),
      buildTrap: Boolean(actions & ACTION_BUILD_TRAP),
      buildSignal: Boolean(actions & ACTION_BUILD_SIGNAL),
    };
    const events = world.step(STEP, frameInput, false);
    if (events & EVENT_GATHER) audio.chop();
    if (events & EVENT_BUILD) audio.build();
    if (events & EVENT_EAT) audio.pickup();
    if (events & EVENT_HIT) audio.hurt();
    if (events & EVENT_WOLF_DOWN) audio.wolfDown();
    if (events & EVENT_DAY) audio.daybreak();
    if (events & EVENT_WIN) { audio.win(); endGame(true); }
    else if (events & EVENT_OVER) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.drawWorld(world.state);
    if (screen === SCREEN_TITLE) drawTitle(ctx, best);
    else if (screen === SCREEN_PAUSED) { drawHud(ctx, world.state, best); drawPaused(ctx); }
    else if (screen === SCREEN_OVER) drawDebrief(ctx, world.state, best, false);
    else if (screen === SCREEN_WIN) drawDebrief(ctx, world.state, best, true);
    else drawHud(ctx, world.state, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ashfall Light. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
