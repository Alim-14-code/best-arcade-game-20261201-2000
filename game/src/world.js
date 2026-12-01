// The simulation: one ship orbiting a reactor core, invaders spiralling in
// from the dark, bolts flying outward, and a risk multiplier that pays for
// flying close. Pure state in, events out — no drawing, no sound here.
import {
  BOLT_RADIUS, BOLT_SPEED, CENTER, CORE_RADIUS, COLORS, FIRE_COOLDOWN,
  GRAZE_RADIUS, GRAZE_SCORE, INVULN_SECONDS, KINDS, LIVES, MULT_MAX, ORBIT_RADIUS,
  ORBIT_SPEED, PLAYER_RADIUS, SHAKE_SECONDS, STEP, VIEW, WAVE_BASE_COUNT,
  WAVE_CLEAR_BONUS, WAVE_PER_WAVE, WAVE_SPEED_GAIN,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_CLEAR = 4;
export const EVENT_GRAZE = 8;
export const EVENT_SHOOT = 16;
export const EVENT_KILL = 32;

const MAX_RADIUS = Math.hypot(VIEW.width, VIEW.height) / 2 + 40;
const TAU = Math.PI * 2;

function angleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function polar(angle, radius) {
  return { x: CENTER.x + Math.cos(angle) * radius, y: CENTER.y + Math.sin(angle) * radius };
}

export function createWorld(random) {
  let nextId = 1;
  const state = {
    score: 0,
    best: 0,
    lives: LIVES,
    wave: 1,
    mult: 1,
    angle: -Math.PI / 2,
    fireTimer: 0,
    invuln: 0,
    shake: 0,
    time: 0,
    banner: '',
    bannerTimer: 0,
    waveState: 'title',
    enemies: [],
    bolts: [],
    particles: [],
    stars: [],
    spawnQueue: [],
    spawnTimer: 0,
    waveDelay: 0,
    coreFlash: 0,
  };

  function makeStars() {
    state.stars = [];
    for (let i = 0; i < 90; i += 1) {
      state.stars.push({
        x: random.range(0, VIEW.width),
        y: random.range(0, VIEW.height),
        size: random.range(0.6, 2.2),
        twinkle: random.range(0, TAU),
      });
    }
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = random.range(0, TAU);
      const v = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: random.range(0.3, 0.7), maxLife: 0.7,
        color, size: random.range(2, 4.5),
      });
    }
  }

  function buildWave(n) {
    const count = WAVE_BASE_COUNT + WAVE_PER_WAVE * n;
    const queue = [];
    for (let i = 0; i < count; i += 1) {
      let kind = 'shard';
      const roll = random.next();
      if (n >= 2 && roll < 0.25) kind = 'dart';
      else if (n >= 3 && roll < 0.45) kind = 'splitter';
      queue.push(kind);
    }
    // Shuffle so the wave never opens with the same shape twice.
    for (let i = queue.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random.next() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    return queue;
  }

  function startWave(n) {
    state.wave = n;
    state.spawnQueue = buildWave(n);
    state.spawnTimer = 0.5;
    state.waveState = 'spawning';
    state.banner = n === 1 ? 'WAVE 1 — DEFEND THE CORE' : `WAVE ${n}`;
    state.bannerTimer = 2;
  }

  function spawnEnemy(kind) {
    const def = KINDS[kind];
    const speed = def.speed * (1 + WAVE_SPEED_GAIN * (state.wave - 1));
    state.enemies.push({
      id: nextId,
      kind,
      angle: random.range(0, TAU),
      radius: MAX_RADIUS,
      hp: def.hp,
      speed,
      drift: def.drift * random.range(0.8, 1.2),
      spin: random.range(0, TAU),
      spinSpeed: random.range(-2, 2),
      grazed: false,
      flash: 0,
    });
    nextId += 1;
  }

  function killEnemy(enemy, index, events) {
    const def = KINDS[enemy.kind];
    const pos = polar(enemy.angle, enemy.radius);
    burst(pos.x, pos.y, COLORS[enemy.kind], enemy.kind === 'splitter' ? 26 : 16, 180);
    state.score += def.score * state.mult;
    events |= EVENT_KILL;
    if (enemy.kind === 'splitter') {
      for (let i = 0; i < 2; i += 1) {
        state.enemies.push({
          id: nextId,
          kind: 'shard',
          angle: enemy.angle + (i === 0 ? 0.35 : -0.35),
          radius: Math.max(enemy.radius, CORE_RADIUS + 60),
          hp: 1,
          speed: KINDS.shard.speed * 1.3,
          drift: i === 0 ? 0.7 : -0.7,
          spin: random.range(0, TAU),
          spinSpeed: random.range(-3, 3),
          grazed: false,
          flash: 0,
        });
        nextId += 1;
      }
    }
    state.enemies.splice(index, 1);
    return events;
  }

  function loseLife(events, core) {
    state.lives -= 1;
    state.mult = 1;
    state.invuln = INVULN_SECONDS;
    state.shake = SHAKE_SECONDS;
    if (core) state.coreFlash = 0.6;
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.waveState = 'over';
      events |= EVENT_OVER;
    }
    return events;
  }

  function stepParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  function stepAttract(dt) {
    state.time += dt;
    if (state.enemies.length < 7 && random.next() < dt * 1.2) {
      spawnEnemy(random.pick(['shard', 'dart', 'splitter']));
    }
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      e.angle += e.drift * dt;
      e.radius -= e.speed * 0.4 * dt;
      e.spin += e.spinSpeed * dt;
      if (e.radius < CORE_RADIUS + 70) {
        // The title screen never lets one through: it loops back out.
        e.radius = MAX_RADIUS;
        e.angle = random.range(0, TAU);
      }
    }
    stepParticles(dt);
  }

  function stepPlay(dt, controls) {
    let events = 0;
    state.time += dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.invuln > 0) state.invuln -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.coreFlash > 0) state.coreFlash -= dt;

    // Steering: keys orbit at a fixed rate; the mouse pulls the ship
    // toward the angle it points at, a little faster than the keys.
    if (controls.orbit !== 0) {
      state.angle += controls.orbit * ORBIT_SPEED * dt;
    } else if (controls.aimAngle !== null && controls.aimAngle !== undefined) {
      const diff = angleDiff(controls.aimAngle, state.angle);
      const turn = Math.max(-ORBIT_SPEED * 1.7 * dt, Math.min(ORBIT_SPEED * 1.7 * dt, diff));
      state.angle += turn;
    }

    // Fire a bolt outward from the ship.
    state.fireTimer -= dt;
    if (controls.firing && state.fireTimer <= 0) {
      state.fireTimer = FIRE_COOLDOWN;
      state.bolts.push({ angle: state.angle, radius: ORBIT_RADIUS + 16 });
      events |= EVENT_SHOOT;
    }

    // Spawning and wave flow.
    if (state.waveState === 'spawning' || state.waveState === 'fighting') {
      if (state.spawnQueue.length > 0) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnEnemy(state.spawnQueue.shift());
          state.spawnTimer = 0.65;
        }
      } else if (state.enemies.length === 0) {
        state.score += WAVE_CLEAR_BONUS;
        state.waveState = 'clear';
        state.waveDelay = 1.6;
        state.banner = `WAVE ${state.wave} CLEAR  +${WAVE_CLEAR_BONUS}`;
        state.bannerTimer = 1.6;
        events |= EVENT_CLEAR;
      }
    } else if (state.waveState === 'clear') {
      state.waveDelay -= dt;
      if (state.waveDelay <= 0) startWave(state.wave + 1);
    }

    const player = polar(state.angle, ORBIT_RADIUS);

    // Enemies spiral in; a splitter that is hit hard enough breaks apart.
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      const def = KINDS[e.kind];
      e.angle += e.drift * dt;
      e.radius -= e.speed * dt;
      e.spin += e.spinSpeed * dt;
      if (e.flash > 0) e.flash -= dt;
      const pos = polar(e.angle, e.radius);

      // Graze: close enough to feel dangerous, far enough to live.
      const dPlayer = Math.hypot(pos.x - player.x, pos.y - player.y);
      if (!e.grazed && dPlayer < GRAZE_RADIUS && dPlayer > def.radius + PLAYER_RADIUS) {
        e.grazed = true;
        state.mult = Math.min(MULT_MAX, state.mult + 1);
        state.score += GRAZE_SCORE;
        events |= EVENT_GRAZE;
      }

      if (e.radius - def.radius <= CORE_RADIUS) {
        burst(CENTER.x, CENTER.y, COLORS.core, 22, 220);
        state.enemies.splice(i, 1);
        events = loseLife(events, true);
        if (state.waveState === 'over') return events;
        continue;
      }
      if (state.invuln <= 0 && dPlayer < def.radius + PLAYER_RADIUS) {
        burst(player.x, player.y, COLORS.player, 24, 240);
        state.enemies.splice(i, 1);
        events = loseLife(events, false);
        if (state.waveState === 'over') return events;
      }
    }

    // Bolts fly outward and die past the edge of the field.
    for (let i = state.bolts.length - 1; i >= 0; i -= 1) {
      const b = state.bolts[i];
      b.radius += BOLT_SPEED * dt;
      if (b.radius > MAX_RADIUS) {
        state.bolts.splice(i, 1);
        continue;
      }
      const bp = polar(b.angle, b.radius);
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        const def = KINDS[e.kind];
        const ep = polar(e.angle, e.radius);
        if (Math.hypot(bp.x - ep.x, bp.y - ep.y) < def.radius + BOLT_RADIUS) {
          state.bolts.splice(i, 1);
          e.hp -= 1;
          e.flash = 0.12;
          if (e.hp <= 0) events = killEnemy(e, j, events);
          break;
        }
      }
    }

    stepParticles(dt);
    return events;
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.mult = 1;
    state.angle = -Math.PI / 2;
    state.fireTimer = 0;
    state.invuln = 0;
    state.shake = 0;
    state.time = 0;
    state.banner = '';
    state.bannerTimer = 0;
    state.waveState = 'title';
    state.enemies = [];
    state.bolts = [];
    state.particles = [];
    state.spawnQueue = [];
    state.spawnTimer = 0;
    state.waveDelay = 0;
    state.coreFlash = 0;
    makeStars();
  }

  reset();

  return {
    state,
    reset,
    startGame() {
      reset();
      startWave(1);
    },
    step(dt, controls, attract) {
      if (attract) {
        stepAttract(dt);
        return 0;
      }
      if (state.waveState === 'over') {
        stepParticles(dt);
        return 0;
      }
      return stepPlay(dt, controls || { orbit: 0, aimAngle: null, firing: false });
    },
  };
}
