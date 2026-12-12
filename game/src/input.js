// Keyboard and mouse: WASD/arrows steer, click sets a route through the corridors,
// right-click (or C) chalks a mark, F flares, Shift dashes, P pauses, M mutes.
export class Input {
  constructor(canvas, hooks) {
    this.keys = new Set();
    this.hooks = hooks;
    addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
      if (event.repeat) return;
      this.keys.add(key);
      if (key === 'enter' || key === ' ') hooks.confirm();
      if (key === 'f') hooks.flare();
      if (key === 'c') hooks.chalk();
      if (key === 'shift') hooks.dash();
      if (key === 'p' || key === 'escape') hooks.pause();
      if (key === 'm') hooks.mute();
      if (key === 'r') hooks.restart();
    });
    addEventListener('keyup', (event) => this.keys.delete(event.key.toLowerCase()));
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * (canvas.width / rect.width);
      const y = (event.clientY - rect.top) * (canvas.height / rect.height);
      if (event.button === 2) hooks.chalkAt(x, y);
      else hooks.clickAt(x, y);
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }
  get axis() {
    const k = this.keys;
    return {
      x: (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0),
      y: (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0),
    };
  }
}
