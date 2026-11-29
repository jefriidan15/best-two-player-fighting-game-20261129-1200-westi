// Renderer: everything the player sees, drawn on one 1280x480 canvas. The lava
// arena, the two fighters' vector bodies, health bars, meters, sparks and the
// round banners. No images, no fonts from the network — shapes and system fonts.
import { VIEW, FLOOR_Y, MAX_HEALTH, MAX_METER, MOVES } from './config.js';
import { PHASE_INTRO, PHASE_FIGHT, PHASE_ROUND_END, PHASE_MATCH_END } from './combat.js';
import { fighterCentre } from './fighter.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, m) {
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, '#1a0b12');
  g.addColorStop(0.55, '#3d130c');
  g.addColorStop(1, '#12060a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 480);

  // Volcano silhouette and glow.
  ctx.fillStyle = '#241016';
  ctx.beginPath();
  ctx.moveTo(0, 400); ctx.lineTo(180, 210); ctx.lineTo(300, 210); ctx.lineTo(420, 400); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(880, 400); ctx.lineTo(1010, 230); ctx.lineTo(1120, 230); ctx.lineTo(1280, 400); ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(640, 150, 10, 640, 150, 260);
  glow.addColorStop(0, 'rgba(255,120,40,0.55)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(340, 0, 600, 330);
  ctx.fillStyle = '#ff8c2f';
  ctx.beginPath(); ctx.ellipse(640, 148, 52, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.ellipse(640, 146, 30, 8, 0, 0, Math.PI * 2); ctx.fill();

  // Rocky pillars at the edges.
  ctx.fillStyle = '#2c1410';
  ctx.fillRect(28, 240, 46, 160);
  ctx.fillRect(1206, 260, 46, 140);
  ctx.fillStyle = '#3a1c12';
  ctx.fillRect(28, 240, 46, 12);
  ctx.fillRect(1206, 260, 46, 12);

  // Lava floor with a bright seam.
  const lava = ctx.createLinearGradient(0, FLOOR_Y, 0, 480);
  lava.addColorStop(0, '#ff6a1f');
  lava.addColorStop(0.25, '#e83e0d');
  lava.addColorStop(1, '#5c0f02');
  ctx.fillStyle = lava;
  ctx.fillRect(0, FLOOR_Y, 1280, 80);
  ctx.fillStyle = 'rgba(255,210,62,0.85)';
  ctx.fillRect(0, FLOOR_Y, 1280, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, FLOOR_Y + 46, 1280, 34);

  // Drifting embers.
  for (const e of m.embers) {
    ctx.fillStyle = e.hue > 0.5 ? 'rgba(255,190,80,0.9)' : 'rgba(255,110,40,0.85)';
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHealthBar(ctx, f, x, y, w, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 5); ctx.fill();
  ctx.fillStyle = '#3a0a08';
  ctx.fillRect(x, y, w, 20);
  const frac = Math.max(0, f.health / MAX_HEALTH);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (f.kind === 'ember') { grad.addColorStop(0, '#ffb02e'); grad.addColorStop(1, '#ff4d00'); }
  else { grad.addColorStop(0, '#9fd8ff'); grad.addColorStop(1, '#3f7fd0'); }
  const bw = Math.round(w * frac);
  if (flip) ctx.fillStyle = grad, ctx.fillRect(x + w - bw, y, bw, 20);
  else { ctx.fillStyle = grad; ctx.fillRect(x, y, bw, 20); }
  // Damage flash edge when health is low.
  if (frac < 0.25) {
    ctx.strokeStyle = 'rgba(255,60,40,0.9)'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, 20);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(`${f.def.name}  ${Math.ceil(f.health)}`, flip ? x + w : x, y + 40);
}

function drawMeter(ctx, f, x, y, w, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 2, y - 2, w + 4, 12, 4); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, 8);
  const frac = f.meter / MAX_METER;
  ctx.fillStyle = f.meter >= 50 ? '#ffd23e' : '#ff8c2f';
  const bw = Math.round(w * frac);
  if (flip) ctx.fillRect(x + w - bw, y, bw, 8);
  else ctx.fillRect(x, y, bw, 8);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(f.meter >= 50 ? 'SPECIAL READY' : 'SPECIAL', flip ? x + w : x, y + 24);
}

function drawRoundPips(ctx, f, cx, y) {
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc(cx + (i - 0.5) * 22, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < f.rounds ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

function drawHud(ctx, m) {
  drawHealthBar(ctx, m.p1, 30, 22, 480, false);
  drawHealthBar(ctx, m.p2, 770, 22, 480, true);
  drawMeter(ctx, m.p1, 30, 70, 220, false);
  drawMeter(ctx, m.p2, 1030, 70, 220, true);
  drawRoundPips(ctx, m.p1, 560, 34);
  drawRoundPips(ctx, m.p2, 720, 34);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(m.timer)), 640, 52);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(`ROUND ${m.round}  ·  FIRST TO ${2}`, 640, 72);
}

function drawFighter(ctx, f, m) {
  const c = fighterCentre(f);
  const dir = f.facing;
  const flash = f.flash > 0;
  const skin = flash ? '#ffffff' : f.def.skin;
  const dark = flash ? '#dddddd' : f.def.dark;
  const cloth = flash ? '#ffffff' : f.def.cloth;
  const trim = f.def.trim;
  ctx.save();
  ctx.translate(f.x + f.width / 2, f.y + f.height);
  ctx.scale(dir, 1);
  const bob = f.state === 'walk' ? Math.sin(f.walkPhase) * 2 : 0;
  const lean = f.state === 'dash' ? 0.22 : f.state === 'block' ? -0.1 : 0.06;
  ctx.rotate(lean);
  if (f.ko) ctx.rotate(1.35);
  const h = f.height;
  const w = f.width;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 2, w * 0.62, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Back leg, front leg.
  ctx.fillStyle = dark;
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 9 : 0;
  ctx.fillRect(-w * 0.32 + step * 0.4, -h * 0.34, w * 0.2, h * 0.34);
  ctx.fillRect(w * 0.1 - step * 0.4, -h * 0.34, w * 0.2, h * 0.34);

  // Torso.
  ctx.fillStyle = cloth;
  roundRect(ctx, -w * 0.36, -h * 0.78 + bob, w * 0.72, h * 0.48, 8); ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-w * 0.36, -h * 0.52 + bob, w * 0.72, 4);

  // Head + crest (flame for Ember, hood for Ash).
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(2, -h * 0.86 + bob, w * 0.24, 0, Math.PI * 2); ctx.fill();
  if (f.def.crest === 'flame') {
    ctx.fillStyle = '#ffcf3d';
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, -h * 0.98 + bob);
    ctx.quadraticCurveTo(w * 0.05, -h * 1.18 + bob, w * 0.22, -h * 0.98 + bob);
    ctx.quadraticCurveTo(w * 0.05, -h * 1.04 + bob, -w * 0.2, -h * 0.98 + bob);
    ctx.fill();
  } else {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -h * 0.82 + bob);
    ctx.quadraticCurveTo(0, -h * 1.12 + bob, w * 0.3, -h * 0.82 + bob);
    ctx.closePath(); ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1a0b12';
  ctx.fillRect(w * 0.08, -h * 0.88 + bob, 5, 3);

  // Arms: pose depends on the fighter's state.
  const armY = -h * 0.66 + bob;
  if (f.state === 'block') {
    ctx.fillStyle = skin;
    ctx.fillRect(-w * 0.1, armY - 4, w * 0.62, 9);
    ctx.fillRect(-w * 0.1, armY + 8, w * 0.58, 9);
    ctx.fillStyle = trim;
    ctx.fillRect(w * 0.42, armY - 4, 6, 21);
  } else if (f.state === 'attack' && f.move) {
    const mv = MOVES[f.move];
    const ext = f.moveTime < mv.startup ? 0.25 : f.moveTime < mv.startup + mv.active ? 1 : 0.5;
    const reach = (f.move === 'kick' ? 58 : 40) * ext;
    ctx.fillStyle = skin;
    if (f.move === 'kick') {
      ctx.fillRect(-w * 0.1, -h * 0.3, w * 0.3 + reach, 11);
      ctx.fillStyle = dark;
      ctx.fillRect(w * 0.1 + reach - 4, -h * 0.3, 12, 11);
    } else {
      ctx.fillRect(-w * 0.1, armY, w * 0.3 + reach, 10);
      ctx.fillStyle = trim;
      ctx.fillRect(w * 0.12 + reach - 4, armY, 10, 10);
    }
    // Guard arm stays up.
    ctx.fillStyle = skin;
    ctx.fillRect(-w * 0.28, armY + 12, w * 0.34, 9);
  } else {
    ctx.fillStyle = skin;
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 6 : 0;
    ctx.fillRect(-w * 0.34, armY + swing * 0.4, w * 0.3, 9);
    ctx.fillRect(w * 0.08, armY - swing * 0.4, w * 0.3, 9);
  }
  ctx.restore();

  // Name tag under the fighter.
  ctx.fillStyle = f.kind === 'ember' ? '#ffb02e' : '#9fd8ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(f.def.name, c.x, FLOOR_Y + 22);
  void m;
}

function drawProjectiles(ctx, m) {
  for (const pr of m.projectiles) {
    const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.r + 10);
    g.addColorStop(0, 'rgba(255,220,90,0.95)');
    g.addColorStop(0.5, 'rgba(255,110,30,0.8)');
    g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r + 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff2b0';
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r * 0.55, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSparks(ctx, m) {
  for (const s of m.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.max);
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, m) {
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of m.floats) {
    ctx.globalAlpha = Math.max(0, f.life / 0.9);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function banner(ctx, big, small, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 150, 1280, 130);
  ctx.fillStyle = color;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(big, 640, 220);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(small, 640, 258);
  ctx.restore();
}

function drawControls(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 440, 1280, 40);
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1 EMBER — A/D move · W jump · S block · F punch · G kick · H special · V dash', 640, 458);
  ctx.fillText('P2 ASH — ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; special · . dash      ENTER start · R restart · M mute', 640, 474);
}

export function drawTitle(ctx) {
  ctx.fillStyle = '#1a0b12';
  ctx.fillRect(0, 0, 1280, 480);
  const g = ctx.createRadialGradient(640, 180, 20, 640, 180, 420);
  g.addColorStop(0, 'rgba(255,110,30,0.5)');
  g.addColorStop(1, 'rgba(255,110,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 480);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8c2f';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('EMBER FISTS', 640, 190);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('TWO-PLAYER FIGHTING IN THE LAVA ARENA', 640, 232);
  ctx.fillStyle = '#fff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('EMBER the flame fighter  vs  ASH the cinder fighter — best of 3 rounds', 640, 280);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO FIGHT', 640, 340);
  ctx.fillStyle = '#c9c9c9';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special · V dash', 640, 392);
  ctx.fillText('P2: Arrows move/jump/block · K punch · L kick · ; special · . dash', 640, 416);
  ctx.fillText('Block beats punches · Kick out-ranges punch · Full meter fires a fireball', 640, 448);
}

/** Draw one frame of the match. `screen` is 'title' | 'play' | 'over'. */
export function render(ctx, m, screen) {
  ctx.save();
  if (m.shake > 0) ctx.translate((m.rng() - 0.5) * m.shake, (m.rng() - 0.5) * m.shake);
  if (screen === 'title') { drawTitle(ctx); ctx.restore(); return; }
  drawBackground(ctx, m);
  drawHud(ctx, m);
  drawFighter(ctx, m.p1, m);
  drawFighter(ctx, m.p2, m);
  drawProjectiles(ctx, m);
  drawSparks(ctx, m);
  drawFloats(ctx, m);
  drawControls(ctx);
  if (m.phase === PHASE_INTRO && m.phaseTime < 1.1) {
    banner(ctx, `ROUND ${m.round}`, `${m.p1.def.name}  vs  ${m.p2.def.name}`, '#ffd23e');
  } else if (m.phase === PHASE_ROUND_END && m.matchWinner === null) {
    const w = m.winner;
    banner(ctx, 'K.O.!', `${w.def.name} TAKES ROUND ${m.round}`, w.kind === 'ember' ? '#ff8c2f' : '#9fd8ff');
  } else if (m.phase === PHASE_MATCH_END) {
    const w = m.matchWinner;
    banner(ctx, `${w.def.name} WINS!`, `Best of 3 — press R to fight again`, w.kind === 'ember' ? '#ff8c2f' : '#9fd8ff');
  }
  ctx.restore();
}
