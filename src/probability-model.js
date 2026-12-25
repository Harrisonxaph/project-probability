import { coinBatch } from "./repetition-model.js";

export const maxSlots = 10 ** 10;

export function fraction(matches, total) {
  if (!/^\d{1,11}$/.test(matches) || !/^\d{1,11}$/.test(total))
    throw new RangeError("Enter whole counts as digits.");
  const numerator = Number(matches);
  const denominator = Number(total);
  if (denominator < 1 || denominator > maxSlots || numerator > denominator)
    throw new RangeError(
      "Total must be 1 to 10 billion, and matches must be between zero and total.",
    );
  return { numerator, denominator };
}

export function fromShare(text, percent = false) {
  if (!/^(?:\d{1,3}(?:\.\d{0,8})?|\.\d{1,8})$/.test(text))
    throw new RangeError("Enter a number with up to eight decimal places.");
  const [whole, decimals = ""] = text.split(".");
  let numerator = Number(whole + decimals);
  let denominator = 10 ** decimals.length * (percent ? 100 : 1);
  if (numerator > denominator)
    throw new RangeError(
      percent
        ? "Use a percentage from 0 to 100."
        : "Use a decimal from 0 to 1.",
    );
  let a = denominator;
  let b = numerator;
  while (b) [a, b] = [b, a % b];
  return { numerator: numerator / a, denominator: denominator / a };
}

export function displayShare({ numerator, denominator }, percent = false) {
  const scale = 100000000n;
  const scaled = BigInt(numerator) * scale * (percent ? 100n : 1n);
  const total = BigInt(denominator);
  const rounded = (scaled + total / 2n) / total;
  const decimals = String(rounded % scale)
    .padStart(8, "0")
    .replace(/0+$/, "");
  return {
    text: String(rounded / scale) + (decimals ? "." + decimals : ""),
    approximate: scaled % total !== 0n,
  };
}

export const checkpoints = [1, 10, 100, 1000, 10000, 100000];

export function compareCoin(seed, last) {
  const end = checkpoints.indexOf(last);
  if (end === -1) throw new RangeError("Choose a sample size from the list.");
  const { outcomes } = coinBatch(last, seed);
  let heads = 0;
  let checkpoint = 0;
  const samples = [];
  for (let i = 0; i < last; i++) {
    heads += outcomes[i];
    if (i + 1 === checkpoints[checkpoint]) {
      const total = i + 1;
      const error = Math.abs(2 * heads - total);
      const previous = samples.at(-1);
      samples.push({
        heads,
        total,
        error,
        worse: !!previous && error * previous.total > previous.error * total,
      });
      checkpoint++;
    }
  }
  return samples;
}
