export const paths = [
  { first: "Red", second: "Red", index: 0 },
  { first: "Red", second: "Blue", index: 1 },
  { first: "Blue", second: "Red", index: 2 },
  { first: "Blue", second: "Blue", index: 3 },
];

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 100000;
}

export function drawTree(red, blue, replace) {
  if (!count(red) || !count(blue) || typeof replace !== "boolean")
    throw new RangeError("Use whole, nonnegative ball counts.");
  const total = red + blue;
  if (total < (replace ? 1 : 2))
    throw new RangeError(
      replace
        ? "Put at least one ball in the bag."
        : "Put at least two balls in the bag.",
    );
  const afterTotal = total - Number(!replace);
  const leaves = paths.map(({ first, second, index }) => {
    const firstCount = first === "Red" ? red : blue;
    const secondCount =
      (second === "Red" ? red : blue) - Number(!replace && first === second);
    return {
      first,
      second,
      index,
      firstCount,
      total,
      afterTotal,
      secondCount: firstCount === 0 ? null : secondCount,
      joint: firstCount === 0 ? 0 : firstCount * secondCount,
    };
  });
  return { leaves, table: contingency(leaves.map((leaf) => leaf.joint)) };
}

export function contingency(cells) {
  if (
    cells.length !== 4 ||
    !cells.every((n) => Number.isSafeInteger(n) && n >= 0) ||
    !Number.isSafeInteger(cells.reduce((sum, n) => sum + n, 0))
  )
    throw new RangeError("Enter four nonnegative whole counts.");
  const [both, onlyA, onlyB, neither] = cells;
  const a = both + onlyA;
  const b = both + onlyB;
  const total = a + onlyB + neither;
  return {
    a,
    b,
    both,
    total,
    aGivenB: b ? both / b : null,
    bGivenA: a ? both / a : null,
    independent: total
      ? BigInt(both) * BigInt(total) === BigInt(a) * BigInt(b)
      : null,
  };
}

export function simulation(red, blue, replace, seed, size) {
  const { leaves } = drawTree(red, blue, replace);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError("Enter a seed between 0 and 4,294,967,295.");
  if (!Number.isInteger(size) || size < 1 || size > 100000)
    throw new RangeError("Enter a trial count between 1 and 100,000.");
  let state = seed;
  function pick(total) {
    const limit = Math.floor(2 ** 32 / total) * total;
    do {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    } while (state >= limit);
    // Divide into equal contiguous blocks to avoid the LCG's low-bit cycle.
    return Math.floor(state / (limit / total));
  }
  const outcomes = new Uint8Array(size);
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < size; i++) {
    const firstRed = pick(red + blue) < red;
    const remainingRed = red - Number(firstRed && !replace);
    const secondRed = pick(leaves[0].afterTotal) < remainingRed;
    const index = Number(!firstRed) * 2 + Number(!secondRed);
    outcomes[i] = index;
    counts[index]++;
  }
  return { red, blue, replace, seed, size, counts, outcomes };
}
