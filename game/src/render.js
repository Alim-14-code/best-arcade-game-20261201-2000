// Everything the eye sees: the starfield, the reactor core, the orbiting
// ship, the invaders, the bolts, and the HUD — score dead centre at the
// top, lives in the top-left corner, the wave in the top-right. One canvas,
// no images, no fonts to download: system fonts only, shapes only.
import {
  BOLT_RADIUS, CENTER, COLORS, CORE_RADIUS, LIVES, ORBIT_RADIUS, PLAYER_RADIUS,
  VIEW,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function drawPolygon(ctx, x, y, sides, radius, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = rotation + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawShip(ctx, x, y, angle) {
  // A dart pointing away from the core, with a bright cockpit dot.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(0, -PLAYER_RADIUS - 4);
  ctx.lineTo(PLAYER_RADIUS * 0.75, PLAYER_RADIUS);
  ctx.lineTo(0, PLAYER_RADIUS * 0.45);
  ctx.lineTo(-PLAYER_RADIUS * 0.75, PLAYER_RADIUS);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.playerGlow;
  ctx.beginPath();
  ctx.arc(0, -3, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, screen, best) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  // Score: the biggest number on the screen, dead centre at the top.
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 14);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('S C O R E', VIEW.width / 2, 50);
  // The risk multiplier rides under the score while it is above x1.
  if (state.mult > 1 && screen === SCREEN_PLAY) {
    ctx.fillStyle = COLORS.bolt;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`RISK x${state.mult}`, VIEW.width / 2, 68);
  }

  // Lives: small ships in the top-left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('L I V E S', 18, 16);
  for (let i = 0; i < LIVES; i += 1) {
    const x = 30 + i * 26;
    const y = 48;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = i < state.lives ? 1 : 0.25;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Wave: top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, VIEW.width - 18, 16);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('BEST ' + String(Math.max(best, state.score)).padStart(6, '0'), VIEW.width - 18, 44);
}

function drawCore(ctx, state, time) {
  const pulse = 1 + Math.sin(time * 3) * 0.06;
  const flash = state.coreFlash > 0 ? 0.8 : 0;
  const glow = ctx.createRadialGradient(CENTER.x, CENTER.y, 0, CENTER.x, CENTER.y, CORE_RADIUS * 3.2);
  glow.addColorStop(0, 'rgba(255, 122, 26, 0.55)');
  glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, CORE_RADIUS * 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(CENTER.x, CENTER.y);
  ctx.rotate(time * 0.4);
  ctx.fillStyle = COLORS.core;
  drawPolygon(ctx, 0, 0, 8, CORE_RADIUS * pulse, 0);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  drawPolygon(ctx, 0, 0, 8, CORE_RADIUS * 0.55 * pulse, Math.PI / 8);
  ctx.fill();
  ctx.restore();

  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 77, 77, ${flash * 0.5})`;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, CORE_RADIUS * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // The orbit ring the ship rides on, and the danger ring at the core.
  ctx.strokeStyle = 'rgba(141, 150, 194, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, ORBIT_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255, 77, 77, 0.45)';
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, CORE_RADIUS + 12, 0, Math.PI * 2);
  ctx.stroke();
}

function drawEnemies(ctx, state) {
  for (const e of state.enemies) {
    const sides = e.kind === 'shard' ? 3 : e.kind === 'dart' ? 4 : 6;
    const radius = e.kind === 'shard' ? 13 : e.kind === 'dart' ? 11 : 18;
    const x = CENTER.x + Math.cos(e.angle) * e.radius;
    const y = CENTER.y + Math.sin(e.angle) * e.radius;
    ctx.save();
    ctx.translate(x, y);
    // A faint warning halo so the nearest threat reads at a glance.
    ctx.strokeStyle = COLORS[e.kind];
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : COLORS[e.kind];
    drawPolygon(ctx, 0, 0, sides, radius, e.spin);
    ctx.fill();
    ctx.fillStyle = 'rgba(7, 10, 24, 0.85)';
    drawPolygon(ctx, 0, 0, sides, radius * 0.45, e.spin + 0.5);
    ctx.fill();
    // Splitters carry two hit points: a bright dot marks the second.
    if (e.kind === 'splitter' && e.hp > 1) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawBolts(ctx, state) {
  ctx.fillStyle = COLORS.bolt;
  for (const b of state.bolts) {
    const x = CENTER.x + Math.cos(b.angle) * b.radius;
    const y = CENTER.y + Math.sin(b.angle) * b.radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(b.angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, BOLT_RADIUS + 4, BOLT_RADIUS * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawOverlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(7, 10, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent || COLORS.text;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(title, VIEW.width / 2, VIEW.height / 2 - 110);
  ctx.fillStyle = COLORS.text;
  ctx.font = '400 19px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, VIEW.height / 2 - 40 + i * 32);
  });
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = VIEW.width * dpr;
    canvas.height = VIEW.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  return {
    draw(state, screen, best) {
      ctx.save();
      // Screen shake after a hit: a few pixels, fading fast.
      if (state.shake > 0) {
        const s = state.shake * 22;
        ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      }
      ctx.fillStyle = COLORS.background;
      ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);

      // Starfield, twinkling on the game clock.
      for (const star of state.stars) {
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.5 + star.twinkle));
        ctx.fillStyle = COLORS.star;
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
      ctx.globalAlpha = 1;

      drawCore(ctx, state, state.time);
      drawBolts(ctx, state);
      drawEnemies(ctx, state);
      drawParticles(ctx, state);

      if (screen !== SCREEN_TITLE) {
        const px = CENTER.x + Math.cos(state.angle) * ORBIT_RADIUS;
        const py = CENTER.y + Math.sin(state.angle) * ORBIT_RADIUS;
        const blink = state.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
        if (!blink) drawShip(ctx, px, py, state.angle);
      }

      drawHud(ctx, state, screen, best);

      if (state.bannerTimer > 0 && screen === SCREEN_PLAY) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = COLORS.bolt;
        ctx.font = '800 30px system-ui, sans-serif';
        ctx.globalAlpha = Math.min(1, state.bannerTimer);
        ctx.fillText(state.banner, VIEW.width / 2, 150);
        ctx.globalAlpha = 1;
      }

      if (screen === SCREEN_TITLE) {
        drawOverlay(ctx, 'NOVA RING', [
          'The core is under attack. You are its only orbit.',
          '← → or mouse to orbit  •  SPACE or click to fire',
          'Let nothing touch the core. Graze invaders to raise RISK x8.',
          '',
          'Press SPACE or click to launch',
          'P pause  •  M mute',
        ], COLORS.core);
      } else if (screen === SCREEN_PAUSED) {
        drawOverlay(ctx, 'PAUSED', [
          'Press P or SPACE to keep defending',
          `Score ${state.score}  •  Wave ${state.wave}`,
        ]);
      } else if (screen === SCREEN_OVER) {
        drawOverlay(ctx, 'GAME OVER', [
          `FINAL SCORE  ${state.score}`,
          `WAVE REACHED  ${state.wave}     BEST  ${Math.max(best, state.score)}`,
          '',
          'Press SPACE or click to fly again',
        ], COLORS.danger);
      }
      ctx.restore();
    },
  };
}
