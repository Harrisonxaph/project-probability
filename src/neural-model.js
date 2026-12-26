export const vocabulary = Object.freeze(["scan", "orbit", "wait", "return"]);
export const neuralDefaults = Object.freeze({
  logits: Object.freeze([2, 1, 0, -1]),
  temperature: 1,
  target: 0,
  seed: 42,
  size: 100,
});

function checkScore(score) {
  if (!Number.isFinite(score) || Math.abs(score) > 1000)
    throw new RangeError("Use finite scores from −1,000 to 1,000.");
}

export function sigmoid(score) {
  checkScore(score);
  if (score >= 0) return 1 / (1 + Math.exp(-score));
  const e = Math.exp(score);
  return e / (1 + e);
}

export function softmax(logits, temperature = 1) {
  if (!Array.isArray(logits) || logits.length < 2 || logits.length > 16)
    throw new RangeError("Supply two to sixteen scores.");
  for (const score of logits) checkScore(score);
  if (!Number.isFinite(temperature) || temperature < 0.1 || temperature > 5)
    throw new RangeError("Use a temperature from 0.1 to 5.");
  const scaled = logits.map((score) => score / temperature);
  const max = Math.max(...scaled);
  const shifted = scaled.map((score) => score - max);
  const masses = shifted.map(Math.exp);
  const total = masses.reduce((sum, value) => sum + value, 0);
  return {
    scaled,
    shifted,
    masses,
    total,
    probabilities: masses.map((mass) => mass / total),
  };
}

export function crossEntropy(logits, target, temperature = 1) {
  const { shifted, total } = softmax(logits, temperature);
  if (!Number.isInteger(target) || target < 0 || target >= logits.length)
    throw new RangeError("Choose a valid target token.");
  return Math.log(total) - shifted[target];
}

export function sampleTokens({ logits, temperature, seed, size }) {
  const { probabilities } = softmax(logits, temperature);
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295)
    throw new RangeError("Enter a whole seed from 0 to 4,294,967,295.");
  if (!Number.isInteger(size) || size < 1 || size > 100000)
    throw new RangeError("Enter a whole sample size from 1 to 100,000.");
  let state = seed;
  const cumulative = [];
  let total = 0;
  probabilities.forEach((probability) => {
    total += probability;
    cumulative.push(total);
  });
  const lastPositive = probabilities.findLastIndex((p) => p > 0);
  const counts = Array(probabilities.length).fill(0);
  const sampled = new Uint8Array(size);
  const firstDraws = [];
  for (let i = 0; i < size; i++) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const unit = state / 2 ** 32;
    const index = cumulative.findIndex((upper) => unit < upper);
    const chosen = index < 0 ? lastPositive : index;
    sampled[i] = chosen;
    counts[chosen]++;
    if (i < 10) firstDraws.push(unit);
  }
  return {
    logits,
    temperature,
    seed,
    size,
    probabilities,
    counts,
    sampled,
    firstDraws,
  };
}
