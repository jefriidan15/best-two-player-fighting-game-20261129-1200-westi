// Fighters: who they are, their bodies, and how they move. Ember is tall with a
// flame crest and long reach; Ash is short, hooded, and quicker on the dash.
// A fighter is plain data; the engine in combat.js moves it, render.js draws it.
import { FLOOR_Y, MAX_HEALTH, MAX_METER, WALK_SPEED, DASH_SPEED, DASH_TIME, JUMP_SPEED, GRAVITY, MOVES } from './config.js';

export const FIGHTER_DEFS = {
  ember: {
    name: 'EMBER', title: 'Flame of the Forge', width: 52, height: 118,
    skin: '#e8632c', dark: '#8f2f0e', cloth: '#f5a623', trim: '#ffe08a',
    speed: 1.0, crest: 'flame',
  },
  ash: {
    name: 'ASH', title: 'Cinder of the Deep', width: 46, height: 100,
    skin: '#7d8aa5', dark: '#3a4358', cloth: '#4a6fa5', trim: '#9fd8ff',
    speed: 1.06, crest: 'hood',
  },
};

export function createFighter(kind, x, facing) {
  const def = FIGHTER_DEFS[kind];
  return {
    kind, def, x, y: FLOOR_Y - def.height, vx: 0, vy: 0, facing,
    width: def.width, height: def.height,
    health: MAX_HEALTH, meter: 0, rounds: 0,
    state: 'idle', stateTime: 0, move: null, moveTime: 0, hasHit: false,
    blocking: false, dashing: 0, dashCooldown: 0, airborne: false,
    hitStun: 0, flash: 0, ko: false, walkPhase: 0,
  };
}

export function fighterCentre(f) {
  return { x: f.x + f.width / 2, y: f.y + f.height / 2 };
}

export function startMove(f, name) {
  if (f.state !== 'idle' && f.state !== 'walk' && f.state !== 'block') return false;
  if (f.airborne) return false;
  const move = MOVES[name];
  if (name === 'special' && f.meter < 50) return false;
  if (name === 'special') f.meter -= 50;
  f.move = name; f.moveTime = 0; f.hasHit = false; f.state = 'attack';
  return true;
}

export function startDash(f) {
  if (f.dashing > 0 || f.dashCooldown > 0 || f.airborne) return false;
  if (f.state === 'attack') return false;
  f.dashing = DASH_TIME; f.dashCooldown = 0.55; f.state = 'dash';
  return true;
}

export function startJump(f) {
  if (f.airborne || f.state === 'attack') return false;
  f.vy = -JUMP_SPEED; f.airborne = true; f.state = 'jump';
  return true;
}

/** Advance one fighter's body for a fixed step. Returns nothing; combat.js decides hits. */
export function stepFighter(f, input, dt) {
  f.stateTime += dt;
  if (f.flash > 0) f.flash -= dt;
  if (f.hitStun > 0) {
    f.hitStun -= dt;
    f.state = 'hurt';
  }
  if (f.dashCooldown > 0) f.dashCooldown -= dt;

  if (f.state === 'attack' && f.move) {
    f.moveTime += dt;
    const m = MOVES[f.move];
    if (f.moveTime >= m.startup + m.active + m.recover) {
      f.move = null; f.state = 'idle'; f.stateTime = 0;
    }
    f.vx = 0;
  } else if (f.dashing > 0) {
    f.dashing -= dt;
    f.vx = f.facing * DASH_SPEED;
    if (f.dashing <= 0) { f.state = 'idle'; f.stateTime = 0; }
  } else if (f.hitStun > 0) {
    f.vx *= 0.8;
  } else if (f.airborne) {
    f.vx = input.move * WALK_SPEED * f.def.speed;
  } else if (input.block) {
    f.state = 'block'; f.blocking = true; f.vx = 0;
  } else if (input.move !== 0) {
    f.state = 'walk'; f.blocking = false;
    f.vx = input.move * WALK_SPEED * f.def.speed;
    f.walkPhase += dt * 11;
  } else {
    f.state = 'idle'; f.blocking = false; f.vx = 0;
  }
  if (!input.block) f.blocking = false;

  if (f.airborne) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= FLOOR_Y - f.height) {
      f.y = FLOOR_Y - f.height; f.vy = 0; f.airborne = false;
      if (f.state === 'jump') { f.state = 'idle'; f.stateTime = 0; }
    }
  }
  f.x += f.vx * dt;
}
