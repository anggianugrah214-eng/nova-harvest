// The autopilot flies the real game so the screenshots are frames a real game produced.
// It steers away from the nearest threat, toward the nearest ember when that is safe, aims at
// the closest enemy and holds the trigger. `dodge` shortens its look-ahead: a hurried pilot.
import { FIELD } from './config.js';
import { makeInput } from './input.js';

/**
 * Build one frame of input for `state`. `mode` is 'survive' (plays to win) or 'doomed'
 * (stands still and keeps firing, so the end scene really ends).
 */
export function autopilotInput(state, mode = 'survive') {
  const input = makeInput();
  const player = state.player;
  input.aimX = player.x;
  input.aimY = player.y - 100;
  input.firing = true;
  if (mode === 'doomed' || state.over) return input;

  // Nearest threat, and the direction away from it.
  let threat = null;
  let threatDist = Infinity;
  for (const enemy of state.enemies) {
    const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (d < threatDist) {
      threatDist = d;
      threat = enemy;
    }
  }
  // Nearest ember worth diving for.
  let ember = null;
  let emberDist = Infinity;
  for (const e of state.embers) {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < emberDist) {
      emberDist = d;
      ember = e;
    }
  }
  // Aim at the closest enemy, so the bullets go where the danger is.
  if (threat) {
    input.aimX = threat.x;
    input.aimY = threat.y;
  }

  let tx = FIELD.width / 2;
  let ty = FIELD.height / 2;
  if (threat && threatDist < 190) {
    // Flee: away from the threat, biased to the centre so it never corners itself.
    const awayX = player.x - threat.x;
    const awayY = player.y - threat.y;
    const len = Math.hypot(awayX, awayY) || 1;
    tx = player.x + (awayX / len) * 160 + (FIELD.width / 2 - player.x) * 0.4;
    ty = player.y + (awayY / len) * 160 + (FIELD.height / 2 - player.y) * 0.4;
  } else if (ember && emberDist < 260) {
    tx = ember.x;
    ty = ember.y;
  } else if (threat) {
    // Kite: keep a little distance while the gun works.
    tx = player.x + (player.x - threat.x) * 0.25;
    ty = player.y + (player.y - threat.y) * 0.25;
  }
  // Keep the ship on screen, inside a margin, so the frame never loses it at an edge.
  const MARGIN = 90;
  tx = Math.min(FIELD.width - MARGIN, Math.max(MARGIN, tx));
  ty = Math.min(FIELD.height - MARGIN, Math.max(MARGIN, ty));
  const dx = tx - player.x;
  const dy = ty - player.y;
  const len = Math.hypot(dx, dy);
  if (len > 12) {
    input.moveX = dx / len;
    input.moveY = dy / len;
  }
  // Nova only when the screen is crowded and the hull is thin.
  if (player.nova > 0 && player.lives <= 1 && state.enemies.length >= 8) input.novaPressed = true;
  return input;
}
