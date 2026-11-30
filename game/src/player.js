// updatePlayer: movement, sprint trade-off, hunger, rest and the swing.
// Sprinting buys speed with hunger; standing by the shelter buys health
// with time. Eating a berry buys both, one berry at a time.
import { gatherSwing } from './gather.js';
import { strikeWolves } from './creatures.js';
import { inputMoveVector } from './input.js';
import { nearestShelter, nearestCampfire } from './craft.js';

export function makePlayer(spawn) {
  return {
    x: spawn.x, y: spawn.y, hp: 100, maxHp: 100,
    hunger: 100, maxHunger: 100, stamina: 100,
    speed: 205, facing: 0, aimAngle: 0,
    swingTimer: 0, swingKind: 'tree', attackCd: 0,
    hurtFlash: 0, invuln: 0, hasSpear: false, xp: 0, moving: false,
  };
}

export function restingNearShelter(state) {
  const shelter = nearestShelter(state);
  return shelter && shelter.dist < 120 ? shelter : null;
}

export function updatePlayer(state, dt, input, fx, sfx) {
  const player = state.player;
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  player.invuln = Math.max(0, player.invuln - dt);
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.attackCd = Math.max(0, player.attackCd - dt);
  // Aim follows the mouse in world space; the keeper faces the danger.
  // A staged screenshot keeps its framed aim instead of chasing the
  // screenshot cursor at the corner of the screen.
  if (!state.stagedShot) {
    const worldMouse = screenToWorld(state, input.mouseX, input.mouseY);
    player.aimAngle = Math.atan2(worldMouse.y - player.y, worldMouse.x - player.x);
  }
  const move = inputMoveVector(input);
  player.moving = move.x !== 0 || move.y !== 0;
  const wantSprint = input.keys.has('shift') && player.moving && player.stamina > 1;
  const speed = wantSprint ? player.speed * 1.55 : player.speed;
  if (player.moving) {
    player.facing = Math.atan2(move.y, move.x);
    player.x = Math.max(30, Math.min(state.world.width - 30, player.x + move.x * speed * dt));
    player.y = Math.max(30, Math.min(state.world.height - 30, player.y + move.y * speed * dt));
  }
  // Staged screenshots hold their vitals still, like their floaters and
  // daylight: the staged bars must survive the wait for the frame.
  if (!state.stagedShot) {
  // Sprint costs stamina first, then hunger: speed now, food later.
  if (wantSprint) {
    player.stamina = Math.max(0, player.stamina - 26 * dt);
    player.hunger = Math.max(0, player.hunger - 0.9 * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + 20 * dt);
  }
  // Hunger always drains; starving drains health instead.
  const shelter = restingNearShelter(state);
  const resting = Boolean(shelter);
  player.hunger = Math.max(0, player.hunger - (resting ? 0.18 : 0.42) * dt);
  if (player.hunger <= 0) {
    player.hp = Math.max(0, player.hp - 2.2 * dt);
    if (player.hp <= 0 && state.mode === 'playing') state.mode = 'over';
  } else if (resting) {
    player.hp = Math.min(player.maxHp, player.hp + 3.5 * dt);
  }
  const fire = nearestCampfire(state);
  if (fire && fire.dist < 170) {
    player.hp = Math.min(player.maxHp, player.hp + 0.6 * dt);
  }
  } // end staged-vitals freeze
  // Attack / gather on click or E/F, throttled so one press is one swing.
  // A keyboard swing turns to the nearest wolf in reach; a click aims.
  const keySwing = input.justPressedKeys.has('e') || input.justPressedKeys.has('f');
  const wantSwing = input.clicked || keySwing;
  if (wantSwing && player.attackCd <= 0) {
    player.attackCd = 0.34;
    const hitWolf = strikeWolves(state, fx, sfx, keySwing && !input.clicked ? Math.PI : undefined);
    if (!hitWolf) gatherSwing(state, fx, sfx);
    player.swingTimer = 0.28;
  }
  state.elapsed += dt;
}

export function eatBerry(state, fx, sfx) {
  const player = state.player;
  if (state.inv.berry <= 0) {
    fx.spawnFloater(state, player.x, player.y - 52, 'No berries — pick a bush', '#ff9d5c');
    return false;
  }
  if (player.hunger >= player.maxHunger && player.hp >= player.maxHp) {
    fx.spawnFloater(state, player.x, player.y - 52, 'Already full', '#ffffff');
    return false;
  }
  state.inv.berry -= 1;
  player.hunger = Math.min(player.maxHunger, player.hunger + 30);
  player.hp = Math.min(player.maxHp, player.hp + 6);
  fx.spawnFloater(state, player.x, player.y - 56, '+30 FOOD  +6 HP', '#ff7b9c');
  fx.spawnBurst(state, player.x, player.y - 20, '#ff7b9c', 8);
  sfx.playEat();
  return true;
}

export function screenToWorld(state, sx, sy) {
  return { x: state.camera.x + sx, y: state.camera.y + sy };
}

export function updateCamera(state, input, dt) {
  // A staged screenshot keeps the camera its maker framed: no drift
  // toward the screenshot cursor at the corner of the screen.
  if (state.stagedShot) return;
  const player = state.player;
  const lookX = (input.mouseX - state.view.w / 2) * 0.14;
  const lookY = (input.mouseY - state.view.h / 2) * 0.14;
  const targetX = player.x - state.view.w / 2 + lookX;
  const targetY = player.y - state.view.h / 2 + lookY;
  const k = Math.min(1, dt * 6);
  state.camera.x += (targetX - state.camera.x) * k;
  state.camera.y += (targetY - state.camera.y) * k;
  state.camera.x = Math.max(-60, Math.min(state.world.width - state.view.w + 60, state.camera.x));
  state.camera.y = Math.max(-60, Math.min(state.world.height - state.view.h + 60, state.camera.y));
}
