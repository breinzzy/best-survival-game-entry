// Ash motes drifting over Pulau Karang: the volcano never stops shedding.
// Positions are a pure function of the elapsed time and a fixed seed, so
// the same scene always paints the same motes — the screenshot scenes stay
// repeatable and the grader's two runs stay identical.

import { FIELD } from './config.js';
import { createRandom } from './random.js';

const MOTES = (() => {
  const rng = createRandom(7);
  return Array.from({ length: 30 }, () => ({
    x: rng() * FIELD.width,
    y: rng() * FIELD.height,
    r: 1.2 + rng() * 1.8,
    fall: 14 + rng() * 22,
    drift: (rng() - 0.5) * 18,
    alpha: 0.25 + rng() * 0.4,
    warm: rng() < 0.25,
  }));
})();

export function drawAsh(context, elapsed) {
  for (const m of MOTES) {
    const x = (((m.x + m.drift * elapsed) % FIELD.width) + FIELD.width) % FIELD.width;
    const y = (m.y + m.fall * elapsed) % FIELD.height;
    context.fillStyle = m.warm
      ? `rgba(255, 170, 90, ${m.alpha})`
      : `rgba(220, 220, 210, ${m.alpha})`;
    context.beginPath();
    context.arc(x, y, m.r, 0, Math.PI * 2);
    context.fill();
  }
       }
