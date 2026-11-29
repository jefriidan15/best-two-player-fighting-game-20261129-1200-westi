// EMBER FISTS — arena, timing and balance constants. One job: every number the
// fighters, the round clock and the renderer agree on lives here.
export const VIEW = { width: 1280, height: 480 };
export const STEP = 1 / 60;
export const FLOOR_Y = 400;
export const ARENA = { left: 40, right: 1240 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const GRAVITY = 2400;
export const WALK_SPEED = 260;
export const DASH_SPEED = 720;
export const DASH_TIME = 0.14;
export const JUMP_SPEED = 820;

// Damage, reach and recovery per move. Punch is quick and short, kick is slower
// and longer, the fireball spends meter and crosses the whole arena.
export const MOVES = {
  punch: { damage: 6, range: 64, startup: 0.07, active: 0.08, recover: 0.14, meter: 8, push: 90 },
  kick: { damage: 10, range: 96, startup: 0.12, active: 0.10, recover: 0.24, meter: 12, push: 190 },
  special: { damage: 14, range: 9999, startup: 0.16, active: 0.06, recover: 0.34, meter: -50, push: 240 },
};
export const BLOCK_CHIP = 1;
export const HITSTOP = 0.055;
export const KO_SLOWMO = 1.6;
