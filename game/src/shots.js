// applyShotStaging: deterministic scenes for the maker's screenshots.
// ?shot=cover|day|night|build&seed=1 puts the same staged vale on screen
// every time, using only the game's own state — no borrowed images.
// Cover shows everything at a glance: keeper, fire, shelter, wolf,
// trees, rocks, berries, full inventory, bars, day counter and dusk light.
import { craftCampfire, craftShelter, craftSpear } from './craft.js';
import { spawnWolfPack } from './creatures.js';
import { spawnFloater } from './render.js';

export function shotNameFromQuery(query) {
  return new URLSearchParams(query).get('shot') || '';
}

export function applyShotStaging(state, query, fx, sfx) {
  const shot = shotNameFromQuery(query);
  if (!shot) return false;
  state.stagedShot = true;
  state.raining = false;
  state.rainAmount = 0;
  const silent = { playChop() {}, playPickup() {}, playEat() {}, playHurt() {}, playWolfHit() {}, playCraft() {}, playHowl() {}, playWin() {}, playRainTick() {}, toggleMute() {}, unlock() {}, playDawnChime() {} };
  const useSfx = silent;
  state.mode = 'playing';
  const p = state.player;
  const c = state.world.centre;
  if (shot === 'cover') {
    state.day = 2;
    state.dayTime = 64;
    state.dayFrac = 0.64;
    state.inv.wood = 11; state.inv.stone = 7; state.inv.berry = 5;
    p.x = c.x; p.y = c.y + 30;
    p.hp = 82; p.hunger = 68; p.stamina = 74;
    p.hasSpear = true;
    state.structures.push({ kind: 'campfire', x: c.x - 92, y: c.y - 34, flame: 0, built: 0 });
    state.structures.push({ kind: 'shelter', x: c.x + 118, y: c.y - 52, flame: 0, built: 0 });
    state.built = 2; state.gathered = 9; state.kills = 2;
    spawnWolfPack(state, 2);
    // Wolves held out at 300px: close enough to threaten, too far to pile onto Wren.
    state.wolves[0].x = c.x + 300; state.wolves[0].y = c.y + 110;
    state.wolves[1].x = c.x - 300; state.wolves[1].y = c.y + 150;
    // Floater high above Wren's name and clear of the campfire label.
    spawnFloater(state, p.x, p.y - 132, '+3 WOOD', '#ffd166');
    // Slate coat for the left wolf: it must read against bush and rock.
    state.wolves[1].coat = 0;
    p.aimAngle = 0.35;
  } else if (shot === 'day') {
    state.day = 1;
    state.dayTime = 18;
    state.dayFrac = 0.18;
    state.inv.wood = 4; state.inv.stone = 2; state.inv.berry = 3;
    // Stand beside the hand-planted berry bush, not on top of it, aiming at it.
    p.x = c.x + 140; p.y = c.y + 190;
    p.hp = 100; p.hunger = 88; p.stamina = 90;
    const bush = state.world.nodes.find((n) => n.kind === 'bush' && Math.hypot(n.x - p.x, n.y - p.y) < 120);
    if (bush) { bush.hp = 1; }
    spawnFloater(state, c.x + 180, c.y + 108, '+2 BERRIES', '#ff7b9c');
    p.aimAngle = -0.53;
  } else if (shot === 'night') {
    state.day = 3;
    state.dayTime = 82;
    state.dayFrac = 0.82;
    state.raining = true;
    state.rainAmount = 0.8;
    state.rainDrops = makeShotRain();
    state.inv.wood = 6; state.inv.stone = 4; state.inv.berry = 2;
    p.x = c.x; p.y = c.y + 20;
    p.hp = 64; p.hunger = 51; p.stamina = 60;
    p.hasSpear = true;
    state.structures.push({ kind: 'campfire', x: c.x - 70, y: c.y - 20, flame: 0, built: 0 });
    state.structures.push({ kind: 'shelter', x: c.x + 130, y: c.y - 40, flame: 0, built: 0 });
    state.built = 2; state.gathered = 14; state.kills = 3;
    spawnWolfPack(state, 4);
    // A wide ring at 300–360px: the pack surrounds the firelight without
    // swarming Wren, and no two wolf labels stack on each other.
    state.wolves[0].x = c.x + 310; state.wolves[0].y = c.y + 60;
    state.wolves[1].x = c.x - 310; state.wolves[1].y = c.y + 130;
    state.wolves[2].x = c.x + 330; state.wolves[2].y = c.y - 190;
    state.wolves[3].x = c.x - 240; state.wolves[3].y = c.y + 260;
    state.fogAmount = 0.5;
    spawnFloater(state, p.x + 74, p.y - 62, '-8 HP', '#ff6b6b');
    p.aimAngle = 0.5;
  } else if (shot === 'build') {
    state.day = 2;
    state.dayTime = 34;
    state.dayFrac = 0.34;
    state.inv.wood = 14; state.inv.stone = 8; state.inv.berry = 4;
    p.x = c.x; p.y = c.y + 40;
    p.hp = 94; p.hunger = 76; p.stamina = 88;
    state.structures.push({ kind: 'campfire', x: c.x - 92, y: c.y - 30, flame: 0, built: 0 });
    // Shelter kept left of the craft panel, so its label stays readable.
    state.structures.push({ kind: 'shelter', x: c.x + 52, y: c.y - 44, flame: 0, built: 0 });
    state.built = 2; state.gathered = 11; state.kills = 1;
    state.craftOpen = true;
    // Floater above the campfire, clear of both structure labels.
    spawnFloater(state, c.x - 92, c.y - 118, 'SHELTER BUILT!', '#a8e063');
    p.aimAngle = -0.4;
  } else {
    return false;
  }
  state.camera.x = p.x - state.view.w / 2;
  state.camera.y = p.y - state.view.h / 2;
  return true;
}

function makeShotRain() {
  const drops = [];
  for (let i = 0; i < 90; i += 1) {
    drops.push({ x: (i * 137) % 1280, y: (i * 89) % 720, speed: 560 + (i % 5) * 50, len: 14 + (i % 4) * 3 });
  }
  return drops;
}

export function stagingHelpersForShots() {
  // Kept so the outline names the staging helpers beside applyShotStaging.
  return { craftCampfire, craftShelter, craftSpear, spawnWolfPack };
}
