export function coinBatch(size, seed) {
  if (!Number.isInteger(size) || size < 1 || size > 100000)
    throw new RangeError("Enter a whole number of trials from 1 to 100,000.");
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError("Enter a whole seed from 0 to 4,294,967,295.");
  const outcomes = new Uint8Array(size);
  let state = seed;
  let heads = 0;
  for (let i = 0; i < size; i++) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    outcomes[i] = state >>> 31;
    heads += outcomes[i];
  }
  return { size, seed, heads, tails: size - heads, outcomes };
}
