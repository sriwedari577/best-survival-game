// spawnWolfPack / updateWolves: dusk wolves are Embervale's threat.
// They gather at the treeline at dusk, hunt in a loose pack at night, circle
// the campfire's light instead of charging through it, and break off when
// the player lands heavy spear hits. One wolf is a scare; a pack is a siege.
export function packSizeForDay(day) {
  return Math.min(6, 2 + day);
}

export function spawnWolfPack(state, count) {
  const packSize = count || packSizeForDay(state.day);
  for (let i = 0; i < packSize; i += 1) {
    const angle = (i / packSize) * Math.PI * 2 + state.rng() * 0.6;
    const dist = 700 + state.rng() * 260;
    const x = Math.max(50, Math.min(state.world.width - 50, state.player.x + Math.cos(angle) * dist));
    const y = Math.max(50, Math.min(state.world.height - 50, state.player.y + Math.sin(angle) * dist));
    state.wolves.push({
      x, y, hp: 8, maxHp: 8, speed: 118 + state.rng() * 26 + state.day * 4,
      biteCd: 0, attackCd: 0, hurtTimer: 0, howlTimer: 2 + state.rng() * 4,
      circleDir: state.rng() < 0.5 ? 1 : -1, wobble: state.rng() * Math.PI * 2,
      alpha: i === 0,
      // Coat and build vary per wolf so pack members tell apart at a glance:
      // 0 slate grey, 1 dark charcoal, 2 rust-brown; size 0.92–1.10.
      coat: Math.floor(state.rng() * 3),
      bulk: 0.92 + state.rng() * 0.18,
    });
  }
  state.wolvesSpawned += packSize;
  return packSize;
}

export function updateWolves(state, dt, fx, sfx) {
  const player = state.player;
  for (const wolf of state.wolves) {
    wolf.biteCd = Math.max(0, wolf.biteCd - dt);
    wolf.attackCd = Math.max(0, wolf.attackCd - dt);
    wolf.hurtTimer = Math.max(0, wolf.hurtTimer - dt);
    wolf.howlTimer -= dt;
    // A staged screenshot holds its pack still: the composition the maker
    // framed must survive the wait for the frame, exactly like its floaters.
    if (state.stagedShot) { wolf.wobble += dt * 3; continue; }
    if (wolf.howlTimer <= 0) { wolf.howlTimer = 6 + state.rng() * 6; if (state.mode === 'playing') sfx.playHowl(); }
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Campfire light is a ward: wolves circle it rather than run through it.
    let steerX = dx / dist;
    let steerY = dy / dist;
    for (const s of state.structures) {
      if (s.kind !== 'campfire') continue;
      const fdx = wolf.x - s.x;
      const fdy = wolf.y - s.y;
      const fd = Math.hypot(fdx, fdy) || 1;
      if (fd < 190) {
        const push = (190 - fd) / 190;
        steerX += (fdx / fd) * push * 1.6;
        steerY += (fdy / fd) * push * 1.6;
      }
    }
    // Loose pack circling: each wolf keeps a slightly different orbit.
    const orbit = wolf.circleDir * 0.45;
    const ox = -steerY * orbit;
    const oy = steerX * orbit;
    // Pack separation: wolves repel packmates closer than 72px, so the
    // pack rings the player instead of piling into one biting stack.
    let sepX = 0;
    let sepY = 0;
    for (const other of state.wolves) {
      if (other === wolf) continue;
      const sx = wolf.x - other.x;
      const sy = wolf.y - other.y;
      const sd = Math.hypot(sx, sy) || 1;
      if (sd < 72) { const push = (72 - sd) / 72; sepX += (sx / sd) * push; sepY += (sy / sd) * push; }
    }
    const slen = Math.hypot(steerX + ox + sepX, steerY + oy + sepY) || 1;
    const speed = wolf.hurtTimer > 0 ? wolf.speed * 0.35 : wolf.speed;
    wolf.x += ((steerX + ox + sepX) / slen) * speed * dt;
    wolf.y += ((steerY + oy + sepY) / slen) * speed * dt;
    wolf.x = Math.max(30, Math.min(state.world.width - 30, wolf.x));
    wolf.y = Math.max(30, Math.min(state.world.height - 30, wolf.y));
    wolf.facing = Math.atan2(dy, dx);
    // Wolves never stand inside the keeper: hold a 34px ring, so the
    // bite and the spear swing both stay readable.
    if (dist < 34) {
      wolf.x = player.x - (dx / dist) * 34;
      wolf.y = player.y - (dy / dist) * 34;
    }
    wolf.wobble += dt * 3;
    // Bite when close, with a cooldown and a knockback shove on the player.
    if (dist < 46 && wolf.biteCd <= 0 && state.mode === 'playing') {
      wolf.biteCd = 1.1;
      damagePlayer(state, wolf.alpha ? 11 : 8, fx, sfx);
      const push = 26;
      player.x = Math.max(30, Math.min(state.world.width - 30, player.x + (dx / dist) * push));
      player.y = Math.max(30, Math.min(state.world.height - 30, player.y + (dy / dist) * push));
      fx.spawnBurst(state, player.x, player.y - 20, '#e5484d', 10);
    }
  }
  // Daylight scatters survivors: wolves flee the dawn instead of vanishing.
  if (!isNightLike(state)) {
    for (const wolf of state.wolves) {
      const dx = wolf.x - player.x;
      const dy = wolf.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      wolf.x += (dx / d) * 150 * dt;
      wolf.y += (dy / d) * 150 * dt;
    }
    state.wolves = state.wolves.filter((w) => Math.hypot(w.x - player.x, w.y - player.y) < 1100);
  }
  state.wolves = state.wolves.filter((w) => w.hp > 0);
}

function isNightLike(state) {
  return state.dayFrac >= 0.54;
}

export function damagePlayer(state, amount, fx, sfx) {
  if (state.mode !== 'playing' || state.player.invuln > 0) return;
  state.player.hp = Math.max(0, state.player.hp - amount);
  state.player.hurtFlash = 0.45;
  state.player.invuln = 0.55;
  fx.spawnFloater(state, state.player.x, state.player.y - 56, `-${amount} HP`, '#ff6b6b');
  fx.spawnBurst(state, state.player.x, state.player.y - 18, '#e5484d', 10);
  sfx.playHurt();
  if (state.player.hp <= 0) {
    state.mode = 'over';
    sfx.playHowl();
  }
}

export function strikeWolves(state, fx, sfx, aimTolerance) {
  const player = state.player;
  const reach = player.hasSpear ? 96 : 62;
  const damage = player.hasSpear ? 4 : 2;
  // A keyboard swing (E/F) is omnidirectional: the keeper turns to the
  // nearest wolf in reach. A mouse click keeps the narrower aim cone.
  const tolerance = aimTolerance === undefined ? 1.15 : aimTolerance;
  let hitAny = false;
  for (const wolf of state.wolves) {
    const d = Math.hypot(wolf.x - player.x, wolf.y - player.y);
    if (d > reach + 18) continue;
    const ang = Math.atan2(wolf.y - player.y, wolf.x - player.x);
    let diff = Math.abs(ang - player.aimAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > tolerance) continue;
    wolf.hp -= damage;
    wolf.hurtTimer = 0.4;
    wolf.attackCd = 0.5;
    const kb = 34;
    wolf.x += Math.cos(ang) * kb;
    wolf.y += Math.sin(ang) * kb;
    fx.spawnBurst(state, wolf.x, wolf.y - 16, '#c9c2b4', 9);
    fx.spawnFloater(state, wolf.x, wolf.y - 44, `-${damage}`, '#ffd166');
    sfx.playWolfHit();
    hitAny = true;
    if (wolf.hp <= 0) {
      state.kills += 1;
      fx.spawnFloater(state, wolf.x, wolf.y - 60, wolf.alpha ? 'ALPHA DRIVEN OFF!' : 'WOLF DRIVEN OFF!', '#ffd166');
      fx.spawnBurst(state, wolf.x, wolf.y - 10, '#8a8f98', 16);
    }
  }
  return hitAny;
}

export function wolvesAreHunting(state) {
  return state.wolves.length > 0;
}

export function nearestWolfDistance(state) {
  let best = Infinity;
  for (const wolf of state.wolves) best = Math.min(best, Math.hypot(wolf.x - state.player.x, wolf.y - state.player.y));
  return best;
}
