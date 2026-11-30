// The day/night cycle: one number, `clock`, runs 0..DAY_LENGTH inside a day.
// 0..DAYLIGHT is day, the rest is night. Everything that cares about light —
// the renderer's sky, the warmth drain, the wolf spawns — asks these helpers.

import { DAYLIGHT, DAY_LENGTH } from './config.js';

/** True while the sun is up for this clock value. */
export function isNight(clock) {
  return clock >= DAYLIGHT;
}

/** 0 at dawn, 1 at dusk, then back down through the night. */
export function daylightFactor(clock) {
  if (clock < DAYLIGHT) return 1 - (clock / DAYLIGHT) * 0.25;
  const night = (clock - DAYLIGHT) / (DAY_LENGTH - DAYLIGHT);
  return 0.35 - night * 0.15;
}

/** Clock as a readable "Day N · HH:MM" label for the HUD. */
export function clockLabel(day, clock) {
  const hours = 6 + Math.floor((clock / DAY_LENGTH) * 18);
  const minutes = Math.floor(((clock / DAY_LENGTH) * 18 * 60) % 60);
  const hh = String(hours % 24).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  return `DAY ${day} · ${hh}:${mm} ${isNight(clock) ? 'NIGHT' : 'DAY'}`;
}

/** How much of the day has passed, 0..1, for the sun/moon dial. */
export function dayProgress(clock) {
  return clock / DAY_LENGTH;
}
