const row = (id, vibration, heat, label) =>
  Object.freeze({ id, vibration, heat, label });
export const featureNames = ["High vibration", "High heat"];
export const classes = ["Fault", "Healthy"];

export const training = Object.freeze([
  row("T01", 1, 1, "Fault"),
  row("T02", 1, 1, "Fault"),
  row("T03", 1, 0, "Fault"),
  row("T04", 0, 0, "Fault"),
  row("T05", 1, 0, "Healthy"),
  row("T06", 0, 1, "Healthy"),
  row("T07", 0, 0, "Healthy"),
  row("T08", 0, 0, "Healthy"),
]);

export const validation = Object.freeze([
  row("V01", 1, 1, "Fault"),
  row("V02", 1, 0, "Fault"),
  row("V03", 0, 1, "Fault"),
  row("V04", 0, 0, "Fault"),
  row("V05", 1, 1, "Fault"),
  row("V06", 1, 0, "Fault"),
  row("V07", 0, 0, "Healthy"),
  row("V08", 1, 0, "Healthy"),
  row("V09", 0, 1, "Healthy"),
  row("V10", 0, 0, "Healthy"),
  row("V11", 1, 1, "Healthy"),
  row("V12", 0, 0, "Healthy"),
]);

export const probeRows = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];
export const features = ({ vibration, heat }) => [vibration, heat];

export function validateSplit(learn, check) {
  function verify(rows) {
    if (!rows.length) throw new RangeError("Both subsets need records.");
    const seen = new Set();
    for (const record of rows) {
      if (
        typeof record.id !== "string" ||
        !record.id ||
        seen.has(record.id) ||
        !features(record).every((value) => value === 0 || value === 1) ||
        !classes.includes(record.label)
      )
        throw new RangeError(
          "Each record needs a unique ID, two binary features and a known label.",
        );
      seen.add(record.id);
    }
    return seen;
  }
  const learningIds = verify(learn);
  const checkIds = verify(check);
  if ([...checkIds].some((id) => learningIds.has(id)))
    throw new RangeError("A record appears in both splits.");
  if (!classes.every((label) => learn.some((record) => record.label === label)))
    throw new RangeError("Training needs examples of both labels.");
}

export function manualPrediction(learn, probe) {
  if (probe.length !== 2 || !probe.every((value) => value === 0 || value === 1))
    throw new RangeError("A probe needs two binary features.");
  const weights = classes.map((label) => {
    const group = learn.filter((record) => record.label === label);
    if (!group.length)
      throw new RangeError("Each class needs training records.");
    const prior = group.length / learn.length;
    const matches = probe.map(
      (value, i) =>
        group.filter((record) => features(record)[i] === value).length,
    );
    // Bernoulli smoothing adds one pseudo-count for each binary feature state.
    const probabilities = matches.map(
      (count) => (count + 1) / (group.length + 2),
    );
    return {
      label,
      size: group.length,
      matches,
      prior,
      probabilities,
      weight: probabilities.reduce(
        (product, probability) => product * probability,
        prior,
      ),
    };
  });
  const total = weights.reduce((sum, item) => sum + item.weight, 0);
  return weights.map((item) => ({ ...item, probability: item.weight / total }));
}

export function verifyProbabilities(order, rows, expectedCount) {
  if (
    order.length !== classes.length ||
    !classes.every((label) => order.includes(label)) ||
    rows.length !== expectedCount ||
    !rows.every(
      (row) =>
        row.length === order.length &&
        row.every((p) => Number.isFinite(p) && p >= 0 && p <= 1) &&
        Math.abs(row.reduce((sum, p) => sum + p, 0) - 1) <= 1e-10,
    )
  )
    throw new RangeError("The classifier returned invalid probability rows.");
}

export function assess(order, probabilities, records, threshold) {
  verifyProbabilities(order, probabilities, records.length);
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1)
    throw new RangeError("Choose a threshold from zero to one.");
  const faultColumn = order.indexOf("Fault");
  const counts = { tp: 0, fp: 0, fn: 0, tn: 0 };
  const rows = records.map((record, i) => {
    const score = probabilities[i][faultColumn];
    const flagged = score >= threshold;
    const fault = record.label === "Fault";
    counts[flagged ? (fault ? "tp" : "fp") : fault ? "fn" : "tn"]++;
    return { ...record, score, flagged };
  });
  return { counts, rows };
}
