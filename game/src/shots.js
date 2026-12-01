// The screenshot scenes behind ?shot=start|play|surge|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by the autopilot, so the
// frame is what a short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { autopilotInput } from './autopilot.js';
import { stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_CAP_SECONDS = 45;
const SURGE_CAP_SECONDS = 90;
const END_LIMIT_SECONDS = 600;

/** Step until `ready(state)` is true or the cap runs out; returns the steps taken. */
function stepUntil(world, mode, seconds, ready) {
  const limit = Math.floor(seconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    if (world.state.over) break;
    stepWorld(world, autopilotInput(world.state, mode));
    if (ready(world.state)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best score.
 * Unknown names stage the title scene.
 */
export function stageShot(name, world) {
  world.state.score = 0;
  if (name !== 'play' && name !== 'surge' && name !== 'end') {
    // Title: the attract mode drifts for a few seconds behind the menu.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, autopilotInput(world.state, 'survive'));
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Mid-wave 2, the field busy: stop the moment the swarm is thick, not at a fixed
    // second, so the frame never lands on a wave-change lull.
    stepUntil(world, 'survive', PLAY_CAP_SECONDS, (s) => s.wave >= 2 && s.enemies.length >= 7 && s.time > 6);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'surge') {
    // Deep in wave 4 or later, the field at its thickest.
    stepUntil(world, 'survive', SURGE_CAP_SECONDS, (s) => s.wave >= 4 && s.enemies.length >= 11 && s.time > 20);
    // A surge that ended early is still a play frame, not a game over.
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // End: survive into the later waves, then stop moving — the swarm catches up for real.
  for (let i = 0; i < 40 / STEP; i += 1) {
    if (world.state.over) break;
    stepWorld(world, autopilotInput(world.state, 'survive'));
  }
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    if (world.state.over) break;
    stepWorld(world, autopilotInput(world.state, 'doomed'));
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
