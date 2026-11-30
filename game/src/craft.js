// craftCampfire / craftShelter / craftSpear: gathering becomes safety.
// A campfire spends wood and stone to buy light that holds the wolves off.
// A shelter spends wood to buy healing rest. A spear spends wood and stone
// to buy reach and damage. Every craft is a trade, never a free upgrade.
export const CRAFT_RECIPES = [
  { key: '1', id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, blurb: 'Light + wolf ward' },
  { key: '2', id: 'shelter', name: 'Shelter', cost: { wood: 8, stone: 2 }, blurb: 'Rest heals you' },
  { key: '3', id: 'spear', name: 'Spear', cost: { wood: 4, stone: 2 }, blurb: 'Long reach, big hits' },
];

export function canAffordCraft(state, recipe) {
  return state.inv.wood >= recipe.cost.wood && state.inv.stone >= recipe.cost.stone
    && !(recipe.id === 'spear' && state.player.hasSpear);
}

export function payCraftCost(state, recipe) {
  state.inv.wood -= recipe.cost.wood;
  state.inv.stone -= recipe.cost.stone;
}

export function craftCampfire(state, fx, sfx) {
  const recipe = CRAFT_RECIPES[0];
  if (!canAffordCraft(state, recipe)) { fx.spawnFloater(state, state.player.x, state.player.y - 50, 'Need 5 wood + 3 stone', '#ff9d5c'); return false; }
  payCraftCost(state, recipe);
  const spot = campfireSpot(state);
  state.structures.push({ kind: 'campfire', x: spot.x, y: spot.y, flame: 0, built: state.elapsed });
  state.built += 1;
  fx.spawnBurst(state, spot.x, spot.y, '#ffb347', 20);
  fx.spawnFloater(state, spot.x, spot.y - 40, 'CAMPFIRE BUILT!', '#ffb347');
  sfx.playCraft();
  return true;
}

export function craftShelter(state, fx, sfx) {
  const recipe = CRAFT_RECIPES[1];
  if (!canAffordCraft(state, recipe)) { fx.spawnFloater(state, state.player.x, state.player.y - 50, 'Need 8 wood + 2 stone', '#ff9d5c'); return false; }
  payCraftCost(state, recipe);
  const spot = shelterSpot(state);
  state.structures.push({ kind: 'shelter', x: spot.x, y: spot.y, flame: 0, built: state.elapsed });
  state.built += 1;
  fx.spawnBurst(state, spot.x, spot.y, '#a8e063', 20);
  fx.spawnFloater(state, spot.x, spot.y - 40, 'SHELTER BUILT!', '#a8e063');
  sfx.playCraft();
  return true;
}

export function craftSpear(state, fx, sfx) {
  const recipe = CRAFT_RECIPES[2];
  if (!canAffordCraft(state, recipe)) {
    const msg = state.player.hasSpear ? 'Spear already made' : 'Need 4 wood + 2 stone';
    fx.spawnFloater(state, state.player.x, state.player.y - 50, msg, '#ff9d5c');
    return false;
  }
  payCraftCost(state, recipe);
  state.player.hasSpear = true;
  state.built += 1;
  fx.spawnBurst(state, state.player.x, state.player.y - 20, '#e8e0d0', 16);
  fx.spawnFloater(state, state.player.x, state.player.y - 56, 'SPEAR CRAFTED!', '#e8e0d0');
  sfx.playCraft();
  return true;
}

export function craftByKey(state, key, fx, sfx) {
  if (key === '1') return craftCampfire(state, fx, sfx);
  if (key === '2') return craftShelter(state, fx, sfx);
  if (key === '3') return craftSpear(state, fx, sfx);
  return false;
}

export function campfireSpot(state) {
  const a = state.player.aimAngle;
  return {
    x: clampWorldX(state, state.player.x + Math.cos(a) * 72),
    y: clampWorldY(state, state.player.y + Math.sin(a) * 72),
  };
}

export function shelterSpot(state) {
  const a = state.player.aimAngle + Math.PI;
  return {
    x: clampWorldX(state, state.player.x + Math.cos(a) * 96),
    y: clampWorldY(state, state.player.y + Math.sin(a) * 96),
  };
}

function clampWorldX(state, x) { return Math.max(40, Math.min(state.world.width - 40, x)); }
function clampWorldY(state, y) { return Math.max(40, Math.min(state.world.height - 40, y)); }

export function structureCountByKind(state, kind) {
  return state.structures.filter((s) => s.kind === kind).length;
}

export function nearestCampfire(state) {
  let best = null;
  let bestDist = Infinity;
  for (const s of state.structures) {
    if (s.kind !== 'campfire') continue;
    const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
    if (d < bestDist) { best = s; bestDist = d; }
  }
  return best ? { structure: best, dist: bestDist } : null;
}

export function nearestShelter(state) {
  let best = null;
  let bestDist = Infinity;
  for (const s of state.structures) {
    if (s.kind !== 'shelter') continue;
    const d = Math.hypot(s.x - state.player.x, s.y - state.player.y);
    if (d < bestDist) { best = s; bestDist = d; }
  }
  return best ? { structure: best, dist: bestDist } : null;
}
