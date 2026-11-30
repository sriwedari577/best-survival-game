// main.js: boot, state and the frame loop for Embervale.
// One state object is shared by every system; each frame updates the
// player, the wolves, the day/night cycle and the effects, then draws
// the world and the HUD. Title, pause, win and game-over are modes.
import { generateWorld, parseSeedFromQuery, regrowDepletedNodes } from './world.js';
import { updateDayNight, maybeStartRain, isNightTime } from './daynight.js';
import { createInput, endFrameInput, consumeJustPressed } from './input.js';
import { createAudio } from './audio.js';
import { makePlayer, updatePlayer, updateCamera, eatBerry } from './player.js';
import { updateWolves, spawnWolfPack } from './creatures.js';
import { craftByKey } from './craft.js';
import { drawGame, updateFx, spawnBurst, spawnFloater } from './render.js';
import { drawHud } from './hud.js';
import { applyShotStaging } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export function createGameState(seed) {
  const world = generateWorld(seed);
  const state = {
    seed,
    rng: mulberryFromSeed(seed + 77),
    world,
    mode: 'title',
    day: 1,
    dayTime: 8,
    dayFrac: 0.08,
    elapsed: 0,
    player: makePlayer(world.centre),
    inv: { wood: 0, stone: 0, berry: 1 },
    structures: [],
    wolves: [],
    particles: [],
    floaters: [],
    camera: { x: world.centre.x - 640, y: world.centre.y - 360 },
    view: { w: 1280, h: 720 },
    raining: false,
    rainAmount: 0,
    rainDrops: [],
    fogAmount: 0.08,
    craftOpen: false,
    stagedShot: false,
    kills: 0,
    gathered: 0,
    built: 0,
    wolvesSpawned: 0,
    nightAnnounced: false,
    message: '',
  };
  return state;
}

function mulberryFromSeed(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function resetGameState(state, seed) {
  const fresh = createGameState(seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

function resizeCanvas() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  return { w, h, dpr };
}

const seed = parseSeedFromQuery(window.location.search);
const state = createGameState(seed);
const input = createInput(canvas);
const sfx = createAudio();
const fx = { spawnBurst: (s, x, y, c, n) => spawnBurst(s, x, y, c, n), spawnFloater: (s, x, y, t, c) => spawnFloater(s, x, y, t, c) };

let viewSize = resizeCanvas();
state.view.w = viewSize.w;
state.view.h = viewSize.h;
window.addEventListener('resize', () => {
  viewSize = resizeCanvas();
  state.view.w = viewSize.w;
  state.view.h = viewSize.h;
});

// Staged screenshots bypass the title screen; real players start there.
const staged = applyShotStaging(state, window.location.search, fx, sfx);
if (staged) state.mode = 'playing';

function startPlaying() {
  if (state.mode === 'title' || state.mode === 'over' || state.mode === 'won') {
    if (state.mode === 'over' || state.mode === 'won') resetGameState(state, seed);
    state.mode = 'playing';
    sfx.unlock();
    if (statusEl) statusEl.textContent = 'Embervale: survive five days. Gather by day, build, and hold off the wolves at night.';
  }
}

canvas.addEventListener('mousedown', () => {
  sfx.unlock();
  if (state.mode === 'title' || state.mode === 'over' || state.mode === 'won') startPlaying();
});
window.addEventListener('keydown', (event) => {
  sfx.unlock();
  if (event.key === 'Enter' && (state.mode === 'title' || state.mode === 'over' || state.mode === 'won')) startPlaying();
});

let lastTime = performance.now();

export function stepGame(state, dt, input, fx, sfx) {
  if (state.mode === 'playing') {
    // A staged screenshot holds its light and weather still; live play
    // advances the day, the rain and the wolf packs.
    const events = state.stagedShot
      ? { nightStarted: false, dawned: false }
      : updateDayNight(state, dt);
    if (!state.stagedShot) maybeStartRain(state, state.rng);
    if (events.nightStarted) {
      const pack = spawnWolfPack(state, 0);
      spawnFloater(state, state.player.x, state.player.y - 70, `NIGHT ${state.day} — ${pack} WOLVES HUNT!`, '#ff5c5c');
      sfx.playHowl();
      state.nightAnnounced = true;
    }
    if (events.dawned) {
      if (state.day >= 6) {
        state.mode = 'won';
        sfx.playWin();
      } else {
        spawnFloater(state, state.player.x, state.player.y - 70, `DAWN — DAY ${state.day}`, '#ffd166');
        sfx.playDawnChime();
        state.wolves = [];
      }
    }
    updatePlayer(state, dt, input, fx, sfx);
    updateWolves(state, dt, fx, sfx);
    regrowDepletedNodes(state.world, dt);
    updateCamera(state, input, dt);
  } else {
    // Idle drift behind the title screen keeps the vale alive.
    state.elapsed += dt;
    updateCamera(state, input, dt);
  }
  updateFx(state, dt);
  handleMenuKeys(state, input, fx, sfx);
}

function handleMenuKeys(state, input, fx, sfx) {
  if (consumeJustPressed(input, 'p') || consumeJustPressed(input, 'Escape')) {
    if (state.mode === 'playing') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'playing';
  }
  if (consumeJustPressed(input, 'm')) {
    const muted = sfx.toggleMute();
    spawnFloater(state, state.player.x, state.player.y - 56, muted ? 'Sound off' : 'Sound on', '#ffffff');
  }
  if (consumeJustPressed(input, 'r') && state.mode !== 'title') {
    resetGameState(state, seed);
    state.mode = 'playing';
  }
  if (state.mode === 'playing') {
    if (consumeJustPressed(input, 'b')) state.craftOpen = !state.craftOpen;
    if (consumeJustPressed(input, 'q')) eatBerry(state, fx, sfx);
    for (const key of ['1', '2', '3']) {
      if (consumeJustPressed(input, key)) craftByKey(state, key, fx, sfx);
    }
  }
  if (state.mode === 'title' || state.mode === 'over' || state.mode === 'won') {
    if (consumeJustPressed(input, 'Enter')) startPlaying();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  ctx.setTransform(viewSize.dpr, 0, 0, viewSize.dpr, 0, 0);
  stepGame(state, dt, input, fx, sfx);
  drawGame(ctx, state);
  drawHud(ctx, state);
  endFrameInput(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Exposed for headless play-testing: drive the game without a real browser UI.
window.__embervale = { state, input, sfx, startPlaying, stepGame };
