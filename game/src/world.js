// generateWorld: builds Embervale, a seeded island vale, from one seed number.
// The same seed always grows the same trees, rocks, berry bushes and pond,
// so a staged screenshot and a fresh playthrough agree on the world.
export function createSeededRng(seed) {
  let a = (seed >>> 0) || 1;
  return function nextSeededRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function parseSeedFromQuery(query) {
  const value = new URLSearchParams(query).get('seed');
  const parsed = Number.parseInt(value || '', 10);
  return Number.isFinite(parsed) ? parsed : 1;
}

export function isInPond(pond, x, y, margin) {
  return ((x - pond.x) / (pond.rx + margin)) ** 2 + ((y - pond.y) / (pond.ry + margin)) ** 2 < 1;
}

export function generateWorld(seed) {
  const rng = createSeededRng(seed);
  const width = 3200;
  const height = 2400;
  const centre = { x: width / 2, y: height / 2 };
  const pond = { x: width * 0.28, y: height * 0.30, rx: 210, ry: 130 };
  const nodes = [];
  const decor = [];
  const scatter = (count, minEdge, pick) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard += 1;
      const x = minEdge + rng() * (width - minEdge * 2);
      const y = minEdge + rng() * (height - minEdge * 2);
      const inPond = isInPond(pond, x, y, 30);
      const nearSpawn = Math.hypot(x - centre.x, y - centre.y) < 150;
      if (inPond || nearSpawn) continue;
      if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 74)) continue;
      nodes.push(pick(x, y, rng));
      placed += 1;
    }
  };
  scatter(96, 60, (x, y) => makeTreeNode(x, y, rng));
  scatter(52, 60, (x, y) => makeRockNode(x, y, rng));
  scatter(38, 60, (x, y) => makeBerryNode(x, y, rng));
  // Hand-placed starter grove around the clearing so day one always teaches gathering.
  nodes.push(makeTreeNode(centre.x - 190, centre.y - 130, rng));
  nodes.push(makeTreeNode(centre.x + 210, centre.y - 90, rng));
  nodes.push(makeRockNode(centre.x - 240, centre.y + 150, rng));
  nodes.push(makeBerryNode(centre.x + 180, centre.y + 170, rng));
  nodes.push(makeBerryNode(centre.x - 150, centre.y + 230, rng));
  for (let i = 0; i < 320; i += 1) {
    const x = rng() * width;
    const y = rng() * height;
    const inPond = isInPond(pond, x, y, 8);
    if (inPond) continue;
    decor.push({ kind: rng() < 0.55 ? 'tuft' : 'bloom', x, y, sway: rng() * Math.PI * 2, size: 5 + rng() * 7 });
  }
  for (let i = 0; i < 26; i += 1) {
    decor.push({ kind: 'mushroom', x: 80 + rng() * (width - 160), y: 80 + rng() * (height - 160), sway: rng() * 6, size: 6 + rng() * 4 });
  }
  return { width, height, centre, pond, nodes, decor, seed };
}

export function makeTreeNode(x, y, rng) {
  const roll = rng ? rng() : 0.5;
  return { kind: 'tree', x, y, hp: 3, maxHp: 3, yield: 3, radius: 26, tall: roll < 0.5, regrow: 0, sway: roll * 6 };
}

export function makeRockNode(x, y, rng) {
  const roll = rng ? rng() : 0.5;
  return { kind: 'rock', x, y, hp: 3, maxHp: 3, yield: 3, radius: 24, tall: roll < 0.5, regrow: 0, sway: roll * 6 };
}

export function makeBerryNode(x, y, rng) {
  const roll = rng ? rng() : 0.5;
  return { kind: 'bush', x, y, hp: 2, maxHp: 2, yield: 2, radius: 22, tall: roll < 0.5, regrow: 0, sway: roll * 6, berries: 3 };
}

export function regrowDepletedNodes(world, dt) {
  for (const node of world.nodes) {
    if (node.hp > 0) continue;
    node.regrow += dt;
    if (node.regrow > 45) {
      node.hp = node.maxHp;
      node.regrow = 0;
      if (node.kind === 'bush') node.berries = 3;
    }
  }
}

export function nodeDisplayName(node) {
  if (node.kind === 'tree') return 'Pine';
  if (node.kind === 'rock') return 'Stone';
  return 'Berry bush';
}
