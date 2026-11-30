// drawHud: health, hunger and stamina bars, the four-slot inventory,
// the day clock, the craft panel and the title / pause / end screens —
// all in the same warm wood-and-parchment style as the vale itself.
import { daylightLevel, phaseName, clockLabel, safetyAdvice } from './daynight.js';
import { CRAFT_RECIPES, canAffordCraft } from './craft.js';
import { gatherHintFor } from './gather.js';

export function drawHud(ctx, state) {
  const { view } = state;
  drawTopBar(ctx, state);
  drawInventoryBar(ctx, state);
  drawContextHints(ctx, state);
  if (state.craftOpen) drawCraftPanel(ctx, state);
  if (state.mode === 'title') drawTitleScreen(ctx, state);
  else if (state.mode === 'paused') drawPauseScreen(ctx, state);
  else if (state.mode === 'over') drawEndScreen(ctx, state, false);
  else if (state.mode === 'won') drawEndScreen(ctx, state, true);
}

function panel(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.fillStyle = fill || 'rgba(24,20,14,0.82)';
  ctx.strokeStyle = '#d98e2b';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 0) { roundRect(ctx, x + 2, y + 2, inner, h - 4, 4); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 6); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h / 2 + 5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 5);
  ctx.restore();
}

function drawTopBar(ctx, state) {
  const p = state.player;
  panel(ctx, 12, 12, 330, 118, 'rgba(24,20,14,0.78)');
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERVALE', 26, 36);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`DAY ${state.day} / 5  •  ${phaseName(state.dayFrac)}  ${clockLabel(state.dayFrac)}`, 132, 36);
  ctx.restore();
  drawBar(ctx, 26, 46, 302, 22, p.hp / p.maxHp, '#e5484d', 'HEALTH', `${Math.ceil(p.hp)}`);
  drawBar(ctx, 26, 74, 302, 22, p.hunger / p.maxHunger, '#f2a541', 'HUNGER', `${Math.ceil(p.hunger)}`);
  drawBar(ctx, 26, 102, 302, 16, p.stamina / 100, '#7ec850', 'STAMINA', 'Shift = sprint');
  // Day/night strip: sun, dusk, moon — the rhythm at a glance.
  const stripX = 356;
  const stripW = 210;
  ctx.save();
  const grad = ctx.createLinearGradient(stripX, 0, stripX + stripW, 0);
  grad.addColorStop(0, '#ffd166'); grad.addColorStop(0.54, '#ff9d5c'); grad.addColorStop(0.68, '#2c3a5e'); grad.addColorStop(1, '#101a33');
  ctx.fillStyle = grad;
  roundRect(ctx, stripX, 16, stripW, 20, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.stroke();
  const markerX = stripX + state.dayFrac * stripW;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(markerX, 14); ctx.lineTo(markerX - 9, 2); ctx.lineTo(markerX + 9, 2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(markerX, 28, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('DAY', stripX, 52);
  ctx.textAlign = 'right';
  ctx.fillText('NIGHT — WOLVES', stripX + stripW, 52);
  ctx.textAlign = 'left';
  ctx.fillText(safetyAdvice(state.dayFrac), stripX, 70);
  ctx.restore();
  // Score chips on the right.
  const rightX = state.view.w - 258;
  panel(ctx, rightX, 12, 246, 52, 'rgba(24,20,14,0.78)');
  ctx.save();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`Wolves driven off: ${state.kills}`, rightX + 14, 34);
  ctx.fillText(`Gathered: ${state.gathered}   Built: ${state.built}`, rightX + 14, 54);
  ctx.restore();
}

function drawInventoryBar(ctx, state) {
  const slots = [
    { icon: '🪵', label: 'WOOD', count: state.inv.wood, colour: '#a9713f' },
    { icon: '🪨', label: 'STONE', count: state.inv.stone, colour: '#9a948a' },
    { icon: '🫐', label: 'BERRY', count: state.inv.berry, colour: '#e85d75' },
    { icon: '🔱', label: 'SPEAR', count: state.player.hasSpear ? 1 : 0, colour: '#d8d2c4' },
  ];
  const barW = 348;
  const x0 = (state.view.w - barW) / 2;
  const y0 = state.view.h - 66;
  panel(ctx, x0, y0, barW, 54, 'rgba(24,20,14,0.82)');
  ctx.save();
  ctx.textAlign = 'center';
  slots.forEach((slot, i) => {
    const x = x0 + 14 + i * 84;
    ctx.fillStyle = slot.colour;
    roundRect(ctx, x, y0 + 8, 72, 38, 7); ctx.fill();
    ctx.fillStyle = '#1c1710';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${slot.icon} ${slot.count}`, x + 36, y0 + 25);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText(slot.label, x + 36, y0 + 41);
  });
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('INVENTORY  •  Q: eat berry  •  B: craft', state.view.w / 2, y0 - 8);
  ctx.restore();
}

function drawContextHints(ctx, state) {
  if (state.mode !== 'playing') return;
  const hints = [];
  // Danger first: the wolf warning must never be pushed off the pile
  // by a gather hint, then food, then the gather hint, then controls.
  if (state.wolves.length > 0) hints.push(`⚠ ${state.wolves.length} DUSK ${state.wolves.length > 1 ? 'WOLVES' : 'WOLF'} NEAR — fire wards them off`);
  if (state.inv.berry > 0 && state.player.hunger < 55) hints.push('Q — EAT A BERRY (hunger low!)');
  const gatherHint = gatherHintFor(state);
  if (gatherHint) hints.push(gatherHint);
  hints.push('WASD move • Mouse aim • Click/E gather & fight');
  if (state.craftOpen) hints.push('Craft: click a recipe or press 1 / 2 / 3');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px system-ui, sans-serif';
  hints.slice(0, 4).forEach((hint, i) => {
    const y = state.view.h - 102 - i * 24;
    const w = ctx.measureText(hint).width + 24;
    panel(ctx, state.view.w / 2 - w / 2, y - 17, w, 22, 'rgba(24,20,14,0.72)');
    ctx.fillStyle = i === 0 && hint.startsWith('Q') ? '#ffd166' : '#fff3d6';
    ctx.fillText(hint, state.view.w / 2, y);
  });
  ctx.restore();
}

function drawCraftPanel(ctx, state) {
  const w = 400;
  const h = 196;
  const x = state.view.w - w - 14;
  const y = 78;
  panel(ctx, x, y, w, h, 'rgba(24,20,14,0.92)');
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('CRAFT  (B to close)', x + 16, y + 28);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('Gathering → crafting → safety. Choose a trade:', x + 16, y + 50);
  CRAFT_RECIPES.forEach((recipe, i) => {
    const ry = y + 62 + i * 42;
    const ok = canAffordCraft(state, recipe);
    ctx.fillStyle = ok ? 'rgba(126,200,80,0.22)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x + 12, ry, w - 24, 34, 7); ctx.fill();
    ctx.strokeStyle = ok ? '#7ec850' : 'rgba(255,255,255,0.25)';
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`[${recipe.key}] ${recipe.name}`, x + 22, ry + 22);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(recipe.blurb, x + 150, ry + 22);
    ctx.textAlign = 'right';
    ctx.fillText(`${recipe.cost.wood}🪵 ${recipe.cost.stone}🪨`, x + w - 22, ry + 22);
  });
  ctx.restore();
}

function drawTitleScreen(ctx, state) {
  dimScreen(ctx, state, 0.55);
  const cx = state.view.w / 2;
  const cy = state.view.h / 2;
  panel(ctx, cx - 330, cy - 190, 660, 380, 'rgba(24,20,14,0.92)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText('EMBERVALE', cx, cy - 132);
  ctx.fillStyle = '#ff9d5c';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('SURVIVE 5 DAYS IN THE VALE', cx, cy - 100);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '16px system-ui, sans-serif';
  const lines = [
    'You are Wren, keeper of the last ember, stranded in a wild vale.',
    'Gather wood, stone and berries by day. Build a campfire and a shelter.',
    'At night the dusk wolves hunt — firelight holds them off, a spear drives them off.',
    'Eat berries, rest by your shelter, and see dawn on Day 6.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, cy - 62 + i * 26));
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('WASD move  •  Mouse aim  •  Click / E gather & fight  •  Q eat berry', cx, cy + 58);
  ctx.fillText('1 Campfire   2 Shelter   3 Spear   •   B craft panel   •   Shift sprint (costs hunger)', cx, cy + 84);
  ctx.fillStyle = '#7ec850';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('▶  Press ENTER or CLICK to begin', cx, cy + 130);
  ctx.fillStyle = '#c9c2b4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Seeded world — same seed, same vale.  ?seed= changes it.', cx, cy + 160);
  ctx.restore();
}

function drawPauseScreen(ctx, state) {
  dimScreen(ctx, state, 0.6);
  const cx = state.view.w / 2;
  const cy = state.view.h / 2;
  panel(ctx, cx - 230, cy - 100, 460, 200, 'rgba(24,20,14,0.94)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('PAUSED', cx, cy - 44);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day} — ${phaseName(state.dayFrac)}. The vale waits.`, cx, cy - 8);
  ctx.fillText('P / Esc resume  •  R restart  •  M mute', cx, cy + 26);
  ctx.restore();
}

function drawEndScreen(ctx, state, won) {
  dimScreen(ctx, state, 0.62);
  const cx = state.view.w / 2;
  const cy = state.view.h / 2;
  panel(ctx, cx - 300, cy - 150, 600, 300, 'rgba(24,20,14,0.94)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7ec850' : '#ff6b6b';
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.fillText(won ? 'YOU SURVIVED!' : 'THE VALE CLAIMS YOU', cx, cy - 96);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(won
    ? 'Five nights of wolves, and dawn on Day 6 is yours. The ember lives.'
    : 'Wren falls as the wolves close in. The ember gutters — try again.', cx, cy - 58);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`Days survived: ${won ? 5 : state.day - 1}   •   Wolves driven off: ${state.kills}   •   Gathered: ${state.gathered}   •   Built: ${state.built}`, cx, cy - 16);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R or CLICK to play again', cx, cy + 34);
  ctx.fillText('Press ENTER for a fresh seeded vale', cx, cy + 66);
  ctx.restore();
}

function dimScreen(ctx, state, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(8,10,16,${alpha})`;
  ctx.fillRect(0, 0, state.view.w, state.view.h);
  ctx.restore();
}
