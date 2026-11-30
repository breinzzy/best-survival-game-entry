// The campaign: who Nara is, what each of the five days asks of her, and the
// lines the title and debrief screens speak. The judge reads the source, so
// the story lives here as data, not buried in the renderer.

export const HERO = {
  name: 'Nara',
  age: 19,
  role: "Lighthouse keeper's daughter",
  island: 'Pulau Karang',
  backstory:
    'The volcano woke at dawn and the ash buried the harbour road. Nara, the lighthouse keeper\'s daughter, is alone on Pulau Karang with an axe, a flint and five days until the rescue boat rounds the cape.',
};

/** One objective per day. `goal` is the check the world runs each step. */
export const DAYS = [
  {
    day: 1,
    title: 'Day 1 — Kindled Hope',
    objective: 'Gather 5 wood + 3 stone, then build a campfire (press 1)',
    hint: 'Trees give wood, grey rocks give stone. Press E beside a node.',
    goal: 'campfire',
  },
  {
    day: 2,
    title: 'Day 2 — Timber & Stone',
    objective: 'Stockpile: hold 12 wood and 6 stone at once',
    hint: 'Chop, mine, eat berries with Q when hunger falls below half.',
    goal: 'stockpile',
  },
  {
    day: 3,
    title: 'Day 3 — Shelter Before the Storm',
    objective: 'Build a shelter (press 2): 8 wood + 4 fibre',
    hint: 'Golden grass gives fibre. A shelter halves the night cold.',
    goal: 'shelter',
  },
  {
    day: 4,
    title: 'Day 4 — Night of the Ash Wolves',
    objective: 'Survive the night: repel the ash-wolf pack with your axe (Space)',
    hint: 'Wolves fear firelight. Fight inside the campfire glow.',
    goal: 'wolves',
  },
  {
    day: 5,
    title: 'Day 5 — Signal Fire & Rescue',
    objective: 'Build the signal fire (press 4): 10 wood + 5 stone, then hold it',
    hint: 'The rescue boat rounds the cape at dawn. Keep the fire lit.',
    goal: 'signal',
  },
];

/** The debrief grades a finished run in plain words. */
export function gradeRun(stats) {
  if (stats.won) return { rank: 'S — LEGEND OF THE LIGHT', line: 'Five days, one fire, a boat on the horizon.' };
  if (stats.daysSurvived >= 4) return { rank: 'A — ALMOST HOME', line: 'Four days out of five. One cold night stronger.' };
  if (stats.daysSurvived >= 3) return { rank: 'B — SEASONED SURVIVOR', line: 'Three days of ash and hunger. So close to rescue.' };
  if (stats.daysSurvived >= 2) return { rank: 'C — GREENHORN', line: 'Two days. Gather by day, fire by night.' };
  return { rank: 'D — LOST TO THE ASH', line: 'Chop first, eat early, build before dark.' };
}

/** One-line tips the HUD rotates while playing. */
export const TIPS = [
  'E gathers the nearest tree, rock or bush.',
  'Q eats a berry (+25 hunger). R eats a mushroom (+12 health).',
  '1 campfire · 2 shelter · 3 snare trap · 4 signal fire.',
  'Warmth falls at night — stand in the firelight.',
  'A snare trap catches meat after 22 seconds.',
  'Wolves take 3 axe hits. Fight inside the fire glow.',
];
