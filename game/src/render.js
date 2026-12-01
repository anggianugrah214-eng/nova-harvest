// Everything the eye sees: a pre-rendered neon backdrop, sprites baked once to offscreen
// canvases (glow included, so the frame itself is cheap drawImage calls), the HUD, and the
// title, pause and game-over screens. All drawing happens in field units (960x600).
import { EMBER, ENEMIES, FIELD, PLAYER, POWERUPS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const FONT_TITLE = '700 64px "Arial Black", Arial, sans-serif';
const FONT_BANNER = '700 44px "Arial Black", Arial, sans-serif';
const FONT_HUD = '700 15px ui-monospace, Menlo, Consolas, monospace';
const FONT_SCORE = '700 30px ui-monospace, Menlo, Consolas, monospace';
const FONT_BODY = '15px ui-monospace, Menlo, Consolas, monospace';
const FONT_SMALL = '12px ui-monospace, Menlo, Consolas, monospace';

const POWERUP_STYLE = {
  spread: { label: 'TRIPLE', color: '#ffb020' },
  rapid: { label: 'RAPID', color: '#4dd8ff' },
  shield: { label: 'SHIELD', color: '#7df9ff' },
  magnet: { label: 'MAGNET', color: '#b678ff' },
};

/** Bake one sprite: draw `draw` into a padded canvas with its glow, return the canvas. */
function bakeSprite(size, glow, draw) {
  const pad = size;
  const canvas = document.createElement('canvas');
  canvas.width = size + pad * 2;
  canvas.height = size + pad * 2;
  const g = canvas.getContext('2d');
  g.translate(pad + size / 2, pad + size / 2);
  g.shadowColor = glow;
  g.shadowBlur = size * 0.55;
  draw(g, size);
  return canvas;
}

function drawSprite(ctx, sprite, x, y, angle, scale = 1) {
  const w = sprite.width * scale;
  const h = sprite.height * scale;
  ctx.save();
  ctx.translate(x, y);
  if (angle !== 0) ctx.rotate(angle);
  ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function makeSprites() {
  const sprites = {};
  // The harvester: a swept dart with a bright cockpit.
  sprites.ship = bakeSprite(PLAYER.radius * 2, '#4dd8ff', (g, s) => {
    const r = s / 2;
    g.fillStyle = '#dff6ff';
    g.beginPath();
    g.moveTo(r + 4, 0);
    g.lineTo(-r, r * 0.75);
    g.lineTo(-r * 0.45, 0);
    g.lineTo(-r, -r * 0.75);
    g.closePath();
    g.fill();
    g.fillStyle = '#0b2233';
    g.beginPath();
    g.arc(r * 0.25, 0, r * 0.28, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#4dd8ff';
    g.beginPath();
    g.arc(r * 0.25, 0, r * 0.14, 0, Math.PI * 2);
    g.fill();
  });
  // Mite: a spiked pink orb.
  sprites.mite = bakeSprite(ENEMIES.mite.radius * 2, ENEMIES.mite.glow, (g, s) => {
    const r = s / 2;
    g.fillStyle = ENEMIES.mite.color;
    g.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const outer = i % 2 === 0 ? r : r * 0.55;
      const x = Math.cos(a) * outer;
      const y = Math.sin(a) * outer;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.fillStyle = '#2a0610';
    g.beginPath();
    g.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    g.fill();
  });
  // Dart: an amber arrowhead that telegraphs its lunge.
  sprites.dart = bakeSprite(ENEMIES.dart.radius * 2, ENEMIES.dart.glow, (g, s) => {
    const r = s / 2;
    g.fillStyle = ENEMIES.dart.color;
    g.beginPath();
    g.moveTo(r + 3, 0);
    g.lineTo(-r, r * 0.8);
    g.lineTo(-r * 0.3, 0);
    g.lineTo(-r, -r * 0.8);
    g.closePath();
    g.fill();
    g.fillStyle = '#3a2400';
    g.beginPath();
    g.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    g.fill();
  });
  // Splitter: a violet hex with a bright core.
  sprites.splitter = bakeSprite(ENEMIES.splitter.radius * 2, ENEMIES.splitter.glow, (g, s) => {
    const r = s / 2;
    g.fillStyle = ENEMIES.splitter.color;
    g.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.fillStyle = '#1c0a33';
    g.beginPath();
    g.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e8d5ff';
    g.beginPath();
    g.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    g.fill();
  });
  // Bulwark: a heavy cyan octagon with an armour ring.
  sprites.bulwark = bakeSprite(ENEMIES.bulwark.radius * 2, ENEMIES.bulwark.glow, (g, s) => {
    const r = s / 2;
    g.fillStyle = ENEMIES.bulwark.color;
    g.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.strokeStyle = '#062a3a';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#062a3a';
    g.beginPath();
    g.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    g.fill();
  });
  // Ember: a green shard, the thing the whole game is about.
  sprites.ember = bakeSprite(EMBER.radius * 2 + 8, '#7dff9e', (g, s) => {
    const r = s / 2;
    g.fillStyle = '#7dff9e';
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r * 0.62, 0);
    g.lineTo(0, r);
    g.lineTo(-r * 0.62, 0);
    g.closePath();
    g.fill();
    g.fillStyle = '#eafff0';
    g.beginPath();
    g.moveTo(0, -r * 0.45);
    g.lineTo(r * 0.28, 0);
    g.lineTo(0, r * 0.45);
    g.lineTo(-r * 0.28, 0);
    g.closePath();
    g.fill();
  });
  // Bullet: a hot yellow capsule.
  sprites.bullet = bakeSprite(10, '#ffe066', (g) => {
    g.fillStyle = '#fff3b0';
    g.beginPath();
    g.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2);
    g.fill();
  });
  // Powerups: a ringed token with its initial.
  for (const kind of POWERUPS.kinds) {
    const style = POWERUP_STYLE[kind];
    sprites[`power_${kind}`] = bakeSprite(34, style.color, (g, s) => {
      const r = s / 2 - 6;
      g.fillStyle = '#0a0f1e';
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = style.color;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = style.color;
      g.font = '700 13px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(style.label[0], 0, 1);
    });
  }
  return sprites;
}

/** The backdrop: nebula blobs and three layers of stars, baked once. */
function makeBackdrop() {
  const canvas = document.createElement('canvas');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const g = canvas.getContext('2d');
  g.fillStyle = '#05060f';
  g.fillRect(0, 0, FIELD.width, FIELD.height);
  const blobs = [
    { x: 180, y: 120, r: 260, color: 'rgba(64, 32, 120, 0.55)' },
    { x: 820, y: 480, r: 300, color: 'rgba(8, 80, 110, 0.5)' },
    { x: 760, y: 90, r: 200, color: 'rgba(120, 24, 64, 0.35)' },
    { x: 120, y: 520, r: 180, color: 'rgba(16, 90, 60, 0.3)' },
  ];
  for (const blob of blobs) {
    const grad = g.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
    grad.addColorStop(0, blob.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(blob.x - blob.r, blob.y - blob.r, blob.r * 2, blob.r * 2);
  }
  // Stars, three depths: the dim ones twinkle, the bright ones stay put.
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let layer = 0; layer < 3; layer += 1) {
    const count = 70 - layer * 15;
    for (let i = 0; i < count; i += 1) {
      const x = rand() * FIELD.width;
      const y = rand() * FIELD.height;
      const r = 0.6 + layer * 0.5 + rand() * 0.7;
      g.fillStyle = `rgba(255,255,255,${0.25 + layer * 0.25 + rand() * 0.3})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  // A faint grid, so motion reads at a glance.
  g.strokeStyle = 'rgba(120, 180, 255, 0.05)';
  g.lineWidth = 1;
  for (let x = 0; x <= FIELD.width; x += 60) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, FIELD.height);
    g.stroke();
  }
  for (let y = 0; y <= FIELD.height; y += 60) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(FIELD.width, y);
    g.stroke();
  }
  return canvas;
}

export function makeRenderer() {
  return {
    sprites: makeSprites(),
    backdrop: makeBackdrop(),
  };
}

function drawHud(ctx, state, view) {
  const player = state.player;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, 48);
  ctx.strokeStyle = 'rgba(120, 180, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 48.5);
  ctx.lineTo(FIELD.width, 48.5);
  ctx.stroke();
  // Lives, top-left: hull icons and the shield.
  ctx.fillStyle = '#9fb4ff';
  ctx.font = FONT_HUD;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('HULL', 14, 25);
  for (let i = 0; i < PLAYER.lives; i += 1) {
    const x = 66 + i * 24;
    const y = 25;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = i < player.lives ? '#4dd8ff' : 'rgba(120,140,180,0.25)';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-7, 6);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (player.shield) {
    ctx.fillStyle = '#7df9ff';
    ctx.fillText('SHIELD', 66 + PLAYER.lives * 24 + 8, 25);
  }
  // Score, top-centre, with the multiplier beside it.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_SCORE;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 24);
  ctx.font = FONT_HUD;
  ctx.fillStyle = state.multiplier > 1 ? '#7dff9e' : '#8fa3c8';
  ctx.fillText(`x${state.multiplier.toFixed(2).replace(/\.?0+$/, '')}`, FIELD.width / 2 + 108, 25);
  // Wave and foes, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe066';
  ctx.font = FONT_HUD;
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 14, 17);
  ctx.fillStyle = '#9fb4ff';
  ctx.fillText(`FOES ${state.enemies.length + state.spawnQueue.length}`, FIELD.width - 14, 35);
  // Nova charges, bottom-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb4ff';
  ctx.font = FONT_HUD;
  ctx.fillText('NOVA', 14, FIELD.height - 24);
  for (let i = 0; i < PLAYER.novaMax; i += 1) {
    const x = 66 + i * 22;
    const y = FIELD.height - 24;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < player.nova ? '#b678ff' : 'rgba(120,140,180,0.25)';
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(159, 180, 255, 0.6)';
  ctx.font = FONT_SMALL;
  ctx.fillText('SHIFT', 66 + PLAYER.novaMax * 22 + 8, FIELD.height - 24);
  // Active powerups, bottom-right, with seconds left.
  let px = FIELD.width - 14;
  ctx.textAlign = 'right';
  for (const kind of POWERUPS.kinds) {
    let until = 0;
    if (kind === 'spread') until = player.spreadUntil;
    if (kind === 'rapid') until = player.rapidUntil;
    if (kind === 'magnet') until = player.magnetUntil;
    if (kind === 'shield') continue;
    const left = until - state.time;
    if (left > 0) {
      const style = POWERUP_STYLE[kind];
      ctx.fillStyle = style.color;
      ctx.font = FONT_HUD;
      ctx.fillText(`${style.label} ${Math.ceil(left)}s`, px, FIELD.height - 24);
      px -= ctx.measureText(`${style.label} ${Math.ceil(left)}s`).width + 18;
    }
  }
  if (view.muted) {
    ctx.fillStyle = 'rgba(159, 180, 255, 0.8)';
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'right';
    ctx.fillText('MUTED (M)', FIELD.width - 14, FIELD.height - 44);
  }
  ctx.restore();
}

function drawEntities(ctx, renderer, state) {
  const sprites = renderer.sprites;
  // Embers first, under everything that hunts them.
  for (const ember of state.embers) {
    const blink = ember.life < EMBER.blinkSeconds ? (Math.sin(state.time * 16) > 0 ? 1 : 0.35) : 1;
    ctx.globalAlpha = blink;
    drawSprite(ctx, sprites.ember, ember.x, ember.y, state.time * 2 + ember.x, 1);
    ctx.globalAlpha = 1;
  }
  for (const power of state.powerups) {
    const blink = power.life < 2 ? (Math.sin(state.time * 16) > 0 ? 1 : 0.4) : 1;
    ctx.globalAlpha = blink;
    drawSprite(ctx, sprites[`power_${power.kind}`], power.x, power.y, 0, 1);
    ctx.globalAlpha = 1;
  }
  for (const bullet of state.bullets) {
    drawSprite(ctx, sprites.bullet, bullet.x, bullet.y, Math.atan2(bullet.vy, bullet.vx), 1);
  }
  for (const enemy of state.enemies) {
    const angle = enemy.kind === 'dart' && enemy.mode !== 'chase'
      ? Math.atan2(enemy.vy, enemy.vx)
      : Math.atan2(state.player.y - enemy.y, state.player.x - enemy.x);
    const flash = enemy.flash > 0;
    const windup = enemy.kind === 'dart' && enemy.mode === 'windup';
    const scale = windup ? 1 + 0.18 * Math.sin(state.time * 30) : 1;
    ctx.save();
    if (flash) ctx.globalAlpha = 0.6;
    drawSprite(ctx, sprites[enemy.kind], enemy.x, enemy.y, enemy.kind === 'mite' ? state.time * 1.5 + enemy.seed * 6 : angle, scale);
    ctx.restore();
    if (enemy.maxHp > 1) {
      const w = enemy.radius * 1.6;
      ctx.fillStyle = 'rgba(10,16,30,0.8)';
      ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w, 4);
      ctx.fillStyle = enemy.kind === 'bulwark' ? '#4dd8ff' : '#b678ff';
      ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w * (enemy.hp / enemy.maxHp), 4);
    }
  }
  // The player, blinking while invulnerable so the grace period is visible.
  const player = state.player;
  if (!state.over) {
    const blink = player.invulnerable > 0 ? (Math.sin(state.time * 24) > 0 ? 1 : 0.25) : 1;
    ctx.globalAlpha = blink;
    // Engine flare opposite the aim.
    const flare = 0.6 + 0.4 * Math.sin(state.time * 31);
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.fillStyle = `rgba(255, 176, 32, ${0.5 * flare})`;
    ctx.beginPath();
    ctx.moveTo(-player.radius - 2, 4);
    ctx.lineTo(-player.radius - 10 - 6 * flare, 0);
    ctx.lineTo(-player.radius - 2, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    drawSprite(ctx, sprites.ship, player.x, player.y, player.angle, 1);
    ctx.globalAlpha = 1;
    if (player.shield) {
      ctx.strokeStyle = 'rgba(125, 249, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.radius + 8 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Particles and floating scores.
  for (const part of state.particles) {
    ctx.globalAlpha = Math.max(0, part.life / part.maxLife);
    ctx.fillStyle = part.color;
    ctx.beginPath();
    ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = FONT_HUD;
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;
  // Nova shockwave.
  if (state.novaRing > 0) {
    const progress = 1 - state.novaRing;
    ctx.strokeStyle = `rgba(182, 120, 255, ${state.novaRing * 0.9})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 30 + progress * 700, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function centreText(ctx, text, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, FIELD.width / 2, y);
}

function drawTitle(ctx, state, view) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centreText(ctx, 'NOVA HARVEST', 150, FONT_TITLE, '#ffffff');
  centreText(ctx, 'HARVEST THE EMBERS. DODGE THE VOID.', 196, FONT_HUD, '#7dff9e');
  const lines = [
    ['WASD / ARROWS', 'fly the harvester'],
    ['MOUSE + CLICK / SPACE', 'fire at the swarm'],
    ['SHIFT', 'nova burst — clears the screen'],
    ['GRAB EMBERS', 'each one raises your multiplier'],
    ['GRAZE A FOE', 'a near miss pays +25'],
    ['P', 'pause    ·    M mute'],
  ];
  ctx.font = FONT_BODY;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let y = 258;
  for (const [key, desc] of lines) {
    ctx.fillStyle = '#ffe066';
    ctx.fillText(key, 250, y);
    ctx.fillStyle = '#c8d6f2';
    ctx.fillText(desc, 470, y);
    y += 26;
  }
  if (view.best > 0) centreText(ctx, `BEST  ${view.best}`, 452, FONT_HUD, '#ffe066');
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  centreText(ctx, 'CLICK OR PRESS ENTER TO START', 500, FONT_BANNER, '#4dd8ff');
  ctx.globalAlpha = 1;
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centreText(ctx, 'PAUSED', 280, FONT_TITLE, '#ffffff');
  centreText(ctx, 'PRESS P TO KEEP FLYING', 350, FONT_HUD, '#9fb4ff');
}

function drawOver(ctx, state, view) {
  ctx.fillStyle = 'rgba(8, 2, 6, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centreText(ctx, 'GAME OVER', 140, FONT_TITLE, '#ff5d73');
  centreText(ctx, `HULL BREACHED BY A ${state.deathCause.toUpperCase()}`, 196, FONT_HUD, '#ffb0ba');
  centreText(ctx, 'FINAL SCORE', 250, FONT_HUD, '#9fb4ff');
  ctx.font = '700 52px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(state.score), FIELD.width / 2, 292);
  const stats = [
    `WAVE ${state.wave}`,
    `KILLS ${state.kills}`,
    `EMBERS ${state.embersCollected}`,
    `BEST MULTIPLIER x${state.bestMultiplier.toFixed(2).replace(/\.?0+$/, '')}`,
    `BEST ${view.best}`,
  ];
  ctx.font = FONT_BODY;
  let y = 352;
  for (const line of stats) {
    ctx.fillStyle = '#c8d6f2';
    ctx.fillText(line, FIELD.width / 2, y);
    y += 26;
  }
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  centreText(ctx, 'PRESS R TO FLY AGAIN', 500, FONT_BANNER, '#4dd8ff');
  ctx.globalAlpha = 1;
}

/** Draw one frame. `screen` is title, play, pause or over; `view` carries best score and mute. */
export function drawFrame(ctx, renderer, state, screen, view) {
  ctx.save();
  if (state.shake > 0.2) {
    const s = state.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  ctx.drawImage(renderer.backdrop, 0, 0);
  if (screen === SCREEN_TITLE) {
    drawEntities(ctx, renderer, state);
  } else {
    drawEntities(ctx, renderer, state);
    drawHud(ctx, state, view);
  }
  // Wave banner, while it lasts.
  if (screen === SCREEN_PLAY && state.time < state.bannerUntil && !state.over) {
    const alpha = Math.min(1, (state.bannerUntil - state.time) / 0.4);
    ctx.globalAlpha = alpha;
    centreText(ctx, `WAVE ${state.wave}`, 240, FONT_BANNER, '#ffffff');
    ctx.globalAlpha = 1;
  }
  if (screen === SCREEN_TITLE) drawTitle(ctx, state, view);
  if (screen === SCREEN_PAUSE) drawPause(ctx);
  if (screen === SCREEN_OVER) drawOver(ctx, state, view);
  // Hurt flash: a red edge that says exactly why the screen shook.
  if (state.flash > 0) {
    const grad = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.3, FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.75);
    grad.addColorStop(0, 'rgba(255, 40, 70, 0)');
    grad.addColorStop(1, `rgba(255, 40, 70, ${state.flash * 0.55})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
