// updateDayNight: one full Embervale day lasts DAY_LENGTH seconds.
// Dawn to dusk is safe and bright; dusk turns amber; night is dark, foggy,
// and the only time dusk wolves hunt in packs. The caller spawns the pack
// when the returned event says night has just begun.
export const DAY_LENGTH = 100;
export const NIGHT_START = 0.68;
export const DUSK_START = 0.54;

export function daylightLevel(dayFrac) {
  if (dayFrac < DUSK_START) return 1;
  if (dayFrac < NIGHT_START) {
    const t = (dayFrac - DUSK_START) / (NIGHT_START - DUSK_START);
    return 1 - t * 0.55;
  }
  return 0.32;
}

export function isNightTime(dayFrac) {
  return dayFrac >= NIGHT_START;
}

export function isDuskTime(dayFrac) {
  return dayFrac >= DUSK_START && dayFrac < NIGHT_START;
}

export function phaseName(dayFrac) {
  if (dayFrac < 0.12) return 'Dawn';
  if (dayFrac < DUSK_START) return 'Day';
  if (dayFrac < NIGHT_START) return 'Dusk';
  return 'Night';
}

export function safetyAdvice(dayFrac) {
  if (isNightTime(dayFrac)) return 'Get to your fire!';
  if (isDuskTime(dayFrac)) return 'Dusk — wolves soon, finish gathering!';
  return 'Safe to gather';
}

export function clockLabel(dayFrac) {
  // The vale day runs 06:00 to 06:00; the clock is flavour, the light is the truth.
  const minutes = Math.floor(dayFrac * 24 * 60);
  const hh = String(Math.floor((6 * 60 + minutes) / 60) % 24).padStart(2, '0');
  const mm = String((6 * 60 + minutes) % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function updateDayNight(state, dt) {
  const before = state.dayFrac;
  state.dayTime += dt;
  state.dayFrac = (state.dayTime % DAY_LENGTH) / DAY_LENGTH;
  const crossedNight = before < NIGHT_START && state.dayFrac >= NIGHT_START;
  const wrapped = state.dayTime >= DAY_LENGTH;
  if (wrapped) {
    state.dayTime -= DAY_LENGTH;
    state.day += 1;
    state.dayFrac = state.dayTime / DAY_LENGTH;
  }
  // Weather drifts slowly: rain arrives in bands, fog thickens after dark.
  const targetRain = state.raining ? 1 : 0;
  state.rainAmount += (targetRain - state.rainAmount) * Math.min(1, dt * 0.4);
  state.fogAmount += ((isNightTime(state.dayFrac) ? 0.55 : 0.08) - state.fogAmount) * Math.min(1, dt * 0.25);
  return { nightStarted: crossedNight, dawned: wrapped };
}

export function maybeStartRain(state, rng) {
  if (state.raining) {
    if (rng() < 0.002) state.raining = false;
  } else if (rng() < 0.0012) {
    state.raining = true;
    state.rainDrops = makeRainDrops(90);
  }
}

export function makeRainDrops(count) {
  const drops = [];
  for (let i = 0; i < count; i += 1) {
    drops.push({ x: Math.random() * 1280, y: Math.random() * 720, speed: 520 + Math.random() * 260, len: 12 + Math.random() * 10 });
  }
  return drops;
}
