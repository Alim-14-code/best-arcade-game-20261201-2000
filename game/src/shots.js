// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by an autopilot that orbits toward the nearest invader and fires when it
// is lined up, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { CENTER, ORBIT_RADIUS, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 10;
const END_LIMIT_SECONDS = 600;

function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Steer the ship toward the angle of the most dangerous invader — the one
 * closest to the core — and fire whenever the barrel is roughly lined up.
 * Bolts are fast and enemies drift slowly, so a loose aim still hits.
 * `skill` 1 plays well; 0 drifts and never fires, so the end scene is
 * caught out the way a hurried player is.
 */
function autopilot(state, skill) {
  let target = null;
  for (const e of state.enemies) {
    if (!target || e.radius < target.radius) target = e;
  }
  if (!target) return { orbit: 0, aimAngle: null, firing: false };
  const diff = angleDiff(target.angle, state.angle);
  const orbit = diff > 0.08 ? 1 : diff < -0.08 ? -1 : 0;
  return {
    orbit,
    aimAngle: null,
    firing: skill > 0 && Math.abs(diff) < 0.45,
  };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, null, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.startGame();
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const skill = name === 'end' ? 0 : 1;
  for (let i = 0; i < limit / STEP; i += 1) {
    const controls = autopilot(world.state, skill);
    if (world.step(STEP, controls, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
