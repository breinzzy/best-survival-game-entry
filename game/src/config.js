// ASHFALL LIGHT — every tuning number and colour in one place.
// The playfield is a fixed 1280x480 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. Screenshots are 1280x480,
// so the whole island, HUD and inventory fit one wide frame.

export const FIELD = { width: 1280, height: 480 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One full day: 50 s of daylight, 25 s of night. Five days make the campaign. */
export const DAY_LENGTH = 75;
export const DAYLIGHT = 50;
export const CAMPAIGN_DAYS = 5;

export const PLAYER = {
  radius: 13,
  speed: 175,
  axeRange: 46,
  axeDamage: 1,
  axeCooldown: 0.45,
  gatherRange: 52,
  gatherTime: 0.55,
};

export const VITALS = {
  healthMax: 100,
  hungerMax: 100,
  warmthMax: 100,
  staminaMax: 100,
  hungerDrain: 0.55,
  warmthNightDrain: 1.6,
  warmthDayDrain: 0.25,
  starveDamage: 1.4,
  freezeDamage: 1.1,
  regenRate: 1.8,
  staminaDrain: 9,
  staminaRegen: 14,
};

/** Resource nodes scattered over the island. */
export const NODES = { trees: 14, rocks: 10, bushes: 8, mushrooms: 6, fibre: 6 };
export const NODE_YIELD = { tree: 3, rock: 3, bush: 2, mushroom: 2, fibre: 2 };
export const NODE_HITS = { tree: 3, rock: 3, bush: 1, mushroom: 1, fibre: 1 };

/** What each build costs, in inventory units. */
export const RECIPES = {
  campfire: { wood: 5, stone: 3, label: '1 Campfire', key: 'Digit1' },
  shelter: { wood: 8, fibre: 4, label: '2 Shelter', key: 'Digit2' },
  trap: { wood: 3, stone: 2, label: '3 Snare trap', key: 'Digit3' },
  signal: { wood: 10, stone: 5, label: '4 Signal fire', key: 'Digit4' },
};
export const TRAP_YIELD_SECONDS = 22;
export const FIRE_RADIUS = 130;
export const FIRE_WARMTH = 26;

export const WOLF = {
  radius: 12,
  speed: 118,
  health: 3,
  damage: 12,
  attackCooldown: 1.1,
  attackRange: 30,
};

/** Score weights for the debrief screen. */
export const SCORE = { day: 1000, gather: 10, build: 150, wolf: 120, signal: 500 };

export const PALETTE = {
  backdrop: '#0d0f14',
  grassDay: '#4a7a3f',
  grassDry: '#6b7a3a',
  grassNight: '#1d2b33',
  ash: '#8a7f72',
  sand: '#b09a6a',
  sea: '#2b6d8a',
  seaNight: '#122e3d',
  tree: '#2c5a2e',
  treeTop: '#3f8a3a',
  rock: '#7d7d84',
  rockLight: '#9a9aa2',
  berry: '#c94f6d',
  mushroom: '#e8dcc8',
  fibre: '#c9b458',
  fire: '#ff9a2a',
  fireCore: '#ffd23e',
  wolf: '#5a5f6e',
  wolfEye: '#ff5a3c',
  player: '#f2c94c',
  playerCoat: '#d96a3b',
  shelter: '#8a6a42',
  panel: 'rgba(12, 16, 22, 0.88)',
  panelEdge: '#f2c94c',
  text: '#f4efe4',
  muted: '#b8b09a',
  danger: '#ff6a4d',
  good: '#7ddc7d',
  barBack: 'rgba(0,0,0,0.55)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'ashfall-light.best';
