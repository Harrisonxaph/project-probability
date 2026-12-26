export const demoValues = [1, 1, 2, 4];

export function parseValues(text) {
  if (!text.trim()) return [];
  const tokens = text.trim().split(/\s*,\s*|\s+/);
  if (tokens.length > 100 || tokens.some((token) => !/^-?\d{1,3}$/.test(token)))
    throw new RangeError(
      "Enter up to 100 whole numbers from −999 to 999, separated by commas or spaces.",
    );
  return tokens.map(Number);
}

export function describe(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const size = sorted.length;
  const counts = new Map();
  for (const value of sorted) counts.set(value, (counts.get(value) ?? 0) + 1);
  const frequencies = [...counts];
  const sum = sorted.reduce((total, value) => total + value, 0);
  const mean = sum / size;
  const middle = Math.floor(size / 2);
  const median =
    size % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  const peak = Math.max(...counts.values());
  const modes = frequencies
    .filter(([, count]) => count === peak)
    .map(([value]) => value);
  const squares = sorted.reduce(
    (total, value) => total + (value - mean) ** 2,
    0,
  );
  return {
    sorted,
    size,
    sum,
    mean,
    median,
    modes,
    peak,
    frequencies,
    squares,
    populationVariance: squares / size,
    sampleVariance: size > 1 ? squares / (size - 1) : null,
  };
}

export function histogram(values, width) {
  if (![1, 2, 5, 10, 25, 50, 100, 250].includes(width))
    throw new RangeError("Choose a bin width from the list.");
  if (!values.length) return [];
  const first = Math.floor(Math.min(...values) / width) * width;
  const last = Math.floor(Math.max(...values) / width) * width;
  const bins = Array.from({ length: (last - first) / width + 1 }, (_, i) => ({
    low: first + i * width,
    high: first + (i + 1) * width,
    count: 0,
  }));
  for (const value of values) bins[Math.floor((value - first) / width)].count++;
  return bins;
}

export function uniform(sides) {
  if (!Number.isInteger(sides) || sides < 2 || sides > 12)
    throw new RangeError("Choose 2 to 12 sides.");
  return Array.from({ length: sides }, (_, i) => ({
    x: i + 1,
    mass: 1 / sides,
  }));
}

export function binomial(trials, chance) {
  if (
    !Number.isInteger(trials) ||
    trials < 1 ||
    trials > 20 ||
    !Number.isFinite(chance) ||
    chance < 0 ||
    chance > 1
  )
    throw new RangeError("Use 1 to 20 trials and a probability from 0 to 1.");
  let combinations = 1;
  const points = [];
  for (let k = 0; k <= trials; k++) {
    points.push({
      x: k,
      mass: combinations * chance ** k * (1 - chance) ** (trials - k),
    });
    combinations *= (trials - k) / (k + 1);
  }
  return points;
}

export function normalDensity(value, mean, deviation) {
  if (![value, mean, deviation].every(Number.isFinite) || deviation <= 0)
    throw new RangeError(
      "Use finite numbers and a positive standard deviation.",
    );
  const z = (value - mean) / deviation;
  return Math.exp(-0.5 * z ** 2) / (deviation * Math.sqrt(2 * Math.PI));
}

export function normalArea(lowZ, highZ) {
  if (!Number.isFinite(lowZ) || !Number.isFinite(highZ) || lowZ > highZ)
    throw new RangeError("Use ordered finite bounds.");
  const left = Math.max(-8, lowZ);
  const right = Math.min(8, highZ);
  if (right <= left) return 0;
  const slices = 512;
  const width = (right - left) / slices;
  let sum = normalDensity(left, 0, 1) + normalDensity(right, 0, 1);
  for (let i = 1; i < slices; i++)
    sum += (i % 2 ? 4 : 2) * normalDensity(left + width * i, 0, 1);
  return Math.min(1, (sum * width) / 3);
}
