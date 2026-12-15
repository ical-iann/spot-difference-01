// input.js — mouse, touch and keyboard. Pointer positions are converted to
// logical canvas coordinates here; main.js decides what a click means.
// Keyboard: arrows move the aiming reticle, Enter/Space marks, H hint,
// N next level, R restart, M mute.

export const LOGICAL_W = 1280;
export const LOGICAL_H = 800;

const KEY_ACTIONS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  Enter: 'mark', ' ': 'mark',
  h: 'hint', H: 'hint',
  n: 'next', N: 'next',
  r: 'restart', R: 'restart',
  m: 'mute', M: 'mute',
};

/** Convert a pointer event to logical canvas coordinates. */
export function pointerToLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * LOGICAL_W,
    y: ((event.clientY - rect.top) / rect.height) * LOGICAL_H,
  };
}

/**
 * Wire up input. handlers: { onPointer(x, y), onMove(x, y), onAction(name) }.
 * Returns a detach function.
 */
export function attachInput(canvas, handlers) {
  const onPointerDown = (event) => {
    event.preventDefault();
    const { x, y } = pointerToLogical(canvas, event);
    handlers.onPointer(x, y);
  };
  const onPointerMove = (event) => {
    const { x, y } = pointerToLogical(canvas, event);
    handlers.onMove(x, y);
  };
  const onKeyDown = (event) => {
    const action = KEY_ACTIONS[event.key];
    if (!action) return;
    event.preventDefault();
    handlers.onAction(action, event.shiftKey);
  };
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('keydown', onKeyDown);
  return () => {
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('keydown', onKeyDown);
  };
}
