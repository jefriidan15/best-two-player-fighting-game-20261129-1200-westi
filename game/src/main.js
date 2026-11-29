// EMBER FISTS — entry point. Owns the canvas, the fixed-timestep loop, the
// title / play / match-over screens, and the ?shot= staging used for screenshots.
// The rules live in combat.js, the drawing in render.js, the keys in input.js.
import { VIEW, STEP } from './config.js';
import { createMatch, stepMatch, startMatch, resetRound, PHASE_INTRO, PHASE_FIGHT, PHASE_ROUND_END, PHASE_MATCH_END } from './combat.js';
import { render, drawTitle } from './render.js';
import { KeyboardInput } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot, createShotMatch } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const statusEl = document.getElementById('status');
const keys = new KeyboardInput();
keys.attach();
const sounds = new SoundBank();

let match = shotName ? createShotMatch() : createMatch(20261129);
let screen = 'title';
let lastEvents = 0;
let accumulator = 0;
let lastTime = performance.now();

if (shotName) {
  // Screenshot mode: stage the scene once, draw it, and stop. No loop, no keys.
  const staged = stageShot(shotName, match);
  screen = staged.screen;
  render(ctx, match, screen);
  document.title = `EMBER FISTS — ${shotName}`;
} else {
  startMatch(match);
  requestAnimationFrame(frame);
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function playEvents() {
  for (let i = lastEvents; i < match.events.length; i += 1) sounds.playEvent(match.events[i]);
  lastEvents = match.events.length;
}

function frame(now) {
  const elapsed = Math.min(0.25, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    tick();
  }
  if (screen === 'title') {
    drawTitle(ctx);
  } else {
    render(ctx, match, 'play');
  }
  requestAnimationFrame(frame);
}

function tick() {
  const inputs = keys.poll();
  if (inputs.p1.jump || inputs.p2.jump || keys.anyKey) sounds.ensure();
  if (keys.restartPressed) {
    match = createMatch(20261129);
    startMatch(match);
    screen = 'play';
    lastEvents = match.events.length;
    setStatus('New match. Ember versus Ash, round 1.');
    return;
  }
  if (screen === 'title') {
    if (keys.enterPressed) {
      screen = 'play';
      sounds.playEvent('fight');
      setStatus('Fight! Ember versus Ash, round 1.');
    }
    return;
  }
  if (match.phase === PHASE_MATCH_END) {
    playEvents();
    setStatus(`${match.matchWinner.def.name} wins the match. Press R to fight again.`);
    return;
  }
  if (match.phase === PHASE_ROUND_END) {
    stepMatch(match, inputs);
    playEvents();
    if (match.phaseTime > 2.2 && match.phase !== PHASE_MATCH_END) {
      match.round += 1;
      resetRound(match);
      lastEvents = match.events.length;
      setStatus(`Round ${match.round}. Fight!`);
    }
    return;
  }
  stepMatch(match, inputs);
  playEvents();
  if (match.phase === PHASE_INTRO && match.phaseTime >= 1.1) setStatus('Fight!');
  if (match.winner) setStatus(`${match.winner.def.name} takes round ${match.round}.`);
}
