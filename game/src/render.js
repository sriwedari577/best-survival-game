// drawGame: the whole vale on one canvas — ground, pond, nodes, camp,
// wolves and the keeper — then night lighting, rain and fog. The art is
// flat shapes with warm rims, drawn fresh every frame, no image files.
import { daylightLevel, isNightTime } from './daynight.js';

export function spawnBurst(state, x, y, colour, count) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 130;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.45 + Math.random() * 0.35, maxLife: 0.8, colour, size: 2.5 + Math.random() * 3.5 });
  }
}

export function spawnFloater(state, x, y, text, colour) {
  state.floaters.push({ x, y, text, colour, life: 1.15, maxLife: 1.15 });
}

export function updateFx(state, dt) {
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  // Staged screenshots freeze their floating labels so the text survives
  // the wait for the frame; live play lets labels rise and fade.
  if (state.stagedShot) return;
  for (const f of state.floaters) { f.y -= 34 * dt; f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
}

export function drawGame(ctx, state) {
  const { camera, view } = state;
  const light = daylightLevel(state.dayFrac);
  ctx.save();
  ctx.fillStyle = groundColour(light, state.raining);
  ctx.fillRect(0, 0, view.w, view.h);
  drawGroundPatches(ctx, state, light);
  drawPond(ctx, state, light);
  drawDecor(ctx, state, light);
  const drawables = [];
  for (const node of state.world.nodes) drawables.push({ y: node.y, draw: () => drawNode(ctx, state, node, light) });
  for (const s of state.structures) drawables.push({ y: s.y, draw: () => drawStructure(ctx, state, s, light) });
  for (const wolf of state.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, state, wolf, light) });
  drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state, light) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  drawParticles(ctx, state);
  drawFloaters(ctx, state);
  drawNightLighting(ctx, state, light);
  drawRain(ctx, state);
  drawFog(ctx, state);
  drawThreatIndicators(ctx, state);
  ctx.restore();
  if (state.player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(229,72,77,${state.player.hurtFlash * 0.35})`;
    ctx.fillRect(0, 0, view.w, view.h);
  }
}

function groundColour(light, raining) {
  const r = Math.round(74 + (1 - light) * -22 + (raining ? -8 : 0) + (1 - light) * 26);
  const g = Math.round(112 + (1 - light) * -38 + (raining ? -6 : 0));
  const b = Math.round(58 + (1 - light) * -8 - (1 - light) * 6);
  return `rgb(${r},${g},${b})`;
}

function drawGroundPatches(ctx, state, light) {
  const { camera } = state;
  ctx.save();
  // Soft mottling: deterministic patches from the seed, cheap and pretty.
  for (let i = 0; i < 90; i += 1) {
    const px = ((i * 397) % state.world.width) - camera.x;
    const py = ((i * 251) % state.world.height) - camera.y;
    if (px < -120 || py < -120 || px > state.view.w + 120 || py > state.view.h + 120) continue;
    ctx.fillStyle = i % 3 === 0 ? `rgba(255,235,170,${0.05 * light + 0.01})` : `rgba(20,40,20,${0.07 * light + 0.02})`;
    ctx.beginPath();
    ctx.ellipse(px, py, 60 + (i % 5) * 22, 34 + (i % 4) * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPond(ctx, state, light) {
  const p = state.world.pond;
  const x = p.x - state.camera.x;
  const y = p.y - state.camera.y;
  if (x < -300 || y < -260 || x > state.view.w + 300 || y > state.view.h + 260) return;
  ctx.save();
  ctx.fillStyle = light > 0.6 ? '#4f8fa8' : '#2c5568';
  ctx.beginPath(); ctx.ellipse(x, y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.ellipse(x - 40, y - 24, p.rx * 0.55, p.ry * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240,230,180,0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(x, y, p.rx + 6, p.ry + 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MIRROR POND', x, y - p.ry - 12);
  ctx.restore();
}

function drawDecor(ctx, state, light) {
  const { camera } = state;
  const t = state.elapsed;
  for (const d of state.world.decor) {
    const x = d.x - camera.x;
    const y = d.y - camera.y;
    if (x < -20 || y < -20 || x > state.view.w + 20 || y > state.view.h + 20) continue;
    const sway = Math.sin(t * 1.4 + d.sway) * 2;
    ctx.save();
    if (d.kind === 'tuft') {
      // Short dark blades, close to the ground colour: texture, not scratches.
      ctx.strokeStyle = light > 0.6 ? '#2f6b2e' : '#234d22';
      ctx.lineWidth = 2.5;
      for (let k = -1; k <= 1; k += 1) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + k * 3 + sway * 0.5, y - 5, x + k * 4 + sway * 0.5, y - 8); ctx.stroke();
      }
    } else if (d.kind === 'bloom') {
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath(); ctx.arc(x + sway * 0.4, y - 6, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e86a8a';
      for (let k = 0; k < 5; k += 1) {
        const a = (k / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * 5 + sway * 0.4, y - 6 + Math.sin(a) * 5, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#c96f4a';
      ctx.beginPath(); ctx.arc(x, y - 4, d.size * 0.7, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#f5ead2';
      ctx.fillRect(x - 1.5, y - 8, 3, 8);
    }
    ctx.restore();
  }
}

export function drawNode(ctx, state, node, light) {
  const x = node.x - state.camera.x;
  const y = node.y - state.camera.y;
  if (x < -90 || y < -110 || x > state.view.w + 90 || y > state.view.h + 90) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y + 6, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  if (node.hp <= 0) {
    // A worked node leaves a stump / pebbles / bare bush until it regrows.
    ctx.fillStyle = node.kind === 'tree' ? '#7a5230' : node.kind === 'rock' ? '#8f887c' : '#4a6b35';
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('regrowing…', x, y - 18);
    ctx.restore();
    return;
  }
  const sway = Math.sin(state.elapsed * 1.2 + node.sway) * 2.5;
  if (node.kind === 'tree') {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x - 6, y - 26, 12, 32);
    const greens = ['#2e6b34', '#35853d', '#2a5f30'];
    for (let layer = 0; layer < 3; layer += 1) {
      ctx.fillStyle = greens[layer];
      const w = 44 - layer * 10;
      const top = y - 88 + layer * 26;
      ctx.beginPath();
      ctx.moveTo(x + sway * (layer + 1) * 0.4, top);
      ctx.lineTo(x - w / 2, top + 34);
      ctx.lineTo(x + w / 2, top + 34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x + 14, y - 52, 3, 0, Math.PI * 2); ctx.fill();
  } else if (node.kind === 'rock') {
    ctx.fillStyle = '#9a948a';
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 4); ctx.lineTo(x - 16, y - 26); ctx.lineTo(x + 8, y - 32); ctx.lineTo(x + 26, y - 6); ctx.lineTo(x + 18, y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9c2b4';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 24); ctx.lineTo(x + 6, y - 30); ctx.lineTo(x + 12, y - 12); ctx.lineTo(x - 8, y - 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7d766c';
    ctx.beginPath(); ctx.arc(x - 6, y - 8, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#3f7d3a';
    ctx.beginPath(); ctx.arc(x - 12, y - 10, 16, 0, Math.PI * 2); ctx.arc(x + 12, y - 10, 16, 0, Math.PI * 2); ctx.arc(x, y - 20, 18, 0, Math.PI * 2); ctx.fill();
    if (node.berries > 0) {
      ctx.fillStyle = '#e85d75';
      const spots = [[-14, -16], [4, -24], [14, -10], [-2, -8]];
      for (const [sx, sy] of spots) { ctx.beginPath(); ctx.arc(x + sx, y + sy, 4.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#ffd6de';
      ctx.beginPath(); ctx.arc(x + 4, y - 26, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Health pips on a worked node, so a swing reads instantly.
  if (node.hp < node.maxHp) {
    for (let i = 0; i < node.maxHp; i += 1) {
      ctx.fillStyle = i < node.hp ? '#ffd166' : 'rgba(0,0,0,0.35)';
      ctx.fillRect(x - 18 + i * 13, y - 108, 10, 6);
    }
  }
  ctx.restore();
}

export function drawStructure(ctx, state, s, light) {
  const x = s.x - state.camera.x;
  const y = s.y - state.camera.y;
  if (x < -120 || y < -120 || x > state.view.w + 120 || y > state.view.h + 120) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 42, 11, 0, 0, Math.PI * 2); ctx.fill();
  if (s.kind === 'campfire') {
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 18, y + 6); ctx.lineTo(x + 18, y - 8); ctx.moveTo(x + 18, y + 6); ctx.lineTo(x - 18, y - 8); ctx.stroke();
    ctx.fillStyle = '#8a8f98';
    for (const [sx, sy] of [[-12, 4], [10, 5], [0, 8]]) { ctx.beginPath(); ctx.arc(x + sx, y + sy, 6, 0, Math.PI * 2); ctx.fill(); }
    const flick = Math.sin(state.elapsed * 9 + s.x) * 4 + Math.sin(state.elapsed * 17) * 2;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 2);
    ctx.quadraticCurveTo(x - 6, y - 30 - flick, x, y - 18);
    ctx.quadraticCurveTo(x + 6, y - 30 - flick, x + 13, y - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 2);
    ctx.quadraticCurveTo(x, y - 20 - flick, x + 7, y - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('CAMPFIRE — wolf ward', x, y - 44);
  } else {
    ctx.fillStyle = '#a9713f';
    ctx.beginPath();
    ctx.moveTo(x - 46, y + 10); ctx.lineTo(x, y - 52); ctx.lineTo(x + 46, y + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.moveTo(x - 46, y + 10); ctx.lineTo(x, y - 52); ctx.lineTo(x + 22, y + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a3520';
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 10); ctx.lineTo(x, y - 26); ctx.lineTo(x + 14, y + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath(); ctx.arc(x + 30, y - 44, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SHELTER — rest heals', x, y - 62);
  }
  ctx.restore();
}

export function drawWolf(ctx, state, wolf, light) {
  const x = wolf.x - state.camera.x;
  const y = wolf.y - state.camera.y;
  if (x < -80 || y < -80 || x > state.view.w + 80 || y > state.view.h + 80) return;
  const run = Math.sin(state.elapsed * 10 + wolf.wobble) * 5;
  const facingLeft = Math.cos(wolf.facing || 0) < 0;
  const bulk = wolf.bulk || 1;
  const coats = [
    { body: '#7d848d', back: '#9399a1', snout: '#5d636b' },
    { body: '#5a6068', back: '#6e747d', snout: '#43484f' },
    { body: '#7a6a58', back: '#8d7c66', snout: '#5d5044' },
  ];
  const coat = coats[wolf.coat || 0] || coats[0];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(bulk, bulk);
  if (facingLeft) ctx.scale(-1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 12, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Tail, body, head — a dusk wolf in its own coat, bigger and paler when alpha.
  ctx.fillStyle = wolf.alpha ? '#aab0b8' : coat.body;
  ctx.beginPath(); ctx.moveTo(-30, -14); ctx.quadraticCurveTo(-46, -22 + run * 0.4, -44, -8); ctx.quadraticCurveTo(-34, -8, -28, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-2, -8, 30, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = wolf.alpha ? '#c3c8cf' : coat.back;
  ctx.beginPath(); ctx.ellipse(-2, -12, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Legs
  ctx.fillStyle = wolf.alpha ? '#aab0b8' : coat.body;
  const legSwing = Math.sin(state.elapsed * 10 + wolf.wobble) * 6;
  ctx.fillRect(12, -2, 6, 14 + legSwing * 0.3);
  ctx.fillRect(-2, -2, 6, 14 - legSwing * 0.3);
  ctx.fillRect(-20, -2, 6, 14 + legSwing * 0.3);
  // Head, ears, snout
  ctx.beginPath(); ctx.arc(28, -20, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(20, -30); ctx.lineTo(23, -42); ctx.lineTo(29, -31); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(30, -31); ctx.lineTo(35, -41); ctx.lineTo(38, -29); ctx.closePath(); ctx.fill();
  ctx.fillStyle = wolf.alpha ? '#aab0b8' : coat.snout;
  ctx.beginPath(); ctx.ellipse(40, -18, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1f24';
  ctx.beginPath(); ctx.arc(43, -19, 2.6, 0, Math.PI * 2); ctx.fill();
  // Eyes glow at night; the alpha wears a pale blaze.
  ctx.fillStyle = isNightTime(state.dayFrac) ? '#ffd166' : '#2b2f36';
  ctx.beginPath(); ctx.arc(30, -23, 2.8, 0, Math.PI * 2); ctx.fill();
  if (wolf.alpha) {
    ctx.fillStyle = '#f5ead2';
    ctx.beginPath(); ctx.moveTo(28, -32); ctx.lineTo(33, -24); ctx.lineTo(24, -24); ctx.closePath(); ctx.fill();
  }
  if (wolf.hurtTimer > 0) {
    ctx.fillStyle = 'rgba(255,80,80,0.5)';
    ctx.beginPath(); ctx.ellipse(-2, -10, 32, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Labels after the restore, in unflipped screen space: text inside the
  // facing flip would read backwards for wolves facing left.
  ctx.save();
  ctx.textAlign = 'center';
  if (wolf.alpha) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('ALPHA', x, y - 74);
  }
  if (wolf.hp < wolf.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x - 24, y - 52, 48, 6);
    ctx.fillStyle = '#e5484d'; ctx.fillRect(x - 24, y - 52, 48 * (wolf.hp / wolf.maxHp), 6);
  }
  ctx.fillStyle = '#ff5c5c';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('DUSK WOLF', x, y - 56);
  ctx.fillText('DUSK WOLF', x, y - 56);
  ctx.restore();
}

export function drawPlayer(ctx, state, light) {
  const p = state.player;
  const x = p.x - state.camera.x;
  const y = p.y - state.camera.y;
  const bob = p.moving ? Math.sin(state.elapsed * 11) * 2.4 : Math.sin(state.elapsed * 2) * 1;
  const swing = p.swingTimer > 0 ? Math.sin((0.28 - p.swingTimer) / 0.28 * Math.PI) : 0;
  ctx.save();
  ctx.translate(x, y + bob * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 12, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Boots and legs
  ctx.fillStyle = '#3a2c22';
  const step = p.moving ? Math.sin(state.elapsed * 11) * 6 : 0;
  ctx.fillRect(-9, -2 + step * 0.2, 7, 14 - step * 0.2);
  ctx.fillRect(3, -2 - step * 0.2, 7, 14 + step * 0.2);
  // Amber cloak — Wren the keeper, hooded, with a satchel.
  ctx.fillStyle = p.hurtFlash > 0 ? '#ff8a5c' : '#d98e2b';
  ctx.beginPath();
  ctx.moveTo(-15, 10); ctx.quadraticCurveTo(-19, -18, -8, -28); ctx.lineTo(8, -28); ctx.quadraticCurveTo(19, -18, 15, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8641c';
  ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(-15, 10); ctx.lineTo(-4, 10); ctx.closePath(); ctx.fill();
  // Hood and face
  ctx.fillStyle = '#b8741f';
  ctx.beginPath(); ctx.arc(0, -32, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c99b';
  ctx.beginPath(); ctx.arc(2, -31, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2f36';
  ctx.beginPath(); ctx.arc(5, -32, 1.6, 0, Math.PI * 2); ctx.fill();
  // Satchel
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-16, -14, 7, 9);
  // Spear or stick, swung toward the mouse aim.
  ctx.save();
  ctx.rotate(p.aimAngle);
  ctx.translate(10, 0);
  ctx.rotate(-0.5 + swing * 1.1);
  if (p.hasSpear) {
    ctx.strokeStyle = '#8a6a3f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(34, 0); ctx.stroke();
    ctx.fillStyle = '#d8d2c4';
    ctx.beginPath(); ctx.moveTo(34, -5); ctx.lineTo(46, 0); ctx.lineTo(34, 5); ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(24, 0); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  // Name + aim ring, readable at a glance.
  ctx.save();
  // Swing swoosh: a brief bright arc in the aim direction, so every
  // gather swing and spear hit reads the instant it lands.
  if (p.swingTimer > 0) {
    const reach = p.hasSpear ? 62 : 44;
    ctx.globalAlpha = Math.max(0, p.swingTimer / 0.28) * 0.85;
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y - 12, reach, p.aimAngle - 0.7, p.aimAngle + 0.7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('WREN', x, y - 52);
  ctx.fillText('WREN', x, y - 52);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x + Math.cos(p.aimAngle) * 30, y + Math.sin(p.aimAngle) * 30, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x - state.camera.x, p.y - state.camera.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px system-ui, sans-serif';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.strokeText(f.text, f.x - state.camera.x, f.y - state.camera.y);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x - state.camera.x, f.y - state.camera.y);
  }
  ctx.restore();
}

function drawNightLighting(ctx, state, light) {
  const nightness = 1 - light;
  if (nightness <= 0.05) return;
  const { view } = state;
  ctx.save();
  // Darkness layer with holes of warm light around the keeper and fires.
  const off = document.createElement('canvas');
  off.width = Math.max(2, Math.floor(view.w));
  off.height = Math.max(2, Math.floor(view.h));
  const octx = off.getContext('2d');
  octx.fillStyle = `rgba(10,14,38,${0.62 * nightness})`;
  octx.fillRect(0, 0, off.width, off.height);
  octx.globalCompositeOperation = 'destination-out';
  const px = state.player.x - state.camera.x;
  const py = state.player.y - state.camera.y;
  const playerGlow = octx.createRadialGradient(px, py, 20, px, py, 190);
  playerGlow.addColorStop(0, 'rgba(255,255,255,0.95)');
  playerGlow.addColorStop(1, 'rgba(255,255,255,0)');
  octx.fillStyle = playerGlow;
  octx.beginPath(); octx.arc(px, py, 190, 0, Math.PI * 2); octx.fill();
  for (const s of state.structures) {
    if (s.kind !== 'campfire') continue;
    const sx = s.x - state.camera.x;
    const sy = s.y - state.camera.y;
    const flick = 210 + Math.sin(state.elapsed * 9 + s.x) * 18;
    const glow = octx.createRadialGradient(sx, sy, 16, sx, sy, flick);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    octx.fillStyle = glow;
    octx.beginPath(); octx.arc(sx, sy, flick, 0, Math.PI * 2); octx.fill();
  }
  ctx.drawImage(off, 0, 0);
  // Warm tint inside the firelight.
  for (const s of state.structures) {
    if (s.kind !== 'campfire') continue;
    const sx = s.x - state.camera.x;
    const sy = s.y - state.camera.y;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
    glow.addColorStop(0, `rgba(255,170,60,${0.22 * nightness})`);
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, 150, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawRain(ctx, state) {
  if (!state.raining && state.rainAmount < 0.05) return;
  const drops = state.rainDrops.length ? state.rainDrops : [];
  ctx.save();
  ctx.strokeStyle = `rgba(180,205,235,${0.5 * Math.max(state.rainAmount, 0.2)})`;
  ctx.lineWidth = 1.5;
  for (const d of drops) {
    const y = (d.y + state.elapsed * d.speed) % (state.view.h + 40) - 20;
    ctx.beginPath(); ctx.moveTo(d.x, y); ctx.lineTo(d.x - 4, y + d.len); ctx.stroke();
  }
  ctx.restore();
}

function drawFog(ctx, state) {
  if (state.fogAmount < 0.05) return;
  ctx.save();
  ctx.fillStyle = `rgba(190,200,215,${state.fogAmount * 0.13})`;
  for (let i = 0; i < 5; i += 1) {
    const fx = ((i * 337 + state.elapsed * 12) % (state.view.w + 420)) - 210;
    const fy = (i * 173) % state.view.h;
    ctx.beginPath(); ctx.ellipse(fx, fy, 240, 46, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawThreatIndicators(ctx, state) {
  if (state.wolves.length === 0) return;
  const { view } = state;
  ctx.save();
  for (const wolf of state.wolves) {
    const sx = wolf.x - state.camera.x;
    const sy = wolf.y - state.camera.y;
    if (sx > -20 && sx < view.w + 20 && sy > -20 && sy < view.h + 20) continue;
    const cx = Math.max(28, Math.min(view.w - 28, sx));
    const cy = Math.max(28, Math.min(view.h - 28, sy));
    const ang = Math.atan2(sy - view.h / 2, sx - view.w / 2);
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = '#ff5c5c';
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill();
    ctx.rotate(-ang);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('WOLF', cx, cy + 24);
  }
  ctx.restore();
}
