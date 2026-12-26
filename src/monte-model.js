export const journeyDefaults = Object.freeze({
  legs: 3,
  base: 2,
  extra: 3,
  chance: 25,
  budget: 9,
  size: 1000,
  seed: 42,
});

export function validateJourney(settings) {
  const ranges = {
    legs: [1, 12],
    base: [0, 30],
    extra: [0, 30],
    chance: [0, 100],
    budget: [0, 720],
    size: [1, 100000],
    seed: [0, 4294967295],
  };
  for (const [name, [low, high]] of Object.entries(ranges)) {
    if (
      !Number.isInteger(settings[name]) ||
      settings[name] < low ||
      settings[name] > high
    )
      throw new RangeError(
        `Use a whole number from ${low} to ${high} for ${name}.`,
      );
  }
}

export function exactOverBudget(settings) {
  validateJourney(settings);
  const { legs, base, extra, chance, budget } = settings;
  const p = chance / 100;
  let ways = 1;
  let total = 0;
  for (let k = 0; k <= legs; k++) {
    if (legs * base + k * extra > budget)
      total += ways * p ** k * (1 - p) ** (legs - k);
    ways = (ways * (legs - k)) / (k + 1);
  }
  return Math.min(1, total);
}

export function wilsonInterval(hits, size) {
  if (
    !Number.isInteger(hits) ||
    !Number.isInteger(size) ||
    size < 1 ||
    hits < 0 ||
    hits > size
  )
    throw new RangeError(
      "A valid sample needs at least one trial and a count within it.",
    );
  const p = hits / size;
  const z = 1.959963984540054;
  const scale = 1 + (z * z) / size;
  const centre = (p + (z * z) / (2 * size)) / scale;
  const radius =
    (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * size)) / size)) / scale;
  return [
    hits ? Math.max(0, centre - radius) : 0,
    hits === size ? 1 : Math.min(1, centre + radius),
  ];
}

export function simulateJourneys(settings) {
  validateJourney(settings);
  const { legs, base, extra, chance, budget, size, seed } = settings;
  let state = seed;
  let over = 0;
  const detours = new Uint8Array(size);
  const counts = Array(legs + 1).fill(0);
  for (let trial = 0; trial < size; trial++) {
    let count = 0;
    for (let leg = 0; leg < legs; leg++) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      count += Number(state / 2 ** 32 < chance / 100);
    }
    detours[trial] = count;
    counts[count]++;
    if (legs * base + count * extra > budget) over++;
  }
  return {
    settings,
    detours,
    counts,
    over,
    interval: wilsonInterval(over, size),
    exact: exactOverBudget(settings),
  };
}
