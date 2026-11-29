// Screenshot scenes: each one plays the real rules forward from a fresh match
// for a fixed number of steps, steered by scripted inputs, so the frame is what
// a short real game looks like and the same seed always gives the same frame.
// ?shot=faceoff | brawl | special | ko
import { STEP } from './config.js';
import { createMatch, stepMatch, PHASE_FIGHT } from './combat.js';
import { scriptedInputs } from './input.js';

const EMPTY = { move: 0, block: false, punch: false, kick: false, special: false, dash: false, jump: false };
const IDLE = { p1: { ...EMPTY }, p2: { ...EMPTY } };

function runFor(match, seconds, kind) {
  // First let the ROUND banner intro finish (inputs are ignored there), then
  // run the scripted clock from the start of the fight.
  while (match.phase !== PHASE_FIGHT) stepMatch(match, { p1: { ...EMPTY }, p2: { ...EMPTY } });
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const t = i * STEP;
    stepMatch(match, kind ? scriptedInputs(kind, t) : IDLE);
  }
}

function forceKo(match) {
  // Weaken Ash so the scripted combo finishes the round on screen.
  match.p2.health = 18;
}

/**
 * Set `match` to the named scene and return the screen to draw over it.
 * faceoff: title pose, fighters squared up. brawl: a kick lands with sparks.
 * special: a fireball crosses the arena. ko: the round ends with a K.O. banner.
 */
export function stageShot(name, match) {
  if (name === 'brawl') {
    // Stop mid-kick: the leg is out and the hit spark is on screen.
    runFor(match, 1.56, 'brawl');
    return { screen: 'play' };
  }
  if (name === 'special') {
    // Give Ember a full meter first, then let the script fire the fireball.
    match.p1.meter = 100;
    runFor(match, 0.85, 'special');
    return { screen: 'play' };
  }
  if (name === 'ko') {
    forceKo(match);
    runFor(match, 3.4, 'ko');
    return { screen: 'play' };
  }
  // faceoff (default): stop mid-intro so the ROUND 1 banner is on screen.
  const steps = Math.round(0.6 / STEP);
  for (let i = 0; i < steps; i += 1) stepMatch(match, IDLE);
  return { screen: 'play' };
}

export function createShotMatch() {
  const match = createMatch(20261129);
  return match;
}

export { PHASE_FIGHT };
