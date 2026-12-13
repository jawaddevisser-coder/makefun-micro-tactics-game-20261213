// Pointer and keyboard input. The canvas is a fixed 1280x720 stage scaled
// to fit; every pointer event is mapped back into stage coordinates so
// mouse, touch and pen all hit the same tiles and buttons.

import { LAYOUT } from './render-board.js';

export function stagePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (LAYOUT.width / rect.width),
    y: (event.clientY - rect.top) * (LAYOUT.height / rect.height),
  };
}

export function attachPointer(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => handlers.onHover(stagePoint(canvas, event)));
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    handlers.onPress(stagePoint(canvas, event));
  });
  canvas.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
}

// Returns a semantic action for a key, or null. main.js executes actions.
export function keyAction(event) {
  const key = event.key;
  if (key === 'ArrowUp' || key === 'w' || key === 'W') return 'cursorUp';
  if (key === 'ArrowDown' || key === 's' || key === 'S') return 'cursorDown';
  if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'cursorLeft';
  if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'cursorRight';
  if (key === 'Enter') return 'confirm';
  if (key === 'Tab') return 'nextKeeper';
  if (key === ' ') return 'endTurn';
  if (key === 'Escape') return 'cancel';
  if (key === '1') return 'abilitySlot1';
  if (key === '2') return 'abilitySlot2';
  if (key === 'u' || key === 'U') return 'undo';
  if (key === 'h' || key === 'H') return 'help';
  if (key === 'm' || key === 'M') return 'mute';
  return null;
}

export function attachKeyboard(handlers) {
  window.addEventListener('keydown', (event) => {
    const action = keyAction(event);
    if (!action) return;
    event.preventDefault();
    handlers.onKey(action);
  });
}
