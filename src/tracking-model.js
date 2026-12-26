export const DEFAULT_SEED = 42;
export const clamp = (value, size) => Math.max(0, Math.min(size - 1, value));
export const cell = (x, y, width) => y * width + x;

function axisOutcomes(position, size, centreChance) {
  return [
    [-1, (1 - centreChance) / 2],
    [0, centreChance],
    [1, (1 - centreChance) / 2],
  ].map(([offset, weight]) => [clamp(position + offset, size), weight]);
}

export function likelihood(location, observed, size, accuracy) {
  if (size === 1) return 1;
  return axisOutcomes(location, size, accuracy).reduce(
    (sum, [value, weight]) => sum + (value === observed ? weight : 0),
    0,
  );
}

export function normalize(weights) {
  if (
    !weights.length ||
    !weights.every((value) => Number.isFinite(value) && value >= 0)
  )
    throw new RangeError("Weights must be finite and nonnegative.");
  const mass = weights.reduce((sum, value) => sum + value, 0);
  return mass ? weights.map((value) => value / mass) : null;
}

function generator(seed) {
  let state = seed;
  return {
    next() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2 ** 32;
    },
    state: () => state,
  };
}

function resample(probabilities, count, random, trace) {
  const offset = random.next() / count;
  if (trace) {
    trace.offset = offset;
    trace.draws = [];
  }
  let index = 0,
    cumulative = probabilities[0];
  return Array.from({ length: count }, (_, i) => {
    const threshold = offset + i / count;
    while (index < probabilities.length - 1 && threshold >= cumulative) {
      index++;
      cumulative += probabilities[index];
    }
    if (trace && i < 5) trace.draws.push({ threshold, index });
    return index;
  });
}

function jitter(random) {
  const draw = random.next();
  return draw < 0.25 ? -1 : draw < 0.75 ? 0 : 1;
}

export function startTrack(dimension = 1, count = 64, seed = DEFAULT_SEED) {
  if (
    ![1, 2].includes(dimension) ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 2048 ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff
  )
    throw new RangeError(
      "Use 1–2 dimensions, 1–2,048 particles and a 32-bit seed.",
    );
  const width = 7,
    height = dimension === 1 ? 1 : 5;
  const exact = Array(width * height).fill(0);
  const x = Math.floor(width / 2),
    y = Math.floor(height / 2);
  exact[cell(x, y, width)] = 0.5;
  exact[cell(x - 1, y, width)] = exact[cell(x + 1, y, width)] = 0.25;
  const random = generator(seed);
  const particles = resample(exact, count, random);
  return {
    width,
    height,
    count,
    seed,
    rngState: random.state(),
    exact,
    particles,
    step: 0,
  };
}

export function moveTrack(state, { dx, dy, x, y, accuracy }) {
  const { width, height, count } = state;
  if (
    ![dx, dy].every(
      (value) => Number.isInteger(value) && Math.abs(value) <= 2,
    ) ||
    !Number.isInteger(x) ||
    x < 0 ||
    x >= width ||
    !Number.isInteger(y) ||
    y < 0 ||
    y >= height ||
    !Number.isFinite(accuracy) ||
    accuracy < 0 ||
    accuracy > 1 ||
    (height === 1 && dy !== 0)
  )
    throw new RangeError(
      "Choose valid movement, coordinates and sensor accuracy.",
    );
  const random = generator(state.rngState);
  const prediction = Array(width * height).fill(0);
  state.exact.forEach((mass, i) => {
    const ox = (i % width) + dx,
      oy = Math.floor(i / width) + dy;
    for (const [nx, wx] of axisOutcomes(ox, width, 0.5))
      for (const [ny, wy] of axisOutcomes(oy, height, 0.5))
        prediction[cell(nx, ny, width)] += mass * wx * wy;
  });
  const likelihoods = prediction.map(
    (_, i) =>
      likelihood(i % width, x, width, accuracy) *
      likelihood(Math.floor(i / width), y, height, accuracy),
  );
  const weighted = prediction.map((mass, i) => mass * likelihoods[i]);
  const posterior = normalize(weighted);
  const moved = state.particles.map((i) =>
    cell(
      clamp((i % width) + dx + jitter(random), width),
      height === 1
        ? 0
        : clamp(Math.floor(i / width) + dy + jitter(random), height),
      width,
    ),
  );
  const particleWeights = normalize(moved.map((i) => likelihoods[i]));
  const recovery = !posterior
    ? "impossible reading"
    : !particleWeights
      ? "grid recovery"
      : null;
  const resampling = posterior
    ? { source: particleWeights ? "weighted particles" : "exact grid" }
    : null;
  const particles = !posterior
    ? moved
    : particleWeights
      ? resample(particleWeights, count, random, resampling).map(
          (i) => moved[i],
        )
      : resample(posterior, count, random, resampling);
  if (particleWeights && resampling)
    for (const draw of resampling.draws) draw.index = moved[draw.index];
  const frequencies = Array(width * height).fill(0);
  particles.forEach((i) => {
    frequencies[i]++;
  });
  return {
    next: {
      ...state,
      rngState: random.state(),
      exact: posterior ?? prediction,
      particles,
      step: state.step + 1,
    },
    prediction,
    likelihoods,
    weighted,
    posterior,
    frequencies,
    recovery,
    resampling,
  };
}
