// Nova Harvest: every tuning number in one place, so a balance pass touches this file only.
export const FIELD = { width: 960, height: 600 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 12,
  speed: 330,
  fireInterval: 1 / 7,
  rapidInterval: 1 / 12,
  bulletSpeed: 760,
  bulletRadius: 4,
  bulletDamage: 1,
  bulletLife: 0.9,
  lives: 3,
  invulnerableSeconds: 2,
  novaMax: 3,
  novaDamage: 3,
};

export const EMBER = {
  radius: 6,
  value: 25,
  lifeSeconds: 7,
  blinkSeconds: 2,
  pickupRadius: 26,
  magnetRadius: 240,
  magnetPull: 420,
};

export const COMBO = {
  step: 0.25,
  max: 8,
  nearMissRadius: 30,
  nearMissScore: 25,
};

// One entry per enemy kind: movement, toughness, worth and the colour the eye tracks.
export const ENEMIES = {
  mite: { radius: 13, hp: 1, speed: 95, speedPerWave: 5, speedMax: 210, score: 50, cost: 1, color: '#ff5d73', glow: '#ff2e4d' },
  dart: { radius: 11, hp: 1, speed: 70, speedPerWave: 4, speedMax: 160, score: 100, cost: 2, color: '#ffb020', glow: '#ff8c00' },
  splitter: { radius: 18, hp: 2, speed: 55, speedPerWave: 3, speedMax: 110, score: 150, cost: 3, color: '#b678ff', glow: '#8a3ffc' },
  bulwark: { radius: 24, hp: 5, speed: 38, speedPerWave: 2, speedMax: 75, score: 300, cost: 4, color: '#4dd8ff', glow: '#00a8e8' },
};

export const WAVES = {
  // Spawn budget in cost points: a mite costs 1, a bulwark 4.
  budget: (wave) => 10 + 6 * (wave - 1),
  spawnInterval: (wave) => Math.max(0.3, 0.85 - wave * 0.06),
  maxAlive: (wave) => Math.min(48, 16 + wave * 2),
  // Kinds unlock as the waves climb, so wave 1 teaches one rule and wave 3 changes the game.
  kinds: (wave) => {
    const kinds = ['mite'];
    if (wave >= 2) kinds.push('dart');
    if (wave >= 3) kinds.push('splitter');
    if (wave >= 4) kinds.push('bulwark');
    return kinds;
  },
  clearBonus: (wave) => 100 * wave,
  betweenSeconds: 2.5,
};

export const POWERUPS = {
  spreadSeconds: 12,
  rapidSeconds: 10,
  magnetSeconds: 10,
  dropChance: 0.08,
  kinds: ['spread', 'rapid', 'shield', 'magnet'],
};

export const FX = {
  maxParticles: 420,
  maxPopups: 24,
  shakeDecay: 26,
  shakeMax: 14,
};
