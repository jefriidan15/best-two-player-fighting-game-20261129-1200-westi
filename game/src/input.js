// Keyboard input: two players on one keyboard. Edge-triggered actions (punch,
// kick, special, dash, jump) fire once per key press; held keys steer and block.
// P1: A/D move, W jump, S block, F punch, G kick, H special, V dash.
// P2: Arrows move/jump/block, K punch, L kick, ; special, . dash.
const P1_KEYS = {
  KeyA: 'moveLeft', KeyD: 'moveRight', KeyW: 'jump', KeyS: 'block',
  KeyF: 'punch', KeyG: 'kick', KeyH: 'special', KeyV: 'dash',
};
const P2_KEYS = {
  ArrowLeft: 'moveLeft', ArrowRight: 'moveRight', ArrowUp: 'jump', ArrowDown: 'block',
  KeyK: 'punch', KeyL: 'kick', Semicolon: 'special', Period: 'dash',
};

function emptyInput() {
  return { move: 0, block: false, punch: false, kick: false, special: false, dash: false, jump: false };
}

export class KeyboardInput {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.p1 = emptyInput();
    this.p2 = emptyInput();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
      if (event.code.startsWith('Arrow')) event.preventDefault();
    };
    this.onKeyUp = (event) => this.held.delete(event.code);
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  /** Read held + just-pressed keys into fresh per-player inputs. Call once per step. */
  poll() {
    const read = (map) => {
      const input = emptyInput();
      const held = (name) => this.pressed.has(name) || this.held.has(name);
      const hit = (name) => this.pressed.has(name);
      input.move = (held(Object.keys(map).find((k) => map[k] === 'moveRight')) ? 1 : 0)
        - (held(Object.keys(map).find((k) => map[k] === 'moveLeft')) ? 1 : 0);
      input.block = held(Object.keys(map).find((k) => map[k] === 'block'));
      input.punch = hit(Object.keys(map).find((k) => map[k] === 'punch'));
      input.kick = hit(Object.keys(map).find((k) => map[k] === 'kick'));
      input.special = hit(Object.keys(map).find((k) => map[k] === 'special'));
      input.dash = hit(Object.keys(map).find((k) => map[k] === 'dash'));
      input.jump = hit(Object.keys(map).find((k) => map[k] === 'jump'));
      return input;
    };
    this.p1 = read(P1_KEYS);
    this.p2 = read(P2_KEYS);
    this.pressed.clear();
    return { p1: this.p1, p2: this.p2 };
  }

  get anyKey() {
    return this.pressed.size > 0;
  }

  get enterPressed() {
    return this.pressed.has('Enter') || this.pressed.has('NumpadEnter');
  }

  get restartPressed() {
    return this.pressed.has('KeyR');
  }
}

// Scripted inputs for the deterministic screenshot scenes: a function of the
// match time that returns the same { p1, p2 } inputs every run.
export function scriptedInputs(kind, time) {
  const idle = () => emptyInput();
  const p1 = emptyInput();
  const p2 = emptyInput();
  if (kind === 'brawl') {
    // Both walk toward each other, then P1 throws a kick as they meet.
    if (time < 1.4) { p1.move = 1; p2.move = -1; }
    else if (time < 1.5) { p1.kick = true; }
    else if (time < 1.7) { p1.move = 1; }
    else if (time < 1.85) { p2.punch = true; p1.block = true; }
    else if (time < 2.1) { p2.move = 1; p1.move = -1; }
  } else if (kind === 'special') {
    // Keep the distance: Ember fires from range while Ash holds block, so the
    // frame catches the fireball mid-flight across the arena.
    if (time < 0.5) { p2.move = -1; }
    else if (time < 0.66) { p1.special = true; p2.block = true; }
    else if (time < 1.0) { p2.block = true; }
  } else if (kind === 'ko') {
    // P1 rushes in and lands a full combo until P2 falls.
    if (time < 0.8) { p1.move = 1; }
    else if (time < 0.9) { p1.kick = true; }
    else if (time < 1.2) { p1.move = 1; p2.move = -1; }
    else if (time < 1.3) { p1.punch = true; }
    else if (time < 1.6) { p1.move = 1; }
    else if (time < 1.75) { p1.kick = true; }
    else if (time < 2.1) { p1.move = 1; }
    else if (time < 2.25) { p1.special = true; }
    else if (time < 2.6) { p1.move = 1; }
    else if (time < 2.75) { p1.punch = true; }
  }
  void idle;
  return { p1, p2 };
}
