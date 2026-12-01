// Nova Harvest: the loop that ties input, world, render and sound together.
// Screens: title -> play <-> pause -> over -> play again. `?shot=start|play|surge|end`
// stages a deterministic screenshot scene instead of starting the menu.
import { FIELD, STEP } from './config.js';
import { seedFromQuery } from './random.js';
import { attachInput, clearEdges, makeInput, pollInput } from './input.js';
import { ensureAudio, makeAudio, setMuted, sfx, startMusic, stopMusic } from './audio.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { autopilotInput } from './autopilot.js';
import { drawFrame, makeRenderer, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'nova-harvest-best';
const SCALE = 2; // Backing store is 2x the field, so screenshots stay crisp.

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width * SCALE;
canvas.height = FIELD.height * SCALE;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = seedFromQuery(window.location.search);
const world = createWorld(seed);
const renderer = makeRenderer();
const input = makeInput();
const audio = makeAudio();

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  best = 0;
}

/** Fit the canvas to the window, keeping the field's aspect. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

attachInput(input, canvas, (clientX, clientY) => {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
});

function saveBest() {
  if (world.state.score > best) {
    best = world.state.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch { /* best score is a nicety, never a failure */ }
  }
}

function startGame() {
  resetWorld(world);
  screen = SCREEN_PLAY;
  ensureAudio(audio);
  startMusic(audio);
}

function playEvents(events) {
  for (const event of events) {
    if (event.type === 'shoot') sfx.shoot(audio);
    else if (event.type === 'explode') sfx.explode(audio);
    else if (event.type === 'bigExplode') sfx.bigExplode(audio);
    else if (event.type === 'pickup') sfx.pickup(audio);
    else if (event.type === 'hurt') sfx.hurt(audio);
    else if (event.type === 'nova') sfx.nova(audio);
    else if (event.type === 'waveClear') sfx.waveHorn(audio);
    else if (event.type === 'waveStart') sfx.waveHorn(audio);
    else if (event.type === 'powerup') sfx.powerup(audio);
    else if (event.type === 'shieldBreak') sfx.explode(audio);
    else if (event.type === 'over') {
      sfx.gameOver(audio);
      stopMusic(audio);
      saveBest();
      screen = SCREEN_OVER;
    }
  }
}

function announce() {
  if (!statusEl) return;
  const state = world.state;
  const text = screen === SCREEN_OVER
    ? `Game over. Final score ${state.score}, wave ${state.wave}.`
    : screen === SCREEN_TITLE
      ? 'Nova Harvest. Press Enter to start.'
      : `Score ${state.score}, wave ${state.wave}, ${state.player.lives} hulls left.`;
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

// --- screenshot staging: a fixed scene, drawn once, no loop needed afterwards ---
if (shotName) {
  resetWorld(world);
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (screen === SCREEN_OVER) best = Math.max(best, staged.best);
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  drawFrame(ctx, renderer, world.state, screen, { best, muted: false });
  document.title = `Nova Harvest — ${shotName}`;
} else {
  // --- the live game ---
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    pollInput(input);
    if (input.mutePressed) setMuted(audio, !audio.muted);
    if (screen === SCREEN_TITLE) {
      if (input.anyKeyPressed || input.mouseDown) {
        ensureAudio(audio);
        startGame();
      } else if (world.state.over) {
        // The attract pilot died: deal a fresh world behind the menu.
        resetWorld(world);
      } else {
        // Attract mode: the autopilot flies behind the menu, silently.
        stepWorld(world, autopilotInput(world.state, 'survive'));
      }
    } else if (screen === SCREEN_PLAY) {
      if (input.pausePressed) {
        screen = SCREEN_PAUSE;
      } else {
        accumulator += dt;
        while (accumulator >= STEP) {
          const events = stepWorld(world, input);
          playEvents(events);
          accumulator -= STEP;
        }
        if (world.state.over) screen = SCREEN_OVER;
      }
    } else if (screen === SCREEN_PAUSE) {
      if (input.pausePressed || input.anyKeyPressed) screen = SCREEN_PLAY;
    } else if (screen === SCREEN_OVER) {
      if (input.restartPressed || input.mouseDown) startGame();
    }
    clearEdges(input);
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    drawFrame(ctx, renderer, world.state, screen, { best, muted: audio.muted });
    announce();
  }
  requestAnimationFrame(frame);
}
