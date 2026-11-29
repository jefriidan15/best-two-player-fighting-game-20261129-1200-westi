// Combat engine: the match state, fixed-step updates, hit resolution, projectiles
// and rounds. Pure logic — no drawing, no sound, no DOM — so the scripted
// screenshot scenes and live play run the exact same rules.
import { STEP, ARENA, FLOOR_Y, ROUND_TIME, ROUNDS_TO_WIN, MAX_HEALTH, MAX_METER, MOVES, BLOCK_CHIP, HITSTOP, KO_SLOWMO } from './config.js';
import { createFighter, stepFighter, startMove, startDash, startJump, fighterCentre } from './fighter.js';
import { createRng } from './rng.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export function createMatch(seed = 20261129) {
  const rng = createRng(seed);
  const embers = [];
  for (let i = 0; i < 70; i += 1) {
    embers.push({ x: rng() * 1280, y: rng() * 480, r: 1 + rng() * 2.6, s: 12 + rng() * 34, drift: (rng() - 0.5) * 22, hue: rng() });
  }
  return {
    seed, rng,
    p1: createFighter('ember', 420, 1),
    p2: createFighter('ash', 780, -1),
    projectiles: [], sparks: [], floats: [],
    embers, time: 0, round: 1, phase: PHASE_INTRO, phaseTime: 0,
    timer: ROUND_TIME, hitstop: 0, shake: 0, slowmo: 0,
    winner: null, matchWinner: null, lastHit: null,
    events: [],
  };
}

function addSpark(m, x, y, color, big) {
  for (let i = 0; i < (big ? 16 : 9); i += 1) {
    const a = m.rng() * Math.PI * 2;
    const sp = 120 + m.rng() * (big ? 420 : 260);
    m.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.28 + m.rng() * 0.22, max: 0.5, color, r: 2 + m.rng() * 3 });
  }
}

function addFloat(m, x, y, text, color) {
  m.floats.push({ x, y, text, color, life: 0.9 });
}

function facingEachOther(m) {
  m.p1.facing = m.p1.x + m.p1.width / 2 < m.p2.x + m.p2.width / 2 ? 1 : -1;
  m.p2.facing = -m.p1.facing;
}

function attackHitbox(f) {
  const m = MOVES[f.move];
  const front = f.facing === 1 ? f.x + f.width : f.x;
  const reach = f.move === 'kick' ? m.range + 14 : m.range;
  return {
    x: f.facing === 1 ? front : front - reach,
    y: f.y + 18, width: reach, height: f.height - 30,
  };
}

function bodiesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function resolveHit(m, attacker, defender) {
  const move = MOVES[attacker.move];
  const box = attackHitbox(attacker);
  const dBox = { x: defender.x, y: defender.y, width: defender.width, height: defender.height };
  const hit = box.x < dBox.x + dBox.width && box.x + box.width > dBox.x && box.y < dBox.y + dBox.height && box.y + box.height > dBox.y;
  if (!hit) return;
  attacker.hasHit = true;
  const blocked = defender.blocking && defender.facing === -attacker.facing && !defender.airborne;
  const dmg = blocked ? BLOCK_CHIP : move.damage;
  defender.health = Math.max(0, defender.health - dmg);
  attacker.meter = Math.min(MAX_METER, attacker.meter + move.meter);
  if (!blocked) defender.meter = Math.min(MAX_METER, defender.meter + 4);
  const cx = defender.facing === 1 ? defender.x : defender.x + defender.width;
  const cy = defender.y + defender.height * 0.45;
  addSpark(m, cx, cy, blocked ? '#9fd8ff' : '#ffd23e', !blocked);
  defender.hitStun = blocked ? 0.08 : 0.22;
  defender.vx = attacker.facing * move.push;
  defender.x += defender.vx * STEP;
  m.hitstop = HITSTOP;
  m.shake = blocked ? 3 : 7;
  m.lastHit = { move: attacker.move, blocked, at: m.time };
  addFloat(m, cx, cy - 26, blocked ? 'BLOCK' : `-${dmg}`, blocked ? '#9fd8ff' : '#ffd23e');
  m.events.push(blocked ? 'block' : 'hit');
  if (defender.health <= 0) endRound(m, attacker);
}

function fireProjectile(m, f) {
  const c = fighterCentre(f);
  m.projectiles.push({
    x: f.facing === 1 ? f.x + f.width + 6 : f.x - 22,
    y: c.y - 6, vx: f.facing * 620, r: 12, owner: f, life: 1.6,
  });
  m.events.push('fireball');
}

function endRound(m, winner) {
  m.phase = PHASE_ROUND_END;
  m.phaseTime = 0;
  m.winner = winner;
  winner.rounds += 1;
  const loser = winner === m.p1 ? m.p2 : m.p1;
  loser.ko = true; loser.state = 'ko'; loser.health = 0;
  m.slowmo = KO_SLOWMO;
  m.shake = 12;
  addSpark(m, loser.x + loser.width / 2, loser.y + 40, '#ffd23e', true);
  m.events.push('ko');
  if (winner.rounds >= ROUNDS_TO_WIN) {
    m.phase = PHASE_MATCH_END;
    m.matchWinner = winner;
  }
}

function endRoundByTime(m) {
  if (m.p1.health === m.p2.health) {
    m.p1.health = Math.max(0, m.p1.health - 1);
    endRound(m, m.p2);
    return;
  }
  endRound(m, m.p1.health > m.p2.health ? m.p1 : m.p2);
}

export function resetRound(m) {
  // Keep the round tally across rounds: snapshot wins before rebuilding fighters.
  const winsP1 = m.p1.rounds;
  const winsP2 = m.p2.rounds;
  m.p1 = createFighter('ember', 420, 1);
  m.p2 = createFighter('ash', 780, -1);
  m.p1.rounds = winsP1;
  m.p2.rounds = winsP2;
  m.projectiles = []; m.sparks = []; m.floats = [];
  m.timer = ROUND_TIME; m.phase = PHASE_INTRO; m.phaseTime = 0;
  m.winner = null; m.hitstop = 0; m.slowmo = 0;
  m.events.push('round');
}

export function startMatch(m) {
  m.roundWinsP1 = 0; m.roundWinsP2 = 0;
  m.p1 = createFighter('ember', 420, 1);
  m.p2 = createFighter('ash', 780, -1);
  m.round = 1; m.phase = PHASE_INTRO; m.phaseTime = 0; m.timer = ROUND_TIME;
  m.winner = null; m.matchWinner = null;
}

/** One fixed step of the match. `inputs` is { p1: {move,block,punch,kick,special,dash,jump}, p2: same }. */
export function stepMatch(m, inputs) {
  m.time += STEP;
  for (const e of m.embers) {
    e.y -= e.s * STEP; e.x += e.drift * STEP;
    if (e.y < -6) { e.y = 486; e.x = m.rng() * 1280; }
  }
  for (const s of m.sparks) { s.x += s.vx * STEP; s.y += s.vy * STEP; s.vy += 500 * STEP; s.life -= STEP; }
  m.sparks = m.sparks.filter((s) => s.life > 0);
  for (const f of m.floats) { f.y -= 42 * STEP; f.life -= STEP; }
  m.floats = m.floats.filter((f) => f.life > 0);
  if (m.shake > 0) m.shake = Math.max(0, m.shake - 40 * STEP);

  if (m.phase === PHASE_INTRO) {
    m.phaseTime += STEP;
    if (m.phaseTime >= 1.1) { m.phase = PHASE_FIGHT; m.phaseTime = 0; m.events.push('fight'); }
    return;
  }
  if (m.phase === PHASE_ROUND_END || m.phase === PHASE_MATCH_END) {
    m.phaseTime += STEP;
    if (m.slowmo > 0) m.slowmo -= STEP;
    return;
  }
  if (m.hitstop > 0) { m.hitstop -= STEP; return; }

  m.timer -= STEP;
  if (m.timer <= 0) { m.timer = 0; endRoundByTime(m); return; }

  const p1 = m.p1; const p2 = m.p2;
  facingEachOther(m);

  for (const [f, inp] of [[p1, inputs.p1], [p2, inputs.p2]]) {
    if (f.hitStun > 0) continue;
    if (inp.dash) startDash(f);
    if (inp.jump) startJump(f);
    if (inp.punch) startMove(f, 'punch');
    else if (inp.kick) startMove(f, 'kick');
    else if (inp.special) startMove(f, 'special');
    if (f.state === 'attack' && f.move === 'special' && !f.hasHit && f.moveTime >= MOVES.special.startup && f.moveTime < MOVES.special.startup + 0.02) {
      fireProjectile(m, f); f.hasHit = true;
    }
  }

  stepFighter(p1, inputs.p1, STEP);
  stepFighter(p2, inputs.p2, STEP);

  // Keep fighters inside the arena and out of each other's bodies.
  for (const f of [p1, p2]) f.x = Math.max(ARENA.left, Math.min(ARENA.right - f.width, f.x));
  if (bodiesOverlap(p1, p2)) {
    const overlap = p1.x < p2.x ? (p1.x + p1.width - p2.x) : (p2.x + p2.width - p1.x);
    const push = overlap / 2 + 0.5;
    if (p1.x < p2.x) { p1.x -= push; p2.x += push; } else { p1.x += push; p2.x -= push; }
    p1.x = Math.max(ARENA.left, Math.min(ARENA.right - p1.width, p1.x));
    p2.x = Math.max(ARENA.left, Math.min(ARENA.right - p2.width, p2.x));
  }

  // Melee hits land during the move's active window, once per swing.
  for (const [a, d] of [[p1, p2], [p2, p1]]) {
    if (a.state === 'attack' && a.move && a.move !== 'special' && !a.hasHit) {
      const mv = MOVES[a.move];
      if (a.moveTime >= mv.startup && a.moveTime <= mv.startup + mv.active) resolveHit(m, a, d);
    }
  }

  // Fireballs travel, hit the other fighter, and die on the arena edge.
  for (const pr of m.projectiles) {
    pr.x += pr.vx * STEP; pr.life -= STEP;
    const other = pr.owner === p1 ? p2 : p1;
    const hit = pr.x + pr.r > other.x && pr.x - pr.r < other.x + other.width && pr.y + pr.r > other.y && pr.y - pr.r < other.y + other.height;
    if (hit) {
      const blocked = other.blocking && other.facing === -pr.owner.facing && !other.airborne;
      const dmg = blocked ? BLOCK_CHIP : MOVES.special.damage;
      other.health = Math.max(0, other.health - dmg);
      addSpark(m, pr.x, pr.y, '#ff7b2f', true);
      other.hitStun = blocked ? 0.08 : 0.25;
      pr.life = 0;
      m.hitstop = HITSTOP; m.shake = 8;
      addFloat(m, pr.x, pr.y - 24, blocked ? 'BLOCK' : `-${dmg}`, blocked ? '#9fd8ff' : '#ffd23e');
      m.events.push(blocked ? 'block' : 'hit');
      if (other.health <= 0) endRound(m, pr.owner);
    }
  }
  m.projectiles = m.projectiles.filter((pr) => pr.life > 0 && pr.x > 0 && pr.x < 1280);
}
