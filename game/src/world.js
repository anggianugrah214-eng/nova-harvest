// Nova Harvest's rules, with no DOM in them: create a world, step it with an input, read the
// state back. The renderer draws the state; the autopilot drives the same step function.
import { COMBO, EMBER, ENEMIES, FIELD, PLAYER, POWERUPS, STEP, WAVES, FX } from './config.js';
import { makeRng } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_NOVA = 8;
export const EVENT_POWERUP = 16;

export const KIND_LABEL = { mite: 'Mite', dart: 'Dart', splitter: 'Splitter', bulwark: 'Bulwark' };

export function createWorld(seed) {
  const world = {
    rng: makeRng(seed),
    seed,
    state: null,
  };
  resetWorld(world);
  return world;
}

export function resetWorld(world) {
  world.state = {
    time: 0,
    score: 0,
    multiplier: 1,
    bestMultiplier: 1,
    wave: 1,
    waveState: 'fighting',
    waveTimer: 0,
    bannerUntil: 1.4,
    spawnQueue: [],
    spawnTimer: 0.8,
    kills: 0,
    embersCollected: 0,
    novasUsed: 0,
    over: false,
    deathCause: '',
    player: {
      x: FIELD.width / 2,
      y: FIELD.height / 2,
      angle: -Math.PI / 2,
      radius: PLAYER.radius,
      lives: PLAYER.lives,
      invulnerable: 0,
      fireCooldown: 0,
      nova: PLAYER.novaMax,
      spreadUntil: 0,
      rapidUntil: 0,
      magnetUntil: 0,
      shield: false,
    },
    bullets: [],
    enemies: [],
    embers: [],
    powerups: [],
    particles: [],
    popups: [],
    shake: 0,
    flash: 0,
    novaRing: 0,
  };
  startWave(world, 1);
}

/** Deal a wave's spawn queue from its budget, cheapest kinds first, then shuffle it. */
function startWave(world, wave) {
  const state = world.state;
  const rng = world.rng;
  const kinds = WAVES.kinds(wave);
  let budget = WAVES.budget(wave);
  const queue = [];
  while (budget > 0) {
    const affordable = kinds.filter((k) => ENEMIES[k].cost <= budget);
    const kind = affordable[Math.floor(rng() * affordable.length)];
    queue.push(kind);
    budget -= ENEMIES[kind].cost;
  }
  // Shuffle so the wave never arrives in cost order.
  for (let i = queue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  state.spawnQueue = queue;
  state.spawnTimer = 0.8;
  state.waveState = 'fighting';
  state.bannerUntil = state.time + 1.4;
}

function edgePoint(world) {
  const rng = world.rng;
  const side = Math.floor(rng() * 4);
  const m = 30;
  if (side === 0) return { x: rng() * FIELD.width, y: -m };
  if (side === 1) return { x: FIELD.width + m, y: rng() * FIELD.height };
  if (side === 2) return { x: rng() * FIELD.width, y: FIELD.height + m };
  return { x: -m, y: rng() * FIELD.height };
}

function spawnEnemy(world, kind) {
  const def = ENEMIES[kind];
  const point = edgePoint(world);
  const wave = world.state.wave;
  const speed = Math.min(def.speedMax, def.speed + def.speedPerWave * (wave - 1));
  world.state.enemies.push({
    kind,
    x: point.x,
    y: point.y,
    vx: 0,
    vy: 0,
    hp: def.hp,
    maxHp: def.hp,
    radius: def.radius,
    speed,
    score: def.score,
    mode: 'chase',
    modeTimer: 0,
    lungeX: 0,
    lungeY: 0,
    nearMissArmed: true,
    flash: 0,
    seed: world.rng(),
  });
}

function burst(world, x, y, color, count, speed) {
  const parts = world.state.particles;
  for (let i = 0; i < count; i += 1) {
    if (parts.length >= FX.maxParticles) return;
    const angle = world.rng() * Math.PI * 2;
    const v = speed * (0.3 + world.rng() * 0.7);
    parts.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 0.4 + world.rng() * 0.5,
      maxLife: 0.9,
      size: 2 + world.rng() * 3,
      color,
    });
  }
}

function popup(world, x, y, text, color) {
  const popups = world.state.popups;
  if (popups.length >= FX.maxPopups) popups.shift();
  popups.push({ x, y, text, life: 1.1, maxLife: 1.1, color });
}

function dropLoot(world, enemy) {
  const rng = world.rng;
  const state = world.state;
  const embers = enemy.kind === 'bulwark' ? 3 : rng() < 0.6 ? 1 : 0;
  for (let i = 0; i < embers; i += 1) {
    const angle = rng() * Math.PI * 2;
    state.embers.push({
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(angle) * 60,
      vy: Math.sin(angle) * 60,
      life: EMBER.lifeSeconds,
      value: EMBER.value,
    });
  }
  if (rng() < POWERUPS.dropChance) {
    const kind = POWERUPS.kinds[Math.floor(rng() * POWERUPS.kinds.length)];
    state.powerups.push({ kind, x: enemy.x, y: enemy.y, vx: (rng() - 0.5) * 30, vy: (rng() - 0.5) * 30, life: 9 });
  }
}

function killEnemy(world, enemy, events, novaKill) {
  const state = world.state;
  const def = ENEMIES[enemy.kind];
  const gained = Math.round(enemy.score * state.multiplier * (novaKill ? 0.5 : 1));
  state.score += gained;
  state.kills += 1;
  popup(world, enemy.x, enemy.y - 14, `+${gained}`, novaKill ? '#9fb4ff' : '#ffe066');
  burst(world, enemy.x, enemy.y, def.color, enemy.kind === 'bulwark' ? 22 : 12, 220);
  dropLoot(world, enemy);
  if (enemy.kind === 'splitter') {
    for (let i = 0; i < 2; i += 1) {
      const mite = { ...enemy, kind: 'mite', hp: 1, maxHp: 1, radius: ENEMIES.mite.radius, speed: ENEMIES.mite.speed, score: ENEMIES.mite.score };
      mite.x += (world.rng() - 0.5) * 30;
      mite.y += (world.rng() - 0.5) * 30;
      mite.mode = 'chase';
      mite.modeTimer = 0;
      state.enemies.push(mite);
    }
  }
  if (enemy.kind === 'bulwark') events.push({ type: 'bigExplode' });
  else events.push({ type: 'explode' });
}

function hurtPlayer(world, enemy, events) {
  const state = world.state;
  const player = state.player;
  if (player.invulnerable > 0 || state.over) return;
  if (player.shield) {
    player.shield = false;
    enemy.hp = 0;
    burst(world, enemy.x, enemy.y, '#7df9ff', 16, 260);
    popup(world, player.x, player.y - 26, 'SHIELD HELD', '#7df9ff');
    events.push({ type: 'shieldBreak' });
    return;
  }
  player.lives -= 1;
  state.multiplier = 1;
  player.invulnerable = PLAYER.invulnerableSeconds;
  state.shake = FX.shakeMax;
  state.flash = 0.55;
  state.deathCause = KIND_LABEL[enemy.kind] ?? 'Void';
  burst(world, player.x, player.y, '#ff5d73', 24, 300);
  events.push({ type: 'hurt' });
  if (player.lives <= 0) {
    state.over = true;
    burst(world, player.x, player.y, '#ffffff', 40, 380);
    events.push({ type: 'over' });
  }
}

function applyPowerup(world, kind, events) {
  const state = world.state;
  const player = state.player;
  const now = state.time;
  if (kind === 'spread') { player.spreadUntil = now + POWERUPS.spreadSeconds; popup(world, player.x, player.y - 26, 'TRIPLE SHOT', '#ffb020'); }
  if (kind === 'rapid') { player.rapidUntil = now + POWERUPS.rapidSeconds; popup(world, player.x, player.y - 26, 'RAPID FIRE', '#4dd8ff'); }
  if (kind === 'magnet') { player.magnetUntil = now + POWERUPS.magnetSeconds; popup(world, player.x, player.y - 26, 'EMBER MAGNET', '#b678ff'); }
  if (kind === 'shield') { player.shield = true; popup(world, player.x, player.y - 26, 'SHIELD UP', '#7df9ff'); }
  events.push({ type: 'powerup' });
}

function fireNova(world, events) {
  const state = world.state;
  const player = state.player;
  if (player.nova <= 0 || state.over) return;
  player.nova -= 1;
  state.novasUsed += 1;
  state.novaRing = 1;
  state.flash = 0.35;
  state.shake = Math.max(state.shake, 8);
  for (const enemy of [...state.enemies]) {
    enemy.hp -= PLAYER.novaDamage;
    enemy.flash = 0.2;
    if (enemy.hp <= 0) killEnemy(world, enemy, events, true);
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);
  events.push({ type: 'nova' });
}

function stepEnemy(world, enemy, dt) {
  const state = world.state;
  const player = state.player;
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  if (enemy.kind === 'dart') {
    enemy.modeTimer -= dt;
    if (enemy.mode === 'chase') {
      enemy.vx = ux * enemy.speed;
      enemy.vy = uy * enemy.speed;
      if (dist < 280 && enemy.modeTimer <= 0) { enemy.mode = 'windup'; enemy.modeTimer = 0.45; }
    } else if (enemy.mode === 'windup') {
      enemy.vx *= 0.9;
      enemy.vy *= 0.9;
      if (enemy.modeTimer <= 0) {
        enemy.mode = 'lunge';
        enemy.modeTimer = 0.35;
        enemy.lungeX = ux;
        enemy.lungeY = uy;
      }
    } else {
      enemy.vx = enemy.lungeX * 430;
      enemy.vy = enemy.lungeY * 430;
      if (enemy.modeTimer <= 0) { enemy.mode = 'chase'; enemy.modeTimer = 1.2; }
    }
  } else {
    // Mites, splitters and bulwarks chase, with a slight wobble so the swarm never lines up.
    const wobble = Math.sin(state.time * 2.2 + enemy.seed * 9) * 0.35;
    const px = -uy * wobble;
    const py = ux * wobble;
    enemy.vx = (ux + px) * enemy.speed;
    enemy.vy = (uy + py) * enemy.speed;
  }
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  if (enemy.flash > 0) enemy.flash -= dt;
}

/** One fixed step. Returns the events this step raised, for sound and screen effects. */
export function stepWorld(world, input, dt = STEP) {
  const state = world.state;
  const events = [];
  if (state.over) {
    updateFx(world, dt);
    return events;
  }
  state.time += dt;
  const player = state.player;
  const rng = world.rng;

  // --- movement and aim: the ship answers the same frame the keys do ---
  player.x = Math.min(FIELD.width - player.radius, Math.max(player.radius, player.x + input.moveX * PLAYER.speed * dt));
  player.y = Math.min(FIELD.height - player.radius, Math.max(player.radius, player.y + input.moveY * PLAYER.speed * dt));
  player.angle = Math.atan2(input.aimY - player.y, input.aimX - player.x);
  if (player.invulnerable > 0) player.invulnerable -= dt;

  // --- firing ---
  player.fireCooldown -= dt;
  if (input.firing && player.fireCooldown <= 0) {
    const spread = state.time < player.spreadUntil;
    const angles = spread ? [-0.16, 0, 0.16] : [0];
    for (const off of angles) {
      const a = player.angle + off;
      state.bullets.push({
        x: player.x + Math.cos(a) * (player.radius + 6),
        y: player.y + Math.sin(a) * (player.radius + 6),
        vx: Math.cos(a) * PLAYER.bulletSpeed,
        vy: Math.sin(a) * PLAYER.bulletSpeed,
        life: PLAYER.bulletLife,
      });
    }
    player.fireCooldown = state.time < player.rapidUntil ? PLAYER.rapidInterval : PLAYER.fireInterval;
    events.push({ type: 'shoot' });
  }
  if (input.novaPressed) fireNova(world, events);

  // --- spawning: a trickle at first, pairs once the waves climb ---
  if (state.waveState === 'fighting') {
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.enemies.length < WAVES.maxAlive(state.wave)) {
        spawnEnemy(world, state.spawnQueue.shift());
        // From wave 3 the swarm arrives in pairs, so the field stays thick.
        if (state.wave >= 3 && state.spawnQueue.length > 0 && rng() < 0.6) spawnEnemy(world, state.spawnQueue.shift());
        state.spawnTimer = WAVES.spawnInterval(state.wave);
      }
    } else if (state.enemies.length === 0) {
      state.waveState = 'clear';
      state.waveTimer = WAVES.betweenSeconds;
      const bonus = WAVES.clearBonus(state.wave);
      state.score += bonus;
      player.nova = Math.min(PLAYER.novaMax, player.nova + 1);
      popup(world, FIELD.width / 2, FIELD.height / 2 - 40, `WAVE BONUS +${bonus}`, '#ffe066');
      events.push({ type: 'waveClear' });
    }
  } else if (state.waveState === 'clear') {
    state.waveTimer -= dt;
    if (state.waveTimer <= 0) {
      state.wave += 1;
      startWave(world, state.wave);
      events.push({ type: 'waveStart', wave: state.wave });
    }
  }

  // --- bullets ---
  for (const bullet of state.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
  }
  state.bullets = state.bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20);

  // --- bullets vs enemies ---
  for (const bullet of state.bullets) {
    if (bullet.life <= 0) continue;
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      const dx = enemy.x - bullet.x;
      const dy = enemy.y - bullet.y;
      const rr = enemy.radius + PLAYER.bulletRadius;
      if (dx * dx + dy * dy < rr * rr) {
        bullet.life = 0;
        enemy.hp -= PLAYER.bulletDamage;
        enemy.flash = 0.12;
        burst(world, bullet.x, bullet.y, '#ffe066', 3, 120);
        if (enemy.hp <= 0) killEnemy(world, enemy, events, false);
        break;
      }
    }
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);
  state.bullets = state.bullets.filter((b) => b.life > 0);

  // --- enemies move, then touch the player ---
  for (const enemy of state.enemies) {
    stepEnemy(world, enemy, dt);
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy);
    const touch = enemy.radius + player.radius;
    if (dist < touch) {
      hurtPlayer(world, enemy, events);
      if (enemy.hp > 0 && player.shield === false && player.lives > 0) {
        // A ram that did not kill the player still costs the enemy its run: push it back.
        enemy.x -= (dx / (dist || 1)) * 26;
        enemy.y -= (dy / (dist || 1)) * 26;
      }
      if (state.over) break;
    } else if (dist < touch + COMBO.nearMissRadius && enemy.nearMissArmed) {
      // A graze that did not touch: the game pays for the risk.
      enemy.nearMissArmed = false;
      state.score += COMBO.nearMissScore;
      popup(world, player.x, player.y - 24, `CLOSE +${COMBO.nearMissScore}`, '#9fb4ff');
    } else if (dist > touch + 90) {
      enemy.nearMissArmed = true;
    }
  }

  // --- embers drift, fade, and fly home under the magnet ---
  const magnet = state.time < player.magnetUntil;
  for (const ember of state.embers) {
    ember.life -= dt;
    if (magnet) {
      const dx = player.x - ember.x;
      const dy = player.y - ember.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < EMBER.magnetRadius) {
        ember.vx += (dx / dist) * EMBER.magnetPull * dt;
        ember.vy += (dy / dist) * EMBER.magnetPull * dt;
      }
    }
    ember.vx *= 0.98;
    ember.vy *= 0.98;
    ember.x += ember.vx * dt;
    ember.y += ember.vy * dt;
    const dx = player.x - ember.x;
    const dy = player.y - ember.y;
    if (dx * dx + dy * dy < EMBER.pickupRadius * EMBER.pickupRadius) {
      ember.life = 0;
      state.embersCollected += 1;
      const gained = Math.round(ember.value * state.multiplier);
      state.score += gained;
      state.multiplier = Math.min(COMBO.max, state.multiplier + COMBO.step);
      state.bestMultiplier = Math.max(state.bestMultiplier, state.multiplier);
      popup(world, ember.x, ember.y - 10, `+${gained}`, '#7dff9e');
      events.push({ type: 'pickup' });
    }
  }
  state.embers = state.embers.filter((e) => e.life > 0);

  // --- powerups ---
  for (const power of state.powerups) {
    power.life -= dt;
    power.x += power.vx * dt;
    power.y += power.vy * dt;
    const dx = player.x - power.x;
    const dy = player.y - power.y;
    if (dx * dx + dy * dy < (player.radius + 14) * (player.radius + 14)) {
      power.life = 0;
      applyPowerup(world, power.kind, events);
    }
  }
  state.powerups = state.powerups.filter((p) => p.life > 0);

  updateFx(world, dt);
  return events;
}

function updateFx(world, dt) {
  const state = world.state;
  for (const part of state.particles) {
    part.life -= dt;
    part.x += part.vx * dt;
    part.y += part.vy * dt;
    part.vx *= 0.96;
    part.vy *= 0.96;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const pop of state.popups) {
    pop.life -= dt;
    pop.y -= 34 * dt;
  }
  state.popups = state.popups.filter((p) => p.life > 0);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - FX.shakeDecay * dt);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.8);
  if (state.novaRing > 0) state.novaRing = Math.max(0, state.novaRing - dt * 1.4);
}
