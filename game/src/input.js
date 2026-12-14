// input.js — keyboard and mouse, translated into game verbs.
// main.js supplies handlers: press/release (cast, strike, reel),
// aim, and named keys. Coordinates are canvas-space (1280x720).

export function attachInput(canvas, handlers) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (e) => handlers.aim(toGame(e)));
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) handlers.press(toGame(e));
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) handlers.release(toGame(e));
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  const held = new Set();
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    if (key === ' ') { held.add('space'); handlers.press(null); return; }
    handlers.key(key);
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') { held.delete('space'); handlers.release(null); }
  });
  return { spaceHeld: () => held.has('space') };
}
