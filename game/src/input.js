// Keyboard and pointer input. Held keys give a steering vector; one-shot
// presses (gather, attack, eat, build, pause, confirm) are queued as bit
// flags and taken once by the loop, so a press between two frames is never
// lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_ATTACK = 8;
export const ACTION_EAT_BERRY = 16;
export const ACTION_EAT_MUSHROOM = 32;
export const ACTION_BUILD_FIRE = 64;
export const ACTION_BUILD_SHELTER = 128;
export const ACTION_BUILD_TRAP = 256;
export const ACTION_BUILD_SIGNAL = 512;
export const ACTION_EAT_MEAT = 1024;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const GATHER = new Set(['KeyE']);
const ATTACK = new Set(['Space']);
const EAT_BERRY = new Set(['KeyQ']);
const EAT_MUSHROOM = new Set(['KeyR']);
const BUILD_FIRE = new Set(['Digit1']);
const BUILD_SHELTER = new Set(['Digit2']);
const BUILD_TRAP = new Set(['Digit3']);
const BUILD_SIGNAL = new Set(['Digit4']);
const EAT_MEAT = new Set(['KeyM']);

export function createInput(target) {
  const held = { up: false, down: false, left: false, right: false, gather: false };
  let actions = 0;
  let mouse = { x: 0, y: 0, down: false };

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (GATHER.has(event.code)) { held.gather = true; if (!event.repeat) actions |= ACTION_GATHER; }
    else if (EAT_MEAT.has(event.code)) { if (!event.repeat) actions |= ACTION_EAT_MEAT; }
    else if (ATTACK.has(event.code)) { if (!event.repeat) actions |= ACTION_ATTACK; }
    else if (EAT_BERRY.has(event.code)) { if (!event.repeat) actions |= ACTION_EAT_BERRY; }
    else if (EAT_MUSHROOM.has(event.code)) { if (!event.repeat) actions |= ACTION_EAT_MUSHROOM; }
    else if (BUILD_FIRE.has(event.code)) { if (!event.repeat) actions |= ACTION_BUILD_FIRE; }
    else if (BUILD_SHELTER.has(event.code)) { if (!event.repeat) actions |= ACTION_BUILD_SHELTER; }
    else if (BUILD_TRAP.has(event.code)) { if (!event.repeat) actions |= ACTION_BUILD_TRAP; }
    else if (BUILD_SIGNAL.has(event.code)) { if (!event.repeat) actions |= ACTION_BUILD_SIGNAL; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
    else if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
    else if (GATHER.has(event.code)) held.gather = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    held.up = held.down = held.left = held.right = held.gather = false;
  });
  target.addEventListener('pointerdown', (event) => {
    mouse = { x: event.clientX, y: event.clientY, down: true };
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointerup', () => { mouse.down = false; });

  return {
    /** Normalised steering vector from the held movement keys. */
    vector() {
      const x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      const y = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    /** True while E is physically held down (hold-to-gather). */
    gatherHeld() { return held.gather; },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    mouse() { return mouse; },
  };
}
