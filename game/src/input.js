// Keyboard + mouse input. The ship orbits the core: ←/→ or A/D steer it,
// the mouse steers it too (its angle around the core), Space or a click
// fires a bolt outward. Enter/Space confirms on menus, P pauses, M mutes.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_FIRE = 8;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM | ACTION_FIRE,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let pointerAngle = null;
  let pointerDown = false;
  let pointerActive = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) {
      actions |= action;
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function angleFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    return { x, y };
  }

  function onPointerMove(event) {
    const p = angleFromEvent(event);
    pointerAngle = Math.atan2(p.y - canvas.height / 2, p.x - canvas.width / 2);
    pointerActive = true;
  }

  function onPointerDown(event) {
    onPointerMove(event);
    pointerDown = true;
    actions |= ACTION_CONFIRM | ACTION_FIRE;
    event.preventDefault();
  }

  function onPointerUp() {
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    // -1, 0 or 1: which way the ship orbits this frame.
    orbit() {
      if (keys.has('ArrowLeft') || keys.has('KeyA')) return -1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) return 1;
      return 0;
    },
    // Angle around the core the mouse points at, or null when the mouse
    // has not moved yet (keyboard steering then rules alone).
    aimAngle() {
      return pointerActive ? pointerAngle : null;
    },
    firing() {
      return pointerDown || keys.has('Space');
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
