function cohort(prefix, counts) {
  return Object.freeze(
    counts.flatMap((faults, group) =>
      Array.from({ length: 6 }, (_, index) =>
        Object.freeze({
          id: `${prefix}${group + 1}-${index + 1}`,
          load: group + 1,
          outcome: Number(index < faults),
        }),
      ),
    ),
  );
}

export const confidenceData = Object.freeze({
  training: cohort("T", [0, 1, 1, 3, 5, 6]),
  calibration: cohort("C", [0, 0, 2, 2, 4, 6]),
  final: cohort("F", [1, 0, 1, 4, 5, 5]),
});

export const confidenceMethods = Object.freeze({
  raw: "Base logistic model",
  sigmoid: "Sigmoid calibration",
  isotonic: "Isotonic calibration",
});

export function verifyConfidenceSplits(data) {
  const ids = new Set();
  for (const [phase, prefix] of [
    ["training", "T"],
    ["calibration", "C"],
    ["final", "F"],
  ]) {
    const records = data[phase];
    if (!Array.isArray(records) || !records.length)
      throw new RangeError("Every split needs its own records.");
    for (const row of records) {
      if (
        typeof row.id !== "string" ||
        !row.id.startsWith(prefix) ||
        ids.has(row.id) ||
        !Number.isInteger(row.load) ||
        row.load < 1 ||
        row.load > 6 ||
        ![0, 1].includes(row.outcome)
      )
        throw new RangeError(
          "Every record needs a unique ID, a load from 1 to 6 and a binary inspection result.",
        );
      ids.add(row.id);
    }
    if (
      phase !== "final" &&
      ![0, 1].every((outcome) =>
        records.some((record) => record.outcome === outcome),
      )
    )
      throw new RangeError("Training and calibration each need both outcomes.");
  }
}

export function pairedRows(probabilities, outcomes) {
  if (
    !Array.isArray(probabilities) ||
    !Array.isArray(outcomes) ||
    !probabilities.length ||
    probabilities.length !== outcomes.length ||
    !outcomes.every((value) => value === 0 || value === 1) ||
    !probabilities.every(
      (value) => Number.isFinite(value) && value >= 0 && value <= 1,
    )
  )
    throw new RangeError(
      "Provide matching nonempty sets of probabilities and binary outcomes.",
    );
  return probabilities.map((probability, index) => ({
    probability,
    outcome: outcomes[index],
  }));
}

export function confidenceMetrics(probabilities, outcomes) {
  const rows = pairedRows(probabilities, outcomes);
  let squares = 0;
  let loss = 0;
  let impossible = 0;
  for (const { probability: p, outcome: y } of rows) {
    squares += (p - y) ** 2;
    const cost = y ? -Math.log(p) : -Math.log1p(-p);
    if (cost === Infinity) impossible++;
    loss += cost;
  }
  return {
    brier: squares / rows.length,
    logLoss: loss / rows.length,
    impossible,
    size: rows.length,
  };
}

export function reliability(probabilities, outcomes, binCount = 5) {
  const rows = pairedRows(probabilities, outcomes);
  if (!Number.isInteger(binCount) || binCount < 1 || binCount > 20)
    throw new RangeError("Choose from 1 to 20 bins.");
  const bins = Array.from({ length: binCount }, (_, index) => ({
    low: index / binCount,
    high: (index + 1) / binCount,
    count: 0,
    sum: 0,
    positive: 0,
  }));
  for (const { probability, outcome } of rows) {
    const index =
      probability === 1
        ? binCount - 1
        : bins.findIndex((bin) => probability < bin.high);
    const bin = bins[index];
    bin.count++;
    bin.sum += probability;
    bin.positive += outcome;
  }
  return bins.map(({ low, high, count, sum, positive }) => ({
    low,
    high,
    count,
    positive,
    mean: count ? sum / count : null,
    rate: count ? positive / count : null,
  }));
}
