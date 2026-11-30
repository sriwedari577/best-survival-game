// gatherWood / gatherStone / pickBerries: the player works the nearest
// living node in reach. Each swing chips the node, throws leaf/stone
// particles and a floating label; the final swing banks the yield.
import { nodeDisplayName } from './world.js';

export const GATHER_REACH = 86;

export function nearestGatherableNode(state) {
  let best = null;
  let bestDist = GATHER_REACH;
  for (const node of state.world.nodes) {
    if (node.hp <= 0) continue;
    const d = Math.hypot(node.x - state.player.x, node.y - state.player.y);
    if (d < bestDist) { best = node; bestDist = d; }
  }
  return best;
}

export function gatherYieldFor(node) {
  if (node.kind === 'bush') return node.berries || node.yield;
  return node.yield;
}

export function gatherSwing(state, fx, sfx) {
  const node = nearestGatherableNode(state);
  if (!node) return false;
  state.player.swingTimer = 0.28;
  state.player.swingKind = node.kind;
  node.hp -= 1;
  sfx.playChop();
  const colour = node.kind === 'tree' ? '#7ec850' : node.kind === 'rock' ? '#b8b0a4' : '#e85d75';
  fx.spawnBurst(state, node.x, node.y - 18, colour, 8);
  fx.spawnFloater(state, node.x, node.y - 58, node.hp > 0 ? 'Chip!' : 'Gathered!', '#ffffff');
  if (node.hp <= 0) {
    if (node.kind === 'tree') gatherWood(state, node, fx, sfx);
    else if (node.kind === 'rock') gatherStone(state, node, fx, sfx);
    else pickBerries(state, node, fx, sfx);
    state.gathered += 1;
  }
  return true;
}

export function gatherWood(state, node, fx, sfx) {
  state.inv.wood += node.yield;
  state.player.xp += 1;
  fx.spawnFloater(state, node.x, node.y - 62, `+${node.yield} WOOD`, '#ffd166');
  fx.spawnBurst(state, node.x, node.y - 10, '#a9713f', 12);
  sfx.playPickup();
}

export function gatherStone(state, node, fx, sfx) {
  state.inv.stone += node.yield;
  state.player.xp += 1;
  fx.spawnFloater(state, node.x, node.y - 62, `+${node.yield} STONE`, '#d8d2c4');
  fx.spawnBurst(state, node.x, node.y - 10, '#9a948a', 12);
  sfx.playPickup();
}

export function pickBerries(state, node, fx, sfx) {
  const count = node.berries || node.yield;
  state.inv.berry += count;
  state.player.xp += 1;
  fx.spawnFloater(state, node.x, node.y - 62, `+${count} BERRIES`, '#ff7b9c');
  fx.spawnBurst(state, node.x, node.y - 10, '#e85d75', 12);
  sfx.playPickup();
  node.berries = 0;
}

export function gatherHintFor(state) {
  const node = nearestGatherableNode(state);
  if (!node) return '';
  return `E / Click — work the ${nodeDisplayName(node)}`;
}
