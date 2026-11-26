// Skylark Ring Run — the painter. Chase view over a tropical sea: sky
// gradient, sun and clouds, distant peaks, blue water, green islands with
// beaches and a runway, glowing amber rings, balloons, then the Skylark
// herself in the foreground, then the HUD and the lit instrument panel.
import { HORIZON_Y, MAX_ALT, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function groundY(dist) { return HORIZON_Y + 440 * (1 - clamp(dist, -100, 1500) / 1500); }
function project(state, x, alt, dist) {
  const s = clamp(1 - dist / 1650, 0.07, 1);
  return {
    x: VIEW_WIDTH / 2 + (x - state.plane.x * 0.55) * s * 1.15,
    y: groundY(dist) - alt * s * 0.52,
    s,
  };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 40);
    g.addColorStop(0, '#2f7fd0'); g.addColorStop(0.55, '#7ec3ee'); g.addColorStop(1, '#cfeefb');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_WIDTH, HORIZON_Y + 44);
    // Sun with a warm halo.
    const sg = ctx.createRadialGradient(1080, 82, 8, 1080, 82, 90);
    sg.addColorStop(0, 'rgba(255,244,180,0.95)'); sg.addColorStop(0.35, 'rgba(255,214,110,0.55)'); sg.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(1080, 82, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(1080, 82, 34, 0, Math.PI * 2); ctx.fill();
    // Clouds, soft white puffs.
    for (const c of state.clouds) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.size, c.size * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.ellipse(c.x + c.size * 0.5, c.y + 8, c.size * 0.62, c.size * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.ellipse(c.x - c.size * 0.5, c.y + 10, c.size * 0.55, c.size * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Distant mountain silhouette on the horizon.
    ctx.fillStyle = '#5d8fb5';
    ctx.beginPath(); ctx.moveTo(0, HORIZON_Y + 6);
    ctx.lineTo(150, HORIZON_Y - 42); ctx.lineTo(300, HORIZON_Y + 6);
    ctx.lineTo(470, HORIZON_Y - 58); ctx.lineTo(640, HORIZON_Y + 6);
    ctx.lineTo(860, HORIZON_Y - 34); ctx.lineTo(1040, HORIZON_Y + 6);
    ctx.lineTo(1180, HORIZON_Y - 26); ctx.lineTo(1280, HORIZON_Y + 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(455, HORIZON_Y - 58); ctx.lineTo(470, HORIZON_Y - 58); ctx.lineTo(478, HORIZON_Y - 38); ctx.lineTo(462, HORIZON_Y - 38); ctx.closePath(); ctx.fill();
  }

  function drawSea(state) {
    const g = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW_HEIGHT);
    g.addColorStop(0, '#3f9fd8'); g.addColorStop(0.5, '#1f7fb8'); g.addColorStop(1, '#0d5c8f');
    ctx.fillStyle = g; ctx.fillRect(0, HORIZON_Y, VIEW_WIDTH, VIEW_HEIGHT - HORIZON_Y);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i += 1) {
      const y = HORIZON_Y + 30 + i * 52 + ((state.distance * 0.4 + i * 37) % 52);
      ctx.beginPath(); ctx.moveTo(60 + (i % 3) * 40, y); ctx.lineTo(300 + (i % 4) * 90, y); ctx.stroke();
    }
  }

  function drawIslands(state) {
    const sorted = [...state.islands].sort((a, b) => b.dist - a.dist);
    for (const isle of sorted) {
      const p = project(state, isle.x, 0, isle.dist);
      const w = isle.radius * p.s * 2.1;
      const h = Math.max(10, isle.radius * p.s * 0.42);
      // Beach rim, then green island, then a peak.
      ctx.fillStyle = '#f2e3b0';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, w / 2 + 8 * p.s, h / 2 + 5 * p.s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isle.main ? '#3f9e4d' : '#4caf5e';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2f7d3d';
      ctx.beginPath(); ctx.ellipse(p.x - w * 0.18, p.y - h * 0.08, w * 0.28, h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      // Mountain on the island.
      const mh = isle.height * p.s * 0.55;
      ctx.fillStyle = '#3a6b4f';
      ctx.beginPath(); ctx.moveTo(p.x - w * 0.22, p.y); ctx.lineTo(p.x, p.y - mh); ctx.lineTo(p.x + w * 0.22, p.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eef6ff';
      ctx.beginPath(); ctx.moveTo(p.x - w * 0.05, p.y - mh * 0.78); ctx.lineTo(p.x, p.y - mh); ctx.lineTo(p.x + w * 0.05, p.y - mh * 0.78); ctx.closePath(); ctx.fill();
      // Palm trees as little green fans.
      ctx.strokeStyle = '#1f6b2e'; ctx.lineWidth = Math.max(1, 2 * p.s);
      for (let i = 0; i < isle.palms; i += 1) {
        const tx = p.x - w * 0.32 + i * (w * 0.64 / Math.max(1, isle.palms - 1));
        ctx.beginPath(); ctx.moveTo(tx, p.y - 2); ctx.lineTo(tx, p.y - 14 * p.s); ctx.stroke();
        ctx.fillStyle = '#2e8b3f';
        ctx.beginPath(); ctx.ellipse(tx, p.y - 15 * p.s, 8 * p.s, 4 * p.s, -0.4, 0, Math.PI * 2); ctx.fill();
      }
      if (isle.main) drawRunway(state, p, w, h);
    }
  }

  function drawRunway(state, p, w, h) {
    const nearY = p.y + h * 0.28;
    const farY = p.y - h * 0.18;
    ctx.fillStyle = '#3c4148';
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.16, nearY); ctx.lineTo(p.x + w * 0.16, nearY);
    ctx.lineTo(p.x + w * 0.07, farY); ctx.lineTo(p.x - w * 0.07, farY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f5c542';
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.02, nearY - 4); ctx.lineTo(p.x + w * 0.02, nearY - 4); ctx.lineTo(p.x + w * 0.012, farY + 4); ctx.lineTo(p.x - w * 0.012, farY + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i += 1) {
      const y = nearY - ((nearY - farY) * (i + 0.5)) / 4;
      ctx.fillRect(p.x - 3, y, 6, 5);
    }
    text(ctx, 'SKYLARK FIELD', p.x, farY - 16, Math.max(10, 15 * p.s + 4), '#ffffff', 'center', 800);
  }

  function drawRings(state) {
    const sorted = [...state.ringsList].sort((a, b) => b.dist - a.dist);
    for (const ring of sorted) {
      if (ring.dist < -40 || ring.dist > 1500) continue;
      const p = project(state, ring.x, ring.alt, ring.dist);
      const r = 78 * p.s + 18;
      if (ring.collected) continue;
      const glow = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, r * 1.5);
      glow.addColorStop(0, 'rgba(255,190,60,0.35)'); glow.addColorStop(1, 'rgba(255,190,60,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffb63d'; ctx.lineWidth = Math.max(4, 13 * p.s + 3);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#fff2c4'; ctx.lineWidth = Math.max(2, 4 * p.s + 1);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff7d6';
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.92, Math.max(2, 4 * p.s + 1), 0, Math.PI * 2); ctx.fill();
      }
      text(ctx, 'RING', p.x, p.y - r - 14, Math.max(11, 13 * p.s + 5), '#ffe9a8', 'center', 800);
    }
  }

  function drawHazards(state) {
    for (const peak of state.peaks) {
      if (peak.dist < -40 || peak.dist > 1500) continue;
      const p = project(state, peak.x, 0, peak.dist);
      const h = peak.height * p.s * 0.55;
      const w = 90 * p.s + 22;
      ctx.fillStyle = '#6b4a3a';
      ctx.beginPath(); ctx.moveTo(p.x - w, p.y); ctx.lineTo(p.x, p.y - h); ctx.lineTo(p.x + w, p.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(p.x - w * 0.22, p.y - h * 0.72); ctx.lineTo(p.x, p.y - h); ctx.lineTo(p.x + w * 0.22, p.y - h * 0.72); ctx.closePath(); ctx.fill();
      text(ctx, '▲ PEAK', p.x, p.y - h - 12, 12, '#ffd9d9', 'center', 800);
    }
    for (const b of state.balloons) {
      if (b.dist < -40 || b.dist > 1500) continue;
      const p = project(state, b.x, b.alt, b.dist);
      const r = 26 * p.s + 10;
      ctx.fillStyle = b.hue;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 1.15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.45, r * 1.15, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#7a5230'; ctx.fillRect(p.x - r * 0.3, p.y + r * 1.15, r * 0.6, r * 0.45);
      ctx.strokeStyle = '#5a3a20'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(p.x - r * 0.6, p.y + r * 0.7); ctx.lineTo(p.x - r * 0.3, p.y + r * 1.15); ctx.moveTo(p.x + r * 0.6, p.y + r * 0.7); ctx.lineTo(p.x + r * 0.3, p.y + r * 1.15); ctx.stroke();
    }
  }

  function drawPlane(state) {
    const p = state.plane;
    const blink = Math.floor(state.elapsed * 2) % 2 === 0;
    const cx = VIEW_WIDTH / 2 + p.bank * 1.4;
    const cy = 512;
    const inv = state.invuln > 0 && Math.floor(state.elapsed * 8) % 2 === 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((p.bank * Math.PI) / 180 * 0.35);
    if (inv) ctx.globalAlpha = 0.35;
    // Propeller blur disc at the nose (top, away from the camera).
    ctx.fillStyle = 'rgba(200,220,240,0.35)';
    ctx.beginPath(); ctx.ellipse(0, -118, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,110,130,0.9)'; ctx.lineWidth = 3;
    const pa = state.elapsed * 22;
    ctx.beginPath(); ctx.moveTo(Math.cos(pa) * 30, -118 + Math.sin(pa) * 8); ctx.lineTo(-Math.cos(pa) * 30, -118 - Math.sin(pa) * 8); ctx.stroke();
    // Tail fin and tailplane.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(-14, 62); ctx.lineTo(0, 18); ctx.lineTo(14, 62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath(); ctx.moveTo(-58, 66); ctx.lineTo(58, 66); ctx.lineTo(44, 82); ctx.lineTo(-44, 82); ctx.closePath(); ctx.fill();
    // Main wings, shaded.
    const wg = ctx.createLinearGradient(-150, 0, 150, 0);
    wg.addColorStop(0, '#dfe9f2'); wg.addColorStop(0.5, '#ffffff'); wg.addColorStop(1, '#dfe9f2');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.moveTo(-168, 18); ctx.lineTo(-30, 2); ctx.lineTo(30, 2); ctx.lineTo(168, 18); ctx.lineTo(150, 44); ctx.lineTo(-150, 44); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b8c6d4'; ctx.lineWidth = 2; ctx.stroke();
    // Fuselage, tapering to the nose, with a shaded belly.
    const fg = ctx.createLinearGradient(-40, 0, 40, 0);
    fg.addColorStop(0, '#f39c5a'); fg.addColorStop(0.5, '#ffd9a0'); fg.addColorStop(1, '#e67e2e');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(-34, 78); ctx.quadraticCurveTo(-40, -40, -16, -112); ctx.quadraticCurveTo(0, -124, 16, -112); ctx.quadraticCurveTo(40, -40, 34, 78); ctx.quadraticCurveTo(0, 92, -34, 78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,60,10,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 62, 26, 26, 0, 0, Math.PI); ctx.fill();
    // Cockpit canopy.
    ctx.fillStyle = '#bfe8ff';
    ctx.beginPath(); ctx.ellipse(0, -58, 17, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(-5, -70, 6, 12, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a20'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -58, 17, 34, 0, 0, Math.PI * 2); ctx.stroke();
    // Registration and nav lights.
    text(ctx, 'SKY-7', 0, 28, 15, '#5a2d0a', 'center', 800);
    if (blink) {
      ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(-166, 30, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2ecc40'; ctx.beginPath(); ctx.arc(166, 30, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Speed lines when fast.
    if (p.speed > 210) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        const y = 180 + i * 70 + ((state.distance * 3 + i * 53) % 70);
        ctx.beginPath(); ctx.moveTo(40 + (i % 2) * 30, y); ctx.lineTo(120 + (i % 2) * 30, y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(1160 - (i % 2) * 30, y); ctx.lineTo(1240 - (i % 2) * 30, y); ctx.stroke();
      }
    }
  }

  function drawHud(state, screen) {
    ctx.fillStyle = 'rgba(8,24,44,0.72)';
    roundRect(ctx, 12, 10, VIEW_WIDTH - 24, 52, 10); ctx.fill();
    text(ctx, `ALT ${Math.round(state.plane.alt * 3)} ft`, 30, 36, 20, '#bfe8ff', 'left', 800);
    text(ctx, `SPD ${Math.round(state.plane.speed)} kn`, 250, 36, 20, '#bfe8ff', 'left', 800);
    text(ctx, `HDG ${String(Math.round(state.plane.heading)).padStart(3, '0')}°`, 470, 36, 20, '#ffe9a8', 'left', 800);
    // Compass strip.
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(640, 20, 180, 30);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(727, 18, 3, 34);
    for (let d = -60; d <= 60; d += 30) {
      const hdg = (Math.round(state.plane.heading) + d + 360) % 360;
      text(ctx, String(hdg).padStart(3, '0'), 730 + d * 1.4, 36, 12, '#ffffff', 'center', 700);
    }
    text(ctx, `SCORE ${state.score}`, 850, 36, 20, '#ffffff', 'left', 800);
    text(ctx, `RINGS ${state.rings}`, 1010, 36, 18, '#ffd166', 'left', 800);
    const mm = Math.floor(state.timeLeft / 60);
    const ss = Math.floor(state.timeLeft % 60);
    text(ctx, `${mm}:${String(ss).padStart(2, '0')}`, 1130, 36, 20, state.timeLeft < 20 ? '#ff6b5e' : '#ffffff', 'left', 800);
    text(ctx, `♥ ${'♥'.repeat(Math.max(0, state.lives))}${'♡'.repeat(Math.max(0, 3 - state.lives))}`, 1215, 36, 16, '#ff7b7b', 'right', 800);
    if (state.messageT > 0) {
      ctx.fillStyle = 'rgba(8,24,44,0.65)';
      roundRect(ctx, VIEW_WIDTH / 2 - 170, 84, 340, 44, 10); ctx.fill();
      text(ctx, state.message, VIEW_WIDTH / 2, 107, 24, '#ffd166', 'center', 800);
    }
    if (screen === SCREEN_PLAY) {
      text(ctx, '↑↓ pitch   ←→ bank   SHIFT throttle   P pause', VIEW_WIDTH / 2, 588, 13, 'rgba(255,255,255,0.95)', 'center', 600);
    }
  }

  function drawInstruments(state) {
    // Lit instrument panel along the bottom.
    ctx.fillStyle = 'rgba(10,18,32,0.88)';
    roundRect(ctx, 12, 596, VIEW_WIDTH - 24, 112, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(120,200,255,0.5)'; ctx.lineWidth = 1.5;
    roundRect(ctx, 12, 596, VIEW_WIDTH - 24, 112, 12); ctx.stroke();
    // Artificial horizon ball.
    const hx = 92; const hy = 652;
    ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, 42, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#3d9be9'; ctx.fillRect(hx - 44, hy - 44, 88, 44 - state.plane.pitch);
    ctx.fillStyle = '#7a5230'; ctx.fillRect(hx - 44, hy - state.plane.pitch, 88, 44 + state.plane.pitch);
    ctx.rotate((-state.plane.bank * Math.PI) / 180);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(hx - 44, hy - 1, 88, 2);
    ctx.restore();
    ctx.strokeStyle = '#8fd4ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hx, hy, 42, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(hx - 8, hy); ctx.lineTo(hx + 8, hy); ctx.lineTo(hx, hy + 6); ctx.closePath(); ctx.fill();
    text(ctx, 'ATTITUDE', hx, 704, 11, '#9fc6e8', 'center', 700);
    // Altimeter tape.
    text(ctx, 'ALTITUDE', 250, 616, 12, '#9fc6e8', 'center', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(190, 626, 120, 62);
    for (let i = -1; i <= 1; i += 1) {
      const alt = Math.round((state.plane.alt * 3 + i * 300) / 100) * 100;
      text(ctx, String(alt), 250, 657 + i * 22, 13, i === 0 ? '#ffffff' : '#9fc6e8', 'center', i === 0 ? 800 : 600);
    }
    text(ctx, `${Math.round(state.plane.alt * 3)} ft`, 250, 700, 12, '#ffd166', 'center', 800);
    // Airspeed tape.
    text(ctx, 'AIRSPEED', 400, 616, 12, '#9fc6e8', 'center', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(340, 626, 120, 62);
    for (let i = -1; i <= 1; i += 1) {
      const spd = Math.round(state.plane.speed) + i * 30;
      text(ctx, String(spd), 400, 657 + i * 22, 13, i === 0 ? '#ffffff' : '#9fc6e8', 'center', i === 0 ? 800 : 600);
    }
    text(ctx, `${Math.round(state.plane.speed)} kn`, 400, 700, 12, '#ffd166', 'center', 800);
    // Fuel and throttle.
    text(ctx, 'FUEL', 540, 616, 12, '#9fc6e8', 'center', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, 490, 630, 100, 16, 6); ctx.fill();
    ctx.fillStyle = state.fuel < 25 ? '#ff6b5e' : '#2ecc40';
    roundRect(ctx, 490, 630, Math.max(4, 100 * (state.fuel / 100)), 16, 6); ctx.fill();
    text(ctx, `${Math.round(state.fuel)}%`, 540, 666, 12, '#ffffff', 'center', 700);
    text(ctx, 'THROTTLE', 660, 616, 12, '#9fc6e8', 'center', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, 610, 630, 100, 16, 6); ctx.fill();
    ctx.fillStyle = '#ffb63d';
    roundRect(ctx, 610, 630, Math.max(4, 100 * state.plane.throttle), 16, 6); ctx.fill();
    text(ctx, `${Math.round(state.plane.throttle * 100)}%`, 660, 666, 12, '#ffffff', 'center', 700);
    text(ctx, `LEVEL ${state.level}`, 660, 694, 12, '#ffd166', 'center', 800);
    // Mini map / course strip on the right.
    text(ctx, 'COURSE', 1150, 616, 12, '#9fc6e8', 'center', 700);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(1050, 680); ctx.lineTo(1250, 680); ctx.stroke();
    for (const ring of state.ringsList.slice(0, 3)) {
      const x = 1050 + (1 - ring.dist / 1400) * 200;
      ctx.strokeStyle = '#ffb63d'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, 680, 7, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#ff8c42'; ctx.beginPath(); ctx.arc(1050, 680, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'NEXT RINGS →', 1150, 700, 11, '#9fc6e8', 'center', 600);
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(6,18,36,0.55)'; ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = 'rgba(8,24,44,0.88)';
    roundRect(ctx, VIEW_WIDTH / 2 - 360, 130, 720, 320, 18); ctx.fill();
    ctx.strokeStyle = accent || '#ffb63d'; ctx.lineWidth = 3;
    roundRect(ctx, VIEW_WIDTH / 2 - 360, 130, 720, 320, 18); ctx.stroke();
    text(ctx, title, VIEW_WIDTH / 2, 185, 52, '#ffffff', 'center', 900);
    lines.forEach((line, i) => text(ctx, line, VIEW_WIDTH / 2, 245 + i * 34, 20, '#d8ecff', 'center', 600));
  }

  function draw(state, screen, best) {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const scaleX = canvas.width / VIEW_WIDTH;
    const scaleY = canvas.height / VIEW_HEIGHT;
    ctx.save(); ctx.scale(scaleX, scaleY);
    drawSky(state); drawSea(state); drawIslands(state); drawRings(state); drawHazards(state);
    drawPlane(state);
    drawHud(state, screen);
    drawInstruments(state);
    if (screen === SCREEN_TITLE) {
      overlay('SKYLARK RING RUN', [
        'Fly the Skylark through the amber rings over Skylark Field.',
        'Arrows / WASD to pitch and bank  •  Shift throttle up  •  Ctrl throttle down',
        'Mouse drag steers too  •  P pause  •  Rings give +100, +3 s and fuel',
        'Mind the peaks and balloons — 3 lives, 120 seconds.',
        'Press ENTER to fly',
      ], '#ffb63d');
      if (best > 0) text(ctx, `BEST ${best}`, VIEW_WIDTH / 2, 425, 20, '#ffd166', 'center', 800);
    } else if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Take a breath, pilot.', 'Press P to keep flying'], '#8fd4ff');
    } else if (screen === SCREEN_OVER) {
      overlay('FLIGHT OVER', [
        state.overReason || 'COURSE COMPLETE',
        `SCORE ${state.score}   •   RINGS ${state.rings}   •   LEVEL ${state.level}`,
        `BEST ${Math.max(best, state.score)}`,
        'Press R to fly again',
      ], '#ff6b5e');
    }
    ctx.restore();
  }

  return { draw };
}
