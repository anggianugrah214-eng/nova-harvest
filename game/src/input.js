// Keyboard and mouse, read once a frame into one plain object the world steps from.
// The world never touches the DOM: the autopilot builds the same object by hand.
export const KEY_UP = ['KeyW', 'ArrowUp'];
export const KEY_DOWN = ['KeyS', 'ArrowDown'];
export const KEY_LEFT = ['KeyA', 'ArrowLeft'];
export const KEY_RIGHT = ['KeyD', 'ArrowRight'];
export const KEY_FIRE = ['Space'];
export const KEY_NOVA = ['ShiftLeft', 'ShiftRight', 'KeyE'];
export const KEY_PAUSE = ['KeyP', 'Escape'];
export const KEY_RESTART = ['KeyR', 'Enter'];
export const KEY_MUTE = ['KeyM'];

/** Edge-triggered actions: true for exactly the frame the key went down. */
export function makeInput() {
  return {
    keys: new Set(),
    // Movement in field units, -1..1 on each axis, normalised by the reader.
    moveX: 0,
    moveY: 0,
    // Aim in field coordinates; firing while the mouse button or Space is held.
    aimX: 0,
    aimY: 0,
    firing: false,
    mouseDown: false,
    novaPressed: false,
    pausePressed: false,
    restartPressed: false,
    mutePressed: false,
    anyKeyPressed: false,
  };
}

function has(list, keys) {
  for (const key of list) if (keys.has(key)) return true;
  return false;
}

/** Refresh the held state from the keys currently down; call once per frame. */
export function pollInput(input) {
  const keys = input.keys;
  input.moveX = (has(KEY_RIGHT, keys) ? 1 : 0) - (has(KEY_LEFT, keys) ? 1 : 0);
  input.moveY = (has(KEY_DOWN, keys) ? 1 : 0) - (has(KEY_UP, keys) ? 1 : 0);
  if (input.moveX !== 0 && input.moveY !== 0) {
    const inv = 1 / Math.SQRT2;
    input.moveX *= inv;
    input.moveY *= inv;
  }
  input.firing = input.mouseDown || has(KEY_FIRE, keys);
}

/** Clear the edge flags after the frame has consumed them. */
export function clearEdges(input) {
  input.novaPressed = false;
  input.pausePressed = false;
  input.restartPressed = false;
  input.mutePressed = false;
  input.anyKeyPressed = false;
}

/**
 * Wire the canvas and window to an input object. `toField` maps a mouse event to field
 * coordinates; the game loop passes the canvas scale in.
 */
export function attachInput(input, canvas, toField) {
  const markEdge = (event) => {
    if (KEY_NOVA.includes(event.code)) input.novaPressed = true;
    if (KEY_PAUSE.includes(event.code)) input.pausePressed = true;
    if (KEY_RESTART.includes(event.code)) input.restartPressed = true;
    if (KEY_MUTE.includes(event.code)) input.mutePressed = true;
    input.anyKeyPressed = true;
  };
  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (!event.repeat) {
      input.keys.add(event.code);
      markEdge(event);
    }
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (event) => {
    const point = toField(event.clientX, event.clientY);
    input.aimX = point.x;
    input.aimY = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      input.mouseDown = true;
      const point = toField(event.clientX, event.clientY);
      input.aimX = point.x;
      input.aimY = point.y;
      input.anyKeyPressed = true;
    }
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}
