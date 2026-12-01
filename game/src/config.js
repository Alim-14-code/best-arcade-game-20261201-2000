// NOVA RING — tuning numbers. One place for every constant the world and
// the renderer share, so a balance change never needs a hunt through code.
export const VIEW = { width: 960, height: 640 };
export const CENTER = { x: VIEW.width / 2, y: VIEW.height / 2 };

export const CORE_RADIUS = 36;
export const ORBIT_RADIUS = 168;
export const PLAYER_RADIUS = 14;

export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'novaring.best';

// Orbit speed in radians per second; the ship always faces away from the core.
export const ORBIT_SPEED = 2.6;
// Bolts fly outward from the ship, away from the core.
export const BOLT_SPEED = 520;
export const BOLT_RADIUS = 5;
export const FIRE_COOLDOWN = 0.22;

// Enemy kinds: shape, radius, hit points, base speed toward the core,
// spiral drift (radians per second) and the score they pay.
export const KINDS = {
  shard:    { sides: 3, radius: 13, hp: 1, speed: 42, drift: 0.55, score: 100 },
  dart:     { sides: 4, radius: 11, hp: 1, speed: 95, drift: 0.0,  score: 150 },
  splitter: { sides: 6, radius: 18, hp: 2, speed: 30, drift: -0.4, score: 200 },
};

// A wave spawns this many invaders plus three per wave, and each wave is
// a little faster than the last.
export const WAVE_BASE_COUNT = 6;
export const WAVE_PER_WAVE = 3;
export const WAVE_SPEED_GAIN = 0.09;
export const WAVE_CLEAR_BONUS = 250;

// A graze is an invader passing close to the ship without touching it:
// +25 points and one step up the risk multiplier (capped). Taking a hit
// drops the multiplier back to x1.
export const GRAZE_RADIUS = 52;
export const GRAZE_SCORE = 25;
export const MULT_MAX = 8;

// Seconds of invulnerability after the ship is hit.
export const INVULN_SECONDS = 2.0;
// How long the screen shakes after a core hit.
export const SHAKE_SECONDS = 0.35;

// Colours: a deep-space field, a hot core, and one hot accent per kind.
export const COLORS = {
  background: '#070a18',
  star: '#cdd6ff',
  core: '#ffb347',
  coreGlow: '#ff7a1a',
  player: '#4de3ff',
  playerGlow: '#b8f6ff',
  bolt: '#ffe45e',
  shard: '#ff5d7a',
  dart: '#ff9f1c',
  splitter: '#b06bff',
  text: '#f2f5ff',
  dim: '#8b96c2',
  danger: '#ff4d4d',
};
