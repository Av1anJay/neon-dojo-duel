// Keyboard input for two players on one keyboard. Each pad tracks held keys plus
// one-frame "pressed" edges, so a move comes out on the press and holding a key
// never repeats it. Arrow keys and Space are kept from scrolling the page.

const PREVENT = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);

export const PAD_ONE = {
  left: 'KeyA',
  right: 'KeyD',
  up: 'KeyW',
  down: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  dash: 'KeyH',
};

export const PAD_TWO = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  jab: 'KeyK',
  kick: 'KeyL',
  dash: 'Semicolon',
};

export class Pad {
  constructor(map) {
    this.map = map;
    this.held = new Set();
    this.pressed = new Set();
  }

  /** Wire this pad to the window; returns an unwire function. */
  listen(target = window) {
    const down = (event) => {
      if (PREVENT.has(event.code)) event.preventDefault();
      if (!event.repeat) {
        this.held.add(event.code);
        this.pressed.add(event.code);
      }
    };
    const up = (event) => {
      this.held.delete(event.code);
    };
    const blur = () => {
      this.held.clear();
      this.pressed.clear();
    };
    target.addEventListener('keydown', down);
    target.addEventListener('keyup', up);
    target.addEventListener('blur', blur);
    return () => {
      target.removeEventListener('keydown', down);
      target.removeEventListener('keyup', up);
      target.removeEventListener('blur', blur);
    };
  }

  /** Snapshot the pad for one simulation step, then clear the pressed edges. */
  read() {
    const m = this.map;
    const snap = {
      left: this.held.has(m.left),
      right: this.held.has(m.right),
      up: this.held.has(m.up),
      down: this.held.has(m.down),
      jab: this.pressed.has(m.jab),
      kick: this.pressed.has(m.kick),
      dash: this.pressed.has(m.dash),
    };
    this.pressed.clear();
    return snap;
  }
}

export const NEUTRAL = Object.freeze({
  left: false,
  right: false,
  up: false,
  down: false,
  jab: false,
  kick: false,
  dash: false,
});
