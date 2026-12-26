import {
  checkMission,
  comparePolicies,
  defaults as rescueDefaults,
  highest,
  makeScenario,
  mass,
  observe,
  scan,
  startMission,
} from "./src/rescue-model.js";
import {
  startTrack,
  moveTrack,
  likelihood,
  normalize,
} from "./src/tracking-model.js";
import {
  crossEntropy,
  neuralDefaults,
  sampleTokens,
  sigmoid,
  softmax,
} from "./src/neural-model.js";
import {
  confidenceData,
  confidenceMetrics,
  reliability,
  verifyConfidenceSplits,
} from "./src/confidence-model.js";
import {
  assess,
  manualPrediction,
  training,
  validateSplit,
  validation,
  verifyProbabilities,
} from "./src/classification-model.js";
import {
  bitKeys,
  chain,
  enumerate,
  equipment,
  parsePercent,
  propagate,
  sharedCause,
  validateNetwork,
} from "./src/network-model.js";
import { readFileSync } from "node:fs";
import {
  engineCohort,
  engineDefaults,
  initialBelief,
  sensorUpdate,
  percentage,
  faultShare,
  parseRate,
} from "./src/evidence-model.js";
import {
  exactOverBudget,
  journeyDefaults,
  simulateJourneys,
  wilsonInterval,
} from "./src/monte-model.js";
import { evaluateMission, missionDefaults } from "./src/decision-model.js";
import { contingency, drawTree, simulation } from "./src/condition-model.js";
import {
  parseValues,
  describe,
  histogram,
  uniform,
  binomial,
  normalArea,
  normalDensity,
} from "./src/distribution-model.js";
import {
  compareCoin,
  displayShare,
  fraction,
  fromShare,
} from "./src/probability-model.js";
import { coinBatch } from "./src/repetition-model.js";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { chance, choices, score, restore, trace } from "./src/model.js";
import { mkdirSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";
assert.equal(chance(0, 1), 0);
assert.equal(chance(1, 1), 1);
for (const a of [
  [0, 0],
  [2, 1],
  [-1, 1],
  [NaN, 5],
  [1, Infinity],
])
  assert.throws(() => chance(...a));
for (const s of ["", ",", "A,", "A,,B"]) assert.throws(() => choices(s));
assert.equal(
  score([{ kind: "Multiple choice", ok: true, topic: "Lists" }], "Lists"),
  1,
);
assert.equal(
  score([{ kind: "Transfer", ok: false, topic: "Lists" }], "Lists"),
  0,
);
assert.throws(() => restore('{"version":0}'));
assert.equal(trace(0, ["Heads", "Tails"], 42, "Heads").steps.length, 8);
const batch = coinBatch(100000, 42);
assert.equal(batch.heads + batch.tails, 100000);
assert.deepEqual(batch, coinBatch(100000, 42));
assert.equal(coinBatch(1, 0).outcomes.length, 1);
assert.throws(() => coinBatch(100001, 0));
assert.throws(() => coinBatch(1, -1));
assert.deepEqual(fromShare("12.5", true), fraction(1, 8));
assert.deepEqual(fromShare(".125"), fraction(1, 8));
assert.deepEqual(displayShare(fraction(1, 6)), {
  text: "0.16666667",
  approximate: true,
});
assert.deepEqual(displayShare(fraction(1, 6), true), {
  text: "16.66666667",
  approximate: true,
});
assert.deepEqual(displayShare(fraction(7, 7)), {
  text: "1",
  approximate: false,
});
assert.deepEqual(displayShare(fraction(0, 7)), {
  text: "0",
  approximate: false,
});
assert.deepEqual(fromShare("0.00000001", true), fraction(1, 10000000000));
for (const input of ["", "NaN", "1e-8", "-0.25", "1.01", "0.123456789"])
  assert.throws(() => fromShare(input));
for (const input of [
  [0, 0],
  [2, 1],
  [-1, 1],
  [0, 10000000001],
])
  assert.throws(() => fraction(...input));
const seed42 = compareCoin(42, 100000);
assert.equal(seed42[2].heads, 50);
assert.equal(seed42[3].heads, 513);
assert.equal(seed42[3].worse, true);
assert.equal(seed42[5].heads, 50171);
assert.deepEqual(compareCoin(42, 100), seed42.slice(0, 3));
assert.throws(() => compareCoin(-1, 100));
assert.throws(() => compareCoin(42, 100001));
const measurements = describe([1, 1, 2, 4]);
assert.equal(measurements.mean, 2);
assert.equal(measurements.median, 1.5);
assert.equal(measurements.populationVariance, 1.5);
assert.equal(measurements.sampleVariance, 2);
assert.deepEqual(describe([2, 3, 2, 3]).modes, [2, 3]);
assert.deepEqual(describe([3, 1]).modes, [1, 3]);
assert.equal(describe([3]).sampleVariance, null);
assert.equal(describe([]), null);
assert.deepEqual(parseValues("  "), []);
assert.deepEqual(parseValues("-3, 0  3"), [-3, 0, 3]);
for (const text of ["1,,2", "1.5", "1000", "Infinity"])
  assert.throws(() => parseValues(text));
assert.deepEqual(histogram([-2, 0, 1, 4], 2), [
  { low: -2, high: 0, count: 1 },
  { low: 0, high: 2, count: 2 },
  { low: 2, high: 4, count: 0 },
  { low: 4, high: 6, count: 1 },
]);
assert.deepEqual(histogram([], 2), []);
assert.deepEqual(
  binomial(2, 0.5).map(({ mass }) => mass),
  [0.25, 0.5, 0.25],
);
assert.deepEqual(
  binomial(2, 0).map(({ mass }) => mass),
  [1, 0, 0],
);
assert.deepEqual(
  binomial(2, 1).map(({ mass }) => mass),
  [0, 0, 1],
);
assert.throws(() => binomial(2, NaN));
assert.throws(() => uniform(1));
assert.throws(() => normalDensity(0, 0, 0));
for (const points of [
  uniform(7),
  ...[0.01, 0.2, 0.5, 0.99].map((p) => binomial(20, p)),
])
  assert(Math.abs(points.reduce((sum, { mass }) => sum + mass, 0) - 1) < 1e-12);
assert(Math.abs(normalArea(-1, 1) - 0.6826894921370859) < 1e-10);
assert(Math.abs(normalArea(-8, 8) - 1) < 1e-12);
assert.equal(normalArea(1, 1), 0);
const hold = drawTree(2, 1, false);
assert.deepEqual(
  hold.leaves.map((leaf) => leaf.joint),
  [2, 2, 2, 0],
);
assert.equal(hold.table.bGivenA, 1 / 2);
assert.equal(hold.table.independent, false);
const replace = drawTree(2, 1, true);
assert.deepEqual(
  replace.leaves.map((leaf) => leaf.joint),
  [4, 2, 2, 1],
);
assert.equal(replace.table.bGivenA, 2 / 3);
assert.equal(replace.table.independent, true);
assert.equal(drawTree(0, 2, false).leaves[0].secondCount, null);
assert.equal(drawTree(0, 2, false).table.bGivenA, null);
assert.equal(drawTree(0, 1, true).table.independent, true);
assert.equal(contingency([4, 1, 6, 9]).aGivenB, 0.4);
assert.equal(contingency([4, 1, 6, 9]).bGivenA, 0.8);
assert.equal(contingency([0, 0, 0, 0]).independent, null);
assert.throws(() => contingency([0, -1, 0, 2]));
assert.throws(() => drawTree(0, 1, false));
assert.throws(() => drawTree(-1, 2, true));
const conditionalRun = simulation(2, 1, false, 42, 100000);
assert.equal(conditionalRun.counts[3], 0);
assert.equal(
  conditionalRun.counts.reduce((a, b) => a + b),
  100000,
);
assert.deepEqual(conditionalRun, simulation(2, 1, false, 42, 100000));
assert.throws(() => simulation(2, 1, false, -1, 10));
assert.throws(() => simulation(2, 1, false, 0, 100001));
const mission = evaluateMission(missionDefaults);
assert.deepEqual(
  mission.routes.map((route) => route.expectedHundredths),
  [400, 500],
);
assert.deepEqual(
  mission.routes.map((route) => route.risk),
  [25, 0],
);
assert.deepEqual(mission.preferred, ["Direct route"]);
assert.deepEqual(
  evaluateMission({ ...missionDefaults, riskLimit: 24 }).preferred,
  ["Sheltered route"],
);
assert.deepEqual(
  evaluateMission({ ...missionDefaults, steadyFuel: 4 }).preferred,
  ["Direct route", "Sheltered route"],
);
assert.deepEqual(
  evaluateMission({ ...missionDefaults, fuelLimit: 0, riskLimit: 0 }).preferred,
  [],
);
assert.equal(
  evaluateMission({ ...missionDefaults, fuelLimit: 10 }).routes[0].risk,
  0,
);
assert.equal(
  evaluateMission({ ...missionDefaults, storm: 0 }).routes[0]
    .expectedHundredths,
  200,
);
assert.equal(
  evaluateMission({ ...missionDefaults, storm: 100 }).routes[0].risk,
  100,
);
assert.equal(
  evaluateMission({ ...missionDefaults, clearFuel: 10, stormFuel: 10 })
    .routes[0].risk,
  100,
);
assert.throws(() => evaluateMission({ ...missionDefaults, riskLimit: -1 }));
assert.throws(() => evaluateMission({ ...missionDefaults, storm: 101 }));
assert.throws(() => evaluateMission({ ...missionDefaults, fuelLimit: 2.1 }));
assert.equal(exactOverBudget(journeyDefaults), 0.15625);
assert.equal(exactOverBudget({ ...journeyDefaults, chance: 0 }), 0);
assert.equal(exactOverBudget({ ...journeyDefaults, chance: 100 }), 1);
assert.equal(exactOverBudget({ ...journeyDefaults, budget: 15 }), 0);
assert.equal(exactOverBudget({ ...journeyDefaults, budget: 5 }), 1);
assert.throws(() => simulateJourneys({ ...journeyDefaults, size: 0 }));
assert.throws(() => simulateJourneys({ ...journeyDefaults, chance: 101 }));
assert.throws(() => simulateJourneys({ ...journeyDefaults, seed: -1 }));
const journeys = simulateJourneys({ ...journeyDefaults, size: 100000 });
assert.deepEqual(
  journeys,
  simulateJourneys({ ...journeyDefaults, size: 100000 }),
);
assert.equal(
  journeys.counts.reduce((a, b) => a + b),
  100000,
);
assert.equal(journeys.over, journeys.counts[2] + journeys.counts[3]);
assert.equal(
  simulateJourneys({ ...journeyDefaults, size: 10, budget: 15 }).over,
  0,
);
assert.equal(wilsonInterval(0, 1)[0], 0);
assert(wilsonInterval(0, 1)[1] > 0.7);
assert.equal(wilsonInterval(1, 1)[1], 1);
assert(
  wilsonInterval(25, 100)[1] - wilsonInterval(25, 100)[0] <
    wilsonInterval(1, 4)[1] - wilsonInterval(1, 4)[0],
);
assert.throws(() => wilsonInterval(0, 0));
const engines = engineCohort(engineDefaults);
assert.deepEqual(engines, {
  fault: 100000,
  healthy: 9900000,
  trueWarnings: 95000,
  falseWarnings: 495000,
  missed: 5000,
  clear: 9405000,
  warnings: 590000,
  quiet: 9410000,
});
assert.equal(parseRate("0.1"), 1);
for (const input of ["", "101", "-1", "1.01", "NaN", "1e2"])
  assert.throws(() => parseRate(input));
const prior = initialBelief(engineDefaults.prevalence);
const warning = sensorUpdate(prior, engineDefaults, true);
assert.equal(faultShare(prior), "1.00%");
assert.equal(faultShare(warning.posterior), "≈ 16.10%");
assert.equal(
  percentage(warning.evidenceNumerator, warning.evidenceDenominator),
  "5.90%",
);
const quiet = sensorUpdate(prior, engineDefaults, false);
assert.equal(faultShare(quiet.posterior), "≈ 0.05%");
assert.equal(
  faultShare(sensorUpdate(warning.posterior, engineDefaults, true).posterior),
  "≈ 78.48%",
);
assert.equal(
  sensorUpdate(warning.posterior, { sensitivity: 0, falsePositive: 0 }, true)
    .posterior,
  null,
);
assert.equal(
  sensorUpdate(initialBelief(0), { sensitivity: 1000, falsePositive: 0 }, true)
    .posterior,
  null,
);
assert.equal(
  faultShare(sensorUpdate(initialBelief(1000), engineDefaults, true).posterior),
  "100.00%",
);
assert.equal(
  faultShare(
    sensorUpdate(prior, { sensitivity: 100, falsePositive: 100 }, true)
      .posterior,
  ),
  "1.00%",
);
assert.equal(percentage(0n, 0n), "undefined");
const referenceWorlds = JSON.parse(
  readFileSync("src/network-reference.json", "utf8"),
).worlds;
const sourceNetwork = sharedCause();
const defaultWorlds = enumerate(sourceNetwork, "fault", {}).worlds;
for (const [a, b, c, ratio] of referenceWorlds) {
  const [num, den = "1"] = ratio.split("/").map(BigInt);
  const world = defaultWorlds.find(
    ({ state }) => state.fault === a && state.warning === b && state.heat === c,
  );
  assert.equal(world.weight * BigInt(den), num * 1000000000n);
}
assert.deepEqual(
  propagate(sourceNetwork, "fault", { warning: 1, heat: 1 }).weights,
  [18000000n, 56000000n],
);
assert.deepEqual(propagate(chain(), "fault", { warning: 1 }).weights, [
  171000000n,
  54000000n,
]);
assert.deepEqual(propagate(sourceNetwork, "fault", { fault: 0 }).weights, [
  900000000n,
  0n,
]);
const impossibleNetwork = sharedCause();
impossibleNetwork.warning.rows = { 0: [1000, 0], 1: [1000, 0] };
assert.deepEqual(
  propagate(impossibleNetwork, "fault", { warning: 1 }).weights,
  [0n, 0n],
);
assert.throws(() => propagate(sourceNetwork, "fault", { warning: 2 }));
assert.throws(() => parsePercent("100.1"));
assert.throws(() => parsePercent("-1"));
assert.equal(parsePercent("0.1"), 1);
const badRows = sharedCause();
badRows.heat.rows["0"] = [900, 500];
assert.throws(() => validateNetwork(badRows), /add to 100/);
delete badRows.heat.rows["1"];
assert.throws(() => validateNetwork(badRows), /one row per/);
const edges = equipment.flatMap((child) =>
  equipment
    .filter((parent) => child !== parent)
    .map((parent) => [parent, child]),
);
let dagCount = 0;
for (let mask = 0; mask < 64; mask++) {
  const net = Object.fromEntries(
    equipment.map((name) => {
      const parents = edges
        .filter(([, child], i) => child === name && mask & (1 << i))
        .map(([parent]) => parent);
      return [
        name,
        {
          parents,
          rows: Object.fromEntries(
            bitKeys(parents.length).map((bits, i) => [
              bits,
              [900 - i * 150, 100 + i * 150],
            ]),
          ),
        },
      ];
    }),
  );
  try {
    validateNetwork(net);
  } catch (problem) {
    assert.match(problem.message, /cycle/);
    continue;
  }
  dagCount++;
  const unobserved = enumerate(net, "fault", {});
  assert.equal(
    unobserved.weights[0] + unobserved.weights[1],
    unobserved.denominator,
  );
  for (const query of equipment)
    for (const a of [null, 0, 1])
      for (const b of [null, 0, 1])
        for (const c of [null, 0, 1]) {
          const evidence = Object.fromEntries(
            [a, b, c]
              .map((value, i) => [equipment[i], value])
              .filter(([, v]) => v !== null),
          );
          assert.deepEqual(
            propagate(net, query, evidence).weights,
            enumerate(net, query, evidence).weights,
          );
        }
}
assert.equal(dagCount, 25);
validateSplit(training, validation);
assert.throws(
  () => validateSplit(training, [...validation, training[0]]),
  /both splits/,
);
assert.throws(
  () => validateSplit(training, [validation[0], validation[0]]),
  /unique ID/,
);
assert.throws(
  () =>
    validateSplit(
      training.filter((row) => row.label === "Fault"),
      validation,
    ),
  /both labels/,
);
assert.throws(
  () => validateSplit(training, [{ ...validation[0], heat: 2 }]),
  /binary features/,
);
assert.throws(
  () => verifyProbabilities(["Healthy", "Fault"], [[0.8, 0.5]], 1),
  /invalid/,
);
assert.throws(
  () => verifyProbabilities(["Fault", "Fault"], [[0.5, 0.5]], 1),
  /invalid/,
);
assert.deepEqual(
  manualPrediction(training, [1, 1]).find((c) => c.label === "Fault").matches,
  [3, 2],
);
assert(
  Math.abs(manualPrediction(training, [1, 1])[0].probability - 0.75) < 1e-12,
);
for (const [i, row] of [
  [0, [0.25, 0.75]],
  [1, [0.75, 0.25]],
]) {
  const order = i === 0 ? ["Healthy", "Fault"] : ["Fault", "Healthy"];
  assert.equal(assess(order, [row], [validation[0]], 0.75).counts.tp, 1);
  assert.equal(assess(order, [row], [validation[0]], 0.76).counts.fn, 1);
}
verifyConfidenceSplits(confidenceData);
assert.throws(
  () =>
    verifyConfidenceSplits({
      ...confidenceData,
      final: [confidenceData.training[0]],
    }),
  /unique ID/,
);
assert.throws(
  () => verifyConfidenceSplits({ ...confidenceData, calibration: [] }),
  /own records/,
);
assert.equal(confidenceMetrics([0.75, 0.25], [1, 0]).brier, 0.0625);
assert(Math.abs(confidenceMetrics([0.8], [0]).logLoss + Math.log(0.2)) < 1e-12);
assert.deepEqual(confidenceMetrics([0, 1], [0, 1]), {
  brier: 0,
  logLoss: 0,
  impossible: 0,
  size: 2,
});
assert.deepEqual(confidenceMetrics([0, 1], [1, 0]), {
  brier: 1,
  logLoss: Infinity,
  impossible: 2,
  size: 2,
});
assert.throws(() => confidenceMetrics([1.1], [1]));
assert.throws(() => confidenceMetrics([NaN], [1]));
assert.throws(() => confidenceMetrics([0.1], [0, 1]));
assert.throws(() => confidenceMetrics([], []));
assert.throws(() => reliability([0.2], [1], 0));
const bins = reliability([0, 0.2, 0.4, 0.6, 0.8, 1], [0, 1, 1, 0, 1, 0]);
assert.deepEqual(
  bins.map((bin) => bin.count),
  [1, 1, 1, 1, 2],
);
assert.deepEqual(
  bins.map((bin) => bin.rate),
  [0, 1, 1, 0, 0.5],
);
assert.equal(reliability([0.8], [1])[0].mean, null);
const neuralReference = JSON.parse(
  readFileSync("src/neural-reference.json", "utf8"),
);
for (const item of neuralReference.cases) {
  const prediction = softmax(item.logits, item.temperature);
  assert(
    Math.abs(prediction.probabilities.reduce((sum, p) => sum + p, 0) - 1) <
      1e-12,
  );
  for (const [i, p] of prediction.probabilities.entries()) {
    assert(Math.abs(p - item.softmax[i]) < 1e-12);
    assert(Math.abs(sigmoid(item.logits[i]) - item.sigmoid[i]) < 1e-12);
  }
  assert(
    Math.abs(
      crossEntropy(item.logits, item.target, item.temperature) - item.loss,
    ) < 1e-10,
  );
}
assert.equal(sigmoid(0), 0.5);
assert.equal(sigmoid(-1000), 0);
assert.deepEqual(softmax([1000, 1000]).probabilities, [0.5, 0.5]);
assert.deepEqual(
  softmax([2, 1, -1]).probabilities,
  softmax([1000, 999, 997]).probabilities,
);
assert(
  softmax([2, 1], 0.1).probabilities[0] > softmax([2, 1], 1).probabilities[0],
);
assert(
  softmax([2, 1], 5).probabilities[0] < softmax([2, 1], 1).probabilities[0],
);
assert.throws(() => softmax([1, 2], 0));
assert.throws(() => softmax([NaN, 2]));
assert.throws(() => crossEntropy([1, 2], 2));
const tokens = sampleTokens({ ...neuralDefaults, size: 100000 });
assert.deepEqual(tokens, sampleTokens({ ...neuralDefaults, size: 100000 }));
assert.equal(
  tokens.counts.reduce((a, b) => a + b),
  100000,
);
assert.deepEqual(
  sampleTokens({
    ...neuralDefaults,
    logits: [1000, -1000, 1000 - 2000, -1000],
    size: 100,
  }).counts,
  [100, 0, 0, 0],
);
assert.throws(() => sampleTokens({ ...neuralDefaults, seed: -1 }));
assert.throws(() => sampleTokens({ ...neuralDefaults, size: 0 }));
const totalMass = (values) => values.reduce((sum, value) => sum + value, 0);
const firstTrack = startTrack();
const reading = { dx: 1, dy: 0, x: 4, y: 0, accuracy: 0.75 };
const confirmedTrack = moveTrack(firstTrack, reading);
assert.deepEqual(
  confirmedTrack.prediction,
  [0, 0, 0.0625, 0.25, 0.375, 0.25, 0.0625],
);
assert.equal(totalMass(confirmedTrack.weighted), 0.34375);
assert.equal(confirmedTrack.posterior[4], 9 / 11);
assert.deepEqual(confirmedTrack, moveTrack(startTrack(), reading));
assert.deepEqual(
  moveTrack(startTrack(1, 1), { dx: 0, dy: 0, x: 4, y: 0, accuracy: 1 })
    .frequencies,
  [0, 0, 0, 0, 1, 0, 0],
);
assert.equal(
  moveTrack(startTrack(1, 1), { dx: 0, dy: 0, x: 4, y: 0, accuracy: 1 })
    .recovery,
  "grid recovery",
);
const impossibleTrack = moveTrack(startTrack(), {
  dx: 0,
  dy: 0,
  x: 0,
  y: 0,
  accuracy: 1,
});
assert.equal(impossibleTrack.posterior, null);
assert.deepEqual(impossibleTrack.next.exact, impossibleTrack.prediction);
assert.equal(impossibleTrack.recovery, "impossible reading");
assert.equal(likelihood(0, 0, 7, 0.75), 0.875);
assert.equal(likelihood(6, 6, 7, 0.75), 0.875);
assert.equal(normalize([0, 0]), null);
assert.throws(() => normalize([0, -1]));
assert.throws(() => startTrack(3));
assert.throws(() => moveTrack(firstTrack, { ...reading, x: 7 }));
let twoD = startTrack(2, 2048, 0xffffffff);
for (let i = 0; i < 20; i++) {
  const attempt = moveTrack(twoD, {
    dx: i % 2 ? 2 : -2,
    dy: i % 3 ? 2 : -2,
    x: i % 7,
    y: i % 5,
    accuracy: i % 2 ? 0 : 1,
  });
  assert(Math.abs(totalMass(attempt.next.exact) - 1) < 1e-12);
  assert.equal(totalMass(attempt.frequencies), 2048);
  assert(attempt.next.particles.every((index) => index >= 0 && index < 35));
  twoD = attempt.next;
}
const perfect = { ...rescueDefaults, reliability: 100, contact: 100, scans: 1 };
const ideal = comparePolicies(perfect, 40);
assert.equal(ideal.probability.found, 40);
assert.equal(ideal.probability.failed, 0);
for (const result of Object.values(ideal)) {
  assert.equal(result.found + result.failed, 40);
  assert(result.interval[0] >= 0 && result.interval[1] <= 1);
}
assert.deepEqual(
  comparePolicies(rescueDefaults, 20),
  comparePolicies(rescueDefaults, 20),
);
const silent = startMission({ ...rescueDefaults, contact: 0 });
assert.equal(silent.frame.reading, null);
assert.deepEqual(silent.frame.predicted, silent.frame.posterior);
assert.equal(silent.frame.posterior[16], 0.1875);
const miss = scan(silent, 0);
assert(!miss.history[0].found);
assert.equal(miss.history[0].afterMiss[0], 0);
assert(Math.abs(mass(miss.frame.posterior) - 1) < 1e-12);
const found = scan(
  startMission(perfect),
  highest(startMission(perfect).frame.posterior),
);
assert.equal(found.status, "found");
assert.throws(() => scan(found, 1));
assert.throws(() => scan(silent, 35));
assert.throws(() => checkMission({ ...rescueDefaults, scans: 0 }));
assert.throws(() => comparePolicies(rescueDefaults, 10001));
const stationary = makeScenario({ ...rescueDefaults, fuel: 0 });
assert(
  stationary.turns.every(
    (turn) => turn.trueCell === stationary.turns[0].trueCell,
  ),
);
assert.equal(observe(silent.prior, [6, 4], 1).evidenceMass, 0);
assert.equal(highest([0.3, 0.3, 0.1]), 0);
const server = spawn(
  "python3",
  ["-m", "http.server", "8051", "--bind", "127.0.0.1", "-d", "dist"],
  { stdio: "ignore" },
);
mkdirSync("docs", { recursive: true });
try {
  for (const engine of [chromium, ...(process.env.WEBKIT ? [webkit] : [])]) {
    const b = await engine.launch(
      engine === chromium && existsSync("/usr/bin/chromium")
        ? { executablePath: "/usr/bin/chromium" }
        : engine === webkit
          ? { executablePath: process.env.WEBKIT_PATH }
          : {},
    );
    try {
      const p = await b.newPage({ reducedMotion: "reduce" });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e));
      p.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 200));
      });
      p.on("dialog", (d) => d.accept());
      await p.goto("http://127.0.0.1:8051");
      await p.waitForSelector("#title:not(:empty)");
      for (const width of [375, 390, 430, 768, 820, 1024, 1440, 844]) {
        await p.setViewportSize({ width, height: width === 844 ? 390 : 940 });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        if ([375, 820, 1440].includes(width) && engine === chromium)
          await p.screenshot({
            path: "docs/" + width + ".png",
            fullPage: true,
          });
      }
      await p.setViewportSize({ width: 390, height: 844 });
      const click = (s) => p.click(s),
        text = (s) => p.innerText(s),
        button = (name) => p.getByRole("button", { name, exact: true }).click();
      await p.focus("#flip");
      await p.keyboard.press("Enter");
      assert.equal(
        await p.locator("#object").evaluate((x) => x.getAnimations().length),
        0,
      );
      await click("#options");
      await p.fill("#seed", "42");
      await button("Apply and draw");
      assert.equal(await text("#outcome"), "Heads");
      for (let i = 0; i < 7; i++) await click("#next");
      await click("summary");
      assert.match(
        await text("#state"),
        /str.*previously undefined.\nOutput ·?\s*• Heads/,
      );
      await click("#prev");
      assert.match(await text("#state"), /nothing printed/);
      await click("#restart");
      assert.match(await text("#state"), /not assigned/);
      await click("#tabs button:nth-child(2)");
      await click("#flip");
      assert.equal(await text("#outcome"), "6");
      await click("#tabs button:nth-child(3)");
      await p.fill("#labels", "A");
      await button("Apply and draw");
      assert.equal(await text("#outcome"), "A");
      await click("#guide");
      await button("Next lesson →");
      await click("#close");
      await click("#menu");
      await button("Python Workshop");
      async function run(pattern) {
        await button("Run Python");
        await p.waitForFunction(
          () =>
            !document.querySelector("#report").innerText.startsWith("Loading"),
          null,
          { timeout: 50000 },
        );
        console.log(await text("#report"));
        assert.match(await text("#report"), pattern);
      }
      await run(/separate|exactly/);
      await p.fill(
        "textarea",
        'import random\nx = random.choice(["Red", "Blue"])\nprint(x)',
      );
      await run(/Passed/);
      await click("#forward");
      assert.match(await text("#frame"), /str · 'Blue'/);
      await button("Implement");
      await p.fill(
        "textarea",
        'import random\nface = random.choice(["Heads", "Tails"])\nprint(face)',
      );
      await run(/Passed/);
      await click("#close");
      await p.waitForFunction(() =>
        document
          .querySelector("#offline")
          .textContent.includes("available offline"),
      );
      await p.context().setOffline(true);
      await p.reload();
      await click("#menu");
      await button("Learning Progress");
      assert.match(await text("article"), /Function calls · 6/);
      assert.match(await text("article"), /lesson 2 of 9/);
      assert.match(await text("article"), /Lists · 5/);
      const dl = p.waitForEvent("download");
      await button("Export JSON");
      const file = await (await dl).path();
      await button("Reset progress");
      assert.match(await text("article"), /Lists · 0/);
      await p.setInputFiles("#file", file);
      await p.waitForFunction(() =>
        document.querySelector("article").innerText.includes("Lists · 5"),
      );
      await click("#close");
      await click("#menu");
      await button("Python Workshop");
      await button("Transfer");
      await p.fill(
        "textarea",
        'import random\nx = random.choice(["Oak", "Ash", "Elm"])\nprint(x)',
      );
      await run(/Passed/);
      await click("#close");
      await click("#repeated");
      await button("Next lesson");
      await button("Next lesson");
      await button("Inspect ten flips");
      await p.getByRole("button", { name: "Skip to result" }).waitFor();
      await button("Next");
      await button("Previous");
      await button("Skip to result");
      assert.match(await text(".repeat-state"), /Printed output · 8/);
      await button("Open batch experiment");
      await p.fill('input[name="size"]', "100000");
      await button("Run batch");
      await p.waitForSelector(".batch-position");
      await button("Fast-forward");
      assert.match(await text(".batch-position"), /100000 \/ 100000/);
      await p.fill('input[name="size"]', "1");
      await button("Run batch");
      await p.waitForFunction(() =>
        document
          .querySelector(".batch-comparison")
          .innerText.includes("Previous"),
      );
      if (engine === chromium)
        await p.screenshot({ path: "docs/m2-batch.png" });
      await button("Back to lesson");
      await button("Practise Python");
      await run(/print 2 once/);
      await button("Write tally");
      await p.fill(
        "textarea",
        'heads = 0\nfor result in flips:\n    if result == "Heads":\n        heads += 1\nprint(heads)',
      );
      await run(/Passed five/);
      await button("Count warnings");
      await p.fill(
        "textarea",
        'warnings = 0\nfor event in readings:\n    if event == "WARN":\n        warnings += 1\nprint(warnings)',
      );
      await run(/Passed five/);
      await click("#close");
      await p.reload();
      await click("#repeated");
      assert.equal(await text("#heading"), "Count only a match");
      await click("#close");
      await click("#math");
      await p.fill('input[name="total"]', "6");
      await button("Apply fraction");
      assert.match(await text("#prob-value"), /1 \/ 6 ≈ 0.16666667/);
      await button("Apply decimal");
      assert.match(await text("#prob-value"), /1 \/ 6/);
      await p.fill('input[name="total"]', "0");
      await button("Apply fraction");
      assert.match(await text("#prob-error"), /Total must be 1/);
      assert.match(await text("#prob-value"), /1 \/ 6/);
      await p.fill("#decimal-form input", ".125");
      await button("Apply decimal");
      assert.match(await text("#prob-value"), /1 \/ 8 = 0.125/);
      await p.fill("#percent-form input", "25");
      await button("Apply percentage");
      assert.match(await text("#prob-value"), /1 \/ 4 = 0.25/);
      await p.focus("#share-slider");
      await p.keyboard.press("End");
      assert.match(await text("#prob-value"), /Certain/);
      await p.keyboard.press("Home");
      assert.match(await text("#prob-value"), /Impossible/);
      if (engine === chromium) {
        await p.fill('input[name="matchingSlots"]', "1");
        await p.fill('input[name="total"]', "6");
        await button("Apply fraction");
        await p.locator("dialog").evaluate((dialog) => {
          dialog.scrollTop = 0;
        });
        await p.screenshot({ path: "docs/m3-calculator.png" });
      }
      await button("Compare with sampled flips");
      await button("Compare samples");
      await p.waitForSelector(".prob-table");
      assert.match(await text("#sample-status"), /At 1,000 flips/);
      assert.match(await text(".prob-table"), /51.30%/);
      if (engine === chromium)
        await p.screenshot({ path: "docs/m3-comparison.png" });
      await button("Back to calculator");
      await button("Check your calculation");
      await p.fill('input[name="answer"]', "75");
      await button("Check answer");
      assert.match(await text("article [role=status]"), /0.75/);
      await button("Back to calculator");
      await button("Repair a Python ratio");
      await run(/divide the matching count/);
      await p.fill("textarea", "print(matches / total)");
      await run(/Passed four/);
      await button("Route completion");
      await p.fill("textarea", "rate = completed / attempted\nprint(rate)");
      await run(/Passed four/);
      await click("#close");
      await click("#distribution");
      await p.selectOption("#distribution-lesson", "2");
      await button("Step through Python");
      await p.waitForSelector(".distribution-step");
      assert.match(
        await text(".distribution-step"),
        /Store the four observations/,
      );
      await button("Next");
      assert.match(await text(".distribution-variables"), /times \(list\)/);
      assert.doesNotMatch(
        await text(".distribution-variables"),
        /__builtins__/,
      );
      await button("Previous");
      await button("Back to lesson");
      await button("Explore measurements");
      assert.match(await text(".distribution-metrics"), /Median\s+1.5 s/);
      assert.match(await text(".distribution-metrics"), /Variance\s+1.5 s²/);
      await p.selectOption('select[name="convention"]', "sample");
      assert.match(await text(".distribution-metrics"), /Variance\s+2 s²/);
      await p.fill("#distribution-data input", "1,1,2,2");
      await button("Update measurements");
      assert.match(await text(".distribution-metrics"), /Modes\s+1, 2 s/);
      await p.fill("#distribution-data input", "2");
      await button("Update measurements");
      assert.match(
        await text("#distribution-results"),
        /Sample spread needs at least two/,
      );
      await p.fill("#distribution-data input", "");
      await button("Update measurements");
      assert.match(await text("#distribution-results"), /No measurements/);
      await p.fill("#distribution-data input", "1,,2");
      await button("Update measurements");
      assert.match(await text("#distribution-error"), /whole numbers/);
      await p.fill("#distribution-data input", "1,1,2,4");
      await button("Update measurements");
      if (engine === chromium) {
        await p.locator("dialog").evaluate((dialog) => {
          dialog.scrollTop = 0;
        });
        await p.screenshot({ path: "docs/m4-measurements.png" });
      }
      await button("Explore shapes");
      assert.match(await text("#shape-results"), /Probability mass by face/);
      await p.selectOption("#distribution-shape", { label: "Binomial" });
      assert.match(await text("#shape-results"), /50.00%/);
      await p.selectOption("#distribution-shape", { label: "Normal" });
      assert.match(await text("#shape-results"), /68.27%/);
      await p.locator("#shape-controls input").last().focus();
      await p.keyboard.press("Home");
      assert.match(await text("#shape-results"), /0.00%/);
      await p.keyboard.press("ArrowRight");
      assert.match(await text("#shape-results"), /19.74%/);
      if (engine === chromium) {
        await p.locator("dialog").evaluate((dialog) => {
          dialog.scrollTop = 0;
        });
        await p.screenshot({ path: "docs/m4-normal.png" });
      }
      await button("Back to lesson");
      await button("Python tally practice");
      await run(/print the frequency table/);
      await p.fill(
        "textarea",
        "counts = {}\nfor time in times:\n    counts[time] = counts.get(time, 0) + 1\nprint(counts)",
      );
      await run(/Passed four frequency/);
      await button("Tally football scores");
      await p.fill(
        "textarea",
        "table = {}\nfor score in goals:\n    table[score] = table.get(score, 0) + 1\nprint(table)",
      );
      await run(/Passed four frequency/);
      await click("#close");
      await p.reload();
      await click("#distribution");
      assert.equal(await text("article h3"), "Frequency tables");
      await click("#close");
      await click("#conditions");
      await p.selectOption("#condition-lesson", "1");
      await button("Step through Python");
      await p.waitForSelector("#condition-step");
      await button("Next");
      await button("Next");
      await button("Next");
      assert.match(await text("#condition-step"), /False/);
      while (
        await p.getByRole("button", { name: "Next", exact: true }).isEnabled()
      )
        await button("Next");
      assert.match(await text("#condition-state"), /Output · First red only/);
      await button("Explore the draw tree");
      assert.match(await text("#draw-table"), /2 \/ 4 ≈ 50.00%/);
      assert.match(await text("#draw-table"), /Dependent/);
      if (engine === chromium) await p.screenshot({ path: "docs/m5-tree.png" });
      await p.selectOption("#condition-bag select", "yes");
      await button("Update draw tree");
      assert.match(await text("#draw-table"), /4 \/ 6 ≈ 66.67%/);
      assert.match(await text("#draw-table"), /Independent/);
      await p.fill('#condition-bag input[name="red"]', "0");
      await button("Update draw tree");
      assert.match(await text("#condition-tree"), /conditional undefined/);
      await p.fill('#condition-bag input[name="red"]', "2");
      await p.selectOption("#condition-bag select", "no");
      await button("Update draw tree");
      await click("#draw-simulation summary");
      await p.fill('#condition-sim input[name="size"]', "100000");
      await button("Run draw batch");
      await p.waitForSelector("[data-replay]");
      await button("Next draw pair");
      assert.match(await text("[data-replay]"), /1 \/ 100000/);
      await button("Fast-forward");
      assert.match(await text("[data-replay]"), /100000 \/ 100000/);
      const drawExport = p.waitForEvent("download");
      await button("Export draw history");
      assert.equal((await drawExport).suggestedFilename(), "odds-draws.json");
      await button("Explore sensor readings");
      assert.match(await text("#sensor-results"), /4 \/ 5 ≈ 80.00%/);
      assert.match(await text("#sensor-results"), /4 \/ 10 ≈ 40.00%/);
      if (engine === chromium)
        await p.screenshot({ path: "docs/m5-sensor.png" });
      await p.fill('#sensor-form input[name="cell0"]', "0");
      await p.fill('#sensor-form input[name="cell2"]', "0");
      await button("Update sensor table");
      assert.match(await text("#sensor-results"), /undefined/);
      await button("Check conditional direction");
      await button("4 / 10");
      assert.match(await text("article"), /the share is 40%/);
      await button("Back to sensor readings");
      await button("Back to lesson");
      await button("Repair a branch");
      await run(/First red only once/);
      await p.fill(
        "textarea",
        'if first == "Red":\n    if second == "Red":\n        print("Two red")\n    else:\n        print("First red only")\nelse:\n    print("First blue")',
      );
      await run(/Passed four branch/);
      await button("Classify sensor checks");
      await p.fill(
        "textarea",
        'if warning and fault:\n    print("True warning")\nelif warning:\n    print("False alarm")\nelif fault:\n    print("Missed fault")\nelse:\n    print("Clear")',
      );
      await run(/Passed four branch/);
      await click("#close");
      await p.reload();
      await click("#conditions");
      assert.equal(await text("article h3"), "A check inside a check");
      await click("#close");
      await click("#decisions");
      await p.selectOption("#decision-lesson", "1");
      await button("Step through Python");
      await p.waitForSelector("#decision-step");
      for (let i = 0; i < 2; i++) await button("Next");
      assert.match(await text("#decision-step"), /Call expected_fuel/);
      assert.match(
        await text("#decision-state"),
        /storm_chance \(float\).*0.25/,
      );
      for (let i = 0; i < 3; i++) await button("Next");
      assert.match(await text("#decision-step"), /Return 4.0 \(float\)/);
      await button("Previous");
      await button("Next");
      await button("Open the mission planner");
      assert.match(
        await text("#mission-preferred"),
        /Direct route is preferred/,
      );
      await button("Save as baseline");
      await p.fill('#decision-form input[name="riskLimit"]', "20");
      await button("Evaluate routes");
      assert.match(
        await text("#mission-preferred"),
        /Sheltered route is preferred/,
      );
      assert.match(
        await text("#mission-baseline"),
        /Direct route is preferred/,
      );
      await p.fill('#decision-form input[name="riskLimit"]', "25");
      await p.fill('#decision-form input[name="steadyFuel"]', "4");
      await button("Evaluate routes");
      assert.match(await text("#mission-preferred"), /Tie/);
      if (engine === chromium) {
        await p.locator("dialog").evaluate((dialog) => {
          dialog.scrollTop = 0;
        });
        await p.screenshot({ path: "docs/m6-planner.png" });
        await p
          .locator("#mission-preferred")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m6-comparison.png" });
      }
      await p.fill('#decision-form input[name="fuelLimit"]', "0");
      await p.fill('#decision-form input[name="riskLimit"]', "0");
      await button("Evaluate routes");
      assert.match(await text("#mission-preferred"), /Neither route meets/);
      await click("#mission-history-group summary");
      const missionExport = p.waitForEvent("download");
      await button("Export mission decisions");
      assert.equal(
        (await missionExport).suggestedFilename(),
        "odds-mission-decisions.json",
      );
      await button("Check your calculation");
      await p.fill("#decision-check input", "4");
      await button("Check forecast");
      assert.match(
        await text("article [role=status]"),
        /weighted average is 4/,
      );
      await button("Transfer to Python");
      await button("Repair expected fuel");
      await run(/return 4.0/);
      await p.fill(
        "textarea",
        "def expected_fuel(storm_chance, clear, storm):\n    return (1 - storm_chance) * clear + storm_chance * storm",
      );
      await run(/Passed five function/);
      await button("Estimate robot travel time");
      await p.fill(
        "textarea",
        "def expected_time(blocked_chance, clear, blocked):\n    return (1 - blocked_chance) * clear + blocked_chance * blocked",
      );
      await run(/Passed five function/);
      await click("#close");
      await p.reload();
      await click("#decisions");
      assert.equal(
        await text("article h3"),
        "Average outcomes with unequal chances",
      );
      await click("#close");
      await click("#monte");
      await p.selectOption("#monte-lesson", "2");
      await button("Step through Python");
      await p.waitForSelector("#monte-step");
      await button("Next");
      assert.match(await text("#monte-state"), /costs \(list\)/);
      await button("Previous");
      await button("Open the journey simulator");
      await button("Run journeys");
      await p.waitForSelector("#monte-results table");
      assert.match(await text("#monte-results tbody"), /154 \/ 1,000/);
      await p.fill('#monte-form input[name="size"]', "100000");
      await button("Run journeys");
      await p.waitForFunction(() =>
        document
          .querySelector("#monte-results tbody")
          .textContent.includes("100,000"),
      );
      assert.match(await text("#monte-results"), /Previous assumptions/);
      await button("Next journey");
      assert.match(await text("#monte-position"), /1 \/ 100000/);
      await button("Fast-forward");
      assert.match(await text("#monte-position"), /100000 \/ 100000/);
      const simulationsExport = p.waitForEvent("download");
      await button("Export journey history");
      assert.equal(
        (await simulationsExport).suggestedFilename(),
        "odds-monte-carlo.json",
      );
      if (engine === chromium) {
        await p
          .locator("#monte-results")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m7-journeys.png" });
      }
      await p.fill('#monte-form input[name="size"]', "1000");
      await button("Compare Python and NumPy");
      await p.context().setOffline(false);
      await button("Run timed comparison");
      await p.waitForSelector("#monte-benchmark-results table", {
        timeout: 95000,
      });
      const getCounts = () =>
        p
          .locator("#monte-benchmark-results tbody td:first-of-type")
          .allTextContents();
      assert.deepEqual(await getCounts(), ["175", "175", "141"]);
      if (engine === chromium) {
        await p
          .locator("#monte-benchmark-results")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m7-numpy.png" });
      }
      await p.context().setOffline(true);
      await button("Run timed comparison");
      await p.waitForFunction(
        () =>
          document.querySelector("#monte-benchmark-status").textContent ===
          "Comparison complete.",
        null,
        { timeout: 95000 },
      );
      assert.deepEqual(await getCounts(), ["175", "175", "141"]);
      await button("Back to lesson");
      await p.selectOption("#monte-lesson", "4");
      await button("Step through Python");
      await button("Run NumPy example");
      await p.waitForSelector("#monte-step", { timeout: 95000 });
      for (let i = 0; i < 4; i++) await button("Next");
      assert.match(await text("#monte-state"), /False\s+False\s+True\s+False/);
      await button("Back to lesson");
      await button("Repair an estimator");
      await run(/print 0.25 once/);
      await p.fill(
        "textarea",
        'over = 0\nfor fuel in costs:\n    if fuel > budget:\n        over += 1\nif len(costs) == 0:\n    print("No trials")\nelse:\n    print(over / len(costs))',
      );
      await run(/Passed five estimate/);
      await button("Estimate late deliveries");
      await p.fill(
        "textarea",
        'over = 0\nfor delay in delays:\n    if delay > limit:\n        over += 1\nif len(delays) == 0:\n    print("No trials")\nelse:\n    print(over / len(delays))',
      );
      await run(/Passed five estimate/);
      await click("#close");
      await p.reload();
      await click("#monte");
      assert.equal(await text("article h3"), "Put the trial costs in an array");
      await click("#close");
      await click("#evidence");
      await p.selectOption("#evidence-lesson", "3");
      await button("Step through Python");
      await p.waitForSelector("#evidence-step");
      await button("Next");
      assert.match(await text("#evidence-state"), /true_warnings \(int\)/);
      await button("Previous");
      await button("Explore the engine cohort");
      assert.match(
        await text("#cohort-result"),
        /100 faulty and 9,900 healthy/,
      );
      assert.match(await text("#cohort-result"), /95 true warnings/);
      assert.match(await text("#cohort-result"), /495 false warnings/);
      assert.match(await text("#cohort-result"), /5 missed faults/);
      assert.match(await text("#cohort-posterior"), /95 \/ 590.*16.10%/);
      if (engine === chromium) {
        await p
          .locator("#cohort-result table")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m8-cohort.png" });
      }
      await p.fill('#evidence-cohort-form input[name="prevalence"]', "10");
      await button("Update cohort");
      assert.match(await text("#cohort-posterior"), /950 \/ 1,400.*67.86%/);
      await p.fill('#evidence-cohort-form input[name="prevalence"]', "101");
      await button("Update cohort");
      assert.match(await text("#cohort-error"), /0 to 100%/);
      await p.fill('#evidence-cohort-form input[name="prevalence"]', "1");
      await button("Update cohort");
      await button("Open sequential updates");
      await button("Add warning");
      assert.match(await text("#sequence-posterior"), /16.10%/);
      await button("Copy the last report");
      assert.match(await text("#sequence-posterior"), /16.10%/);
      assert.match(await text("#sequence-result"), /Copied report 1/);
      await button("Add warning");
      assert.match(await text("#sequence-posterior"), /78.48%/);
      if (engine === chromium) {
        await p
          .locator("#sequence-result")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m8-sequence.png" });
      }
      await p.fill('#evidence-sequence-form input[name="sensitivity"]', "0");
      await p.fill('#evidence-sequence-form input[name="falsePositive"]', "0");
      await button("Add warning");
      assert.match(await text("#sequence-result"), /Posterior undefined/);
      assert(
        await p.getByRole("button", { name: "Add no warning" }).isDisabled(),
      );
      await button("Undo last");
      assert.match(await text("#sequence-posterior"), /78.48%/);
      await click("#evidence-history-group summary");
      const evidenceExport = p.waitForEvent("download");
      await button("Export report history");
      assert.equal(
        (await evidenceExport).suggestedFilename(),
        "odds-evidence-reports.json",
      );
      await button("Restart sequence");
      assert.match(await text("#sequence-posterior"), /1.00%/);
      await button("Back to cohort");
      await button("Check your reasoning");
      await button("95 / 590");
      assert.match(await text("article"), /16.10%/);
      await button("Transfer to Python");
      await button("Repair Bayesian update");
      await run(/Normalize using both evidence branches/);
      await p.fill(
        "textarea",
        "def posterior(prior, sensitivity, false_positive):\n    fault = prior * sensitivity\n    total = fault + (1 - prior) * false_positive\n    if total == 0:\n        return None\n    return fault / total",
      );
      await run(/Passed five evidence/);
      await button("Update a robot obstacle estimate");
      await p.fill(
        "textarea",
        "def obstacle_posterior(prior, signal_if_blocked, signal_if_clear):\n    blocked = prior * signal_if_blocked\n    total = blocked + (1 - prior) * signal_if_clear\n    if total == 0:\n        return None\n    return blocked / total",
      );
      await run(/Passed five evidence/);
      await click("#close");
      await p.reload();
      await click("#evidence");
      assert.equal(await text("article h3"), "Update after a warning");
      await click("#close");
      await click("#networks");
      await p.selectOption("#network-lesson", "5");
      await button("Step through Python");
      await p.waitForSelector("#network-step");
      await button("Next");
      assert.match(await text("#network-vars"), /heat_off \(float\)/);
      await button("Previous");
      await button("Open the equipment network");
      assert.match(await text("#network-posterior"), /47.06%/);
      await p.selectOption('#network-observations select[name="heat"]', "1");
      await button("Update evidence");
      assert.match(await text("#network-posterior"), /75.68%/);
      assert.match(await text("#network-agreement"), /agree exactly/);
      if (engine === chromium) {
        await p
          .locator("#network-graph")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m9-network.png" });
      }
      await click("#network-worlds summary");
      assert.equal(await p.locator("#network-worlds tbody tr").count(), 8);
      await button("Edit network and tables");
      await p.check('input[name="fault-warning"]');
      await button("Apply arrows");
      assert.match(await text("#network-editor-error"), /cycle/);
      await p.uncheck('input[name="fault-warning"]');
      await p.check('input[name="heat-warning"]');
      await button("Apply arrows");
      assert.equal(await p.locator('[name="heat-00-yes"]').inputValue(), "50");
      await button("Shared-cause preset");
      await p.fill('[name="warning-1-yes"]', "0");
      await button("Apply probabilities");
      assert.match(await text("#network-cpt-error"), /add to 100%/);
      await p.fill('[name="warning-1-no"]', "100");
      await p.fill('[name="warning-0-yes"]', "0");
      await p.fill('[name="warning-0-no"]', "100");
      await button("Apply probabilities");
      assert.match(await text("#network-cpt-error"), /applied/);
      if (engine === chromium) {
        await p
          .locator('[name="warning-0-no"]')
          .evaluate((el) =>
            el.closest("section").scrollIntoView({ block: "start" }),
          );
        await p.screenshot({ path: "docs/m9-tables.png" });
      }
      await button("Back to observations");
      assert.match(await text("#network-posterior"), /undefined/);
      await button("Edit network and tables");
      await button("Shared-cause preset");
      await button("Back to observations");
      const graphExport = p.waitForEvent("download");
      await button("Export network and result");
      assert.equal(
        (await graphExport).suggestedFilename(),
        "odds-equipment-network.json",
      );
      await button("Back to lesson");
      await button("Repair a nested lookup");
      await run(/Choose the parent row first/);
      await p.fill(
        "textarea",
        "likelihood = table[parent][signal]\nprint(prior * likelihood)",
      );
      await run(/Passed four network/);
      await button("Compute a robot route joint probability");
      await p.fill("textarea", "print(prior * cpt[blocked][signal])");
      await run(/Passed four network/);
      await click("#close");
      await p.reload();
      await click("#networks");
      assert.equal(await text("article h3"), "Combine small factors first");
      await click("#close");
      await click("#classifiers");
      await button("Practice labelling a record");
      await button("Healthy");
      assert.match(await text("article"), /outside both lab datasets/);
      await button("Back to lesson");
      await p.selectOption("#classifier-lesson", "4");
      await button("Step through Python");
      await p.waitForSelector("#classifier-step");
      await button("Next");
      assert.match(await text("#classifier-state"), /classes \(list\)/);
      await button("Previous");
      await button("Open the classifier lab");
      assert.match(await text("#classifier-hand"), /75.00%/);
      await click("#classifier-training summary");
      assert.equal(await p.locator("#classifier-training tbody tr").count(), 8);
      await click("#classifier-heldout summary");
      assert.equal(await p.locator("#classifier-heldout tbody tr").count(), 12);
      await p.context().setOffline(false);
      await button("Fit both models");
      await p.waitForSelector("#classifier-validation table", {
        timeout: 95000,
      });
      assert.match(
        await text("#classifier-fit-status"),
        /Manual Bayes example agrees/,
      );
      assert.match(await text("#classifier-probe"), /75.00%/);
      await click("#classifier-parameters summary");
      assert.match(await text("#classifier-parameters"), /Healthy.*intercept/s);
      assert.match(await text("#classifier-parameters"), /66.67% and 50.00%/);
      await click("#classifier-parameters summary");
      assert.match(
        await text("#classification-counts"),
        /True flags 4 · False alarms 2 · Missed faults 2 · Correct clears 4/,
      );
      if (engine === chromium) {
        await p
          .locator("#classifier-probe")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m10-models.png" });
      }
      const scores = await p
        .locator("#classifier-validation tbody td:nth-of-type(2)")
        .allTextContents();
      await p.focus("#classifier-threshold");
      await p.keyboard.press("End");
      assert.match(
        await text("#classification-counts"),
        /True flags 0 · False alarms 0 · Missed faults 6 · Correct clears 6/,
      );
      assert.deepEqual(
        await p
          .locator("#classifier-validation tbody td:nth-of-type(2)")
          .allTextContents(),
        scores,
      );
      await p.keyboard.press("Home");
      assert.match(
        await text("#classification-counts"),
        /True flags 6 · False alarms 6 · Missed faults 0 · Correct clears 0/,
      );
      await p.selectOption("#classifier-model", "logistic");
      assert.notDeepEqual(
        await p
          .locator("#classifier-validation tbody td:nth-of-type(2)")
          .allTextContents(),
        scores,
      );
      if (engine === chromium) {
        await p
          .locator("#classifier-validation")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m10-validation.png" });
      }
      const validationExport = p.waitForEvent("download");
      await button("Export validation comparison");
      assert.equal(
        (await validationExport).suggestedFilename(),
        "odds-classifier-validation.json",
      );
      await p.context().setOffline(true);
      await button("Fit both models");
      await p.waitForFunction(
        () =>
          document
            .querySelector("#classifier-fit-status")
            .textContent.includes("Manual Bayes example agrees"),
        null,
        { timeout: 95000 },
      );
      await button("Back to lesson");
      await button("Repair a class lookup");
      await run(/Find Fault by name/);
      await p.fill(
        "textarea",
        'column = classes.index("Fault")\nprint(probabilities[column] >= threshold)',
      );
      await run(/Passed four classifier/);
      await button("Flag late robot deliveries");
      await p.fill(
        "textarea",
        'print(probabilities[classes.index("Late")] >= threshold)',
      );
      await run(/Passed four classifier/);
      await click("#close");
      await p.reload();
      await click("#classifiers");
      assert.equal(await text("article h3"), "Read a prediction row");
      await click("#close");
      await click("#confidence");
      await p.selectOption("#confidence-lesson", "3");
      await button("Step through Python");
      await p.waitForSelector("#confidence-step");
      await button("Next");
      assert.match(await text("#confidence-step"), /forecast/);
      await button("Previous");
      await button("Explore a reliability diagram");
      assert.match(await text("#confidence-comparison"), /overestimates/);
      await button("Underestimate example");
      assert.match(await text("#confidence-comparison"), /underestimates/);
      await p.focus("#confidence-forecast");
      await p.keyboard.press("End");
      assert.match(await text("#confidence-hand-metrics"), /∞/);
      await p
        .getByRole("button", {
          name: "Open the calibration study",
          exact: true,
        })
        .click();
      assert(await p.locator("#confidence-reveal").isDisabled());
      assert.equal(await p.locator("#confidence-results table").count(), 0);
      await button("Fit base and calibrators");
      await p.waitForFunction(
        () => !document.querySelector("#confidence-reveal").disabled,
        null,
        { timeout: 95000 },
      );
      assert.match(await text("#confidence-status"), /has not been read/);
      assert.equal(await p.locator("#confidence-results table").count(), 0);
      await button("Reveal final evaluation");
      await p.waitForSelector("#confidence-results table");
      assert.match(await text("#confidence-results table"), /0.1585/);
      assert.match(await text("#confidence-results table"), /0.1446/);
      assert.match(await text("#confidence-results table"), /∞/);
      assert(await p.locator("#confidence-reveal").isDisabled());
      assert(await p.locator("#confidence-fit").isDisabled());
      if (engine === chromium) {
        await p
          .locator("#confidence-results table")
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m11-results.png" });
      }
      await p.selectOption("#confidence-method", "isotonic");
      assert.match(
        await text("#confidence-final-diagram table"),
        /80–100%.*6/s,
      );
      if (engine === chromium) {
        await p
          .locator("#confidence-final-diagram")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m11-reliability.png" });
      }
      const confidenceExport = p.waitForEvent("download");
      await button("Export final comparison");
      assert.equal(
        (await confidenceExport).suggestedFilename(),
        "odds-confidence-final.json",
      );
      await button("Back to lesson");
      await button("Check your calculation");
      await p.fill("#confidence-practice input", "0.0625");
      await button("Check Brier score");
      assert.match(await text("article [role=status]"), /mean is 0.0625/);
      await button("Transfer to Python");
      await button("Repair Brier contribution");
      await run(/Square the probability difference/);
      await p.fill(
        "textarea",
        "def squared_error(p, y):\n    return (p - y) ** 2",
      );
      await run(/Passed five Brier/);
      await button("Score two delivery forecasts");
      await p.fill(
        "textarea",
        "def two_trial_brier(p_first, y_first, p_second, y_second):\n    return ((p_first - y_first) ** 2 + (p_second - y_second) ** 2) / 2",
      );
      await run(/Passed five Brier/);
      await click("#close");
      await p.reload();
      await click("#confidence");
      assert.equal(
        await text("article h3"),
        "Penalize being certain and wrong",
      );
      await click("#close");
      await click("#neural");
      await p.selectOption("#neural-lesson", "3");
      await button("Step through Python");
      await p.waitForSelector("#neural-step");
      assert.match(await text("article"), /with CPU PyTorch 2.9.1/);
      await button("Next");
      await button("Next");
      assert.match(await text("#neural-state"), /Tensor torch.float64.*shape/);
      await button("Open the next-token lab");
      assert.match(await text("#neural-distribution-results table"), /64.39%/);
      await p.fill('#neural-distribution input[name="temperature"]', "0.5");
      await button("Update probabilities");
      assert.match(await text("#neural-distribution-results table"), /86.50%/);
      await p.selectOption('#neural-distribution select[name="target"]', "3");
      assert.match(await text("#neural-loss"), /return/);
      if (engine === chromium) {
        await p
          .locator("#neural-distribution-results")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m12-probabilities.png" });
      }
      await button("Sample one token");
      await p.waitForSelector("#neural-replay");
      assert.match(await text("#neural-replay"), /1 \/ 1.*The probe will scan/);
      await p.fill('#neural-sampling input[name="size"]', "100000");
      await button("Run token batch");
      await p.waitForFunction(() =>
        document
          .querySelector("#neural-samples")
          .textContent.includes("100,000 draws"),
      );
      await button("Fast-forward");
      assert.match(await text("#neural-replay"), /100000 \/ 100000/);
      if (engine === chromium) {
        await p
          .locator("#neural-samples")
          .evaluate((el) => el.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m12-sampling.png" });
      }
      const samplingExport = p.waitForEvent("download");
      await button("Export samples");
      assert.equal(
        (await samplingExport).suggestedFilename(),
        "odds-next-token.json",
      );
      await button("Explore binary sigmoid");
      assert.match(await text("#sigmoid-result"), /Fault 50.00%/);
      await button("Try a very negative score");
      assert.match(await text("#sigmoid-result"), /Fault 0.00%/);
      await button("Back to lesson");
      await button("Repair an unstable softmax");
      await run(/subtract the largest scaled score/);
      await p.fill(
        "textarea",
        "def first_probability(first, second):\n    high = max(first, second)\n    left = exp(first - high)\n    right = exp(second - high)\n    return left / (left + right)",
      );
      await run(/Passed five softmax/);
      await button("Choose a drone action by temperature");
      await p.fill(
        "textarea",
        "def action_probability(first, second, temperature):\n    first = first / temperature\n    second = second / temperature\n    high = max(first, second)\n    left = exp(first - high)\n    right = exp(second - high)\n    return left / (left + right)",
      );
      await run(/Passed five softmax/);
      await click("#close");
      await p.reload();
      await click("#neural");
      assert.equal(
        await text("article h3"),
        "Apply sigmoid and softmax in PyTorch",
      );
      await click("#close");
      await click("#tracking");
      await p.selectOption("#tracking-lesson", "3");
      await button("Step through Python");
      await p.waitForSelector("#tracking-python-step");
      await button("Next");
      assert.match(await text("#tracking-python-state"), /weights \(list\)/);
      await button("Open the tracking rail");
      assert.equal(await p.locator(".tracking-grid button").count(), 7);
      await button("Apply reading");
      assert.equal(await text("#tracking-phase"), "Prediction");
      await button("Next phase");
      assert.match(await text("#tracking-mass"), /34.38%/);
      await button("Next phase");
      await click('.tracking-grid button[data-cell="4"]');
      assert.match(await text("#tracking-cell"), /81.82%/);
      if (engine === chromium) {
        await p
          .locator("#tracking-result")
          .evaluate((node) => node.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m13-rail.png" });
      }
      await button("Undo reading");
      assert.match(await text("#tracking-mass"), /Step 0/);
      await p.fill('#tracking-reset input[name="count"]', "1");
      await button("Reset tracking");
      await p.fill('#tracking-reading input[name="dx"]', "0");
      await p.fill('#tracking-reading input[name="accuracy"]', "100");
      await button("Apply reading");
      assert.match(await text("#tracking-recovery"), /Redrew particles/);
      await button("Undo reading");
      await p.fill('#tracking-reading input[name="x"]', "0");
      await button("Apply reading");
      assert.match(await text("#tracking-recovery"), /cannot explain/);
      await button("Continue to the tracking map");
      await button("Apply reading");
      await button("Next phase");
      await button("Next phase");
      await button("Next phase");
      assert.equal(await p.locator(".tracking-grid button").count(), 35);
      assert.match(await text("#tracking-mass"), /100.00%/);
      if (engine === chromium) {
        await p
          .locator("#tracking-result")
          .evaluate((node) => node.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m13-map.png" });
      }
      await p.getByText("Assumptions and history", { exact: true }).click();
      const trackedExport = p.waitForEvent("download");
      await button("Export tracking history");
      assert.equal(
        (await trackedExport).suggestedFilename(),
        "odds-tracking.json",
      );
      await button("Back to lesson");
      await button("Repair a measurement weight");
      await run(/Check weighting and normalization/);
      await p.fill(
        "textarea",
        "def measurement_weight(predicted, likelihood):\n    return predicted * likelihood",
      );
      await run(/Passed five tracking/);
      await button("Normalize a rover position weight");
      await p.fill(
        "textarea",
        "def cell_probability(weight, total):\n    if total == 0:\n        return None\n    return weight / total",
      );
      await run(/Passed five tracking/);
      await click("#close");
      await p.reload();
      await click("#tracking");
      assert.equal(
        await text("article h3"),
        "Normalize or flag missing support",
      );
      await click("#close");
      await click("#rescue");
      await p.selectOption("#rescue-lesson", "2");
      await button("Step through Python");
      await p.waitForSelector("#rescue-python-step");
      await button("Next");
      assert.match(await text("#rescue-python-state"), /remaining \(list\)/);
      await button("Open the search mission");
      assert.equal(await p.locator(".rescue-grid button").count(), 35);
      assert.equal(await p.locator("#rescue-truth").count(), 0);
      if (engine === chromium) {
        await p
          .locator("#rescue-view")
          .evaluate((node) => node.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m14-mission.png" });
      }
      await click("#rescue-setup summary");
      await p.fill('#rescue-settings input[name="scans"]', "1");
      await button("Restart mission");
      await click('[data-sector="34"]');
      await button("Scan selected sector");
      assert.match(await text("#rescue-title"), /exhausted/);
      assert.match(await text("#rescue-truth"), /Simulated location/);
      await p.selectOption("#rescue-layer", "miss");
      assert.match(await text("#rescue-sector"), /after empty scan 0.00%/);
      await p.fill('#rescue-settings input[name="reliability"]', "100");
      await p.fill('#rescue-settings input[name="contact"]', "100");
      await button("Restart mission");
      await button("Select most likely");
      await button("Scan selected sector");
      assert.equal(await text("#rescue-title"), "Probe located");
      await button("Previous turn");
      assert(await p.locator("#rescue-actions button").first().isDisabled());
      await p.getByText("Mission log and export", { exact: true }).click();
      const rescueExport = p.waitForEvent("download");
      await button("Export played turns");
      assert.equal(
        (await rescueExport).suggestedFilename(),
        "odds-rescue-mission.json",
      );
      await button("Compare search policies");
      await p.fill('#rescue-comparison input[name="trials"]', "40");
      await button("Run matched missions");
      await p.waitForSelector("#rescue-results table");
      assert.match(
        await text("#rescue-results tbody tr:last-child"),
        /40\s+0\s+100.00%/,
      );
      if (engine === chromium) {
        await p
          .locator("#rescue-results")
          .evaluate((node) => node.scrollIntoView({ block: "start" }));
        await p.screenshot({ path: "docs/m14-comparison.png" });
      }
      await button("Qualification");
      await p.fill('#rescue-math input[name="top"]', "5");
      await p.fill('#rescue-math input[name="bottom"]', "7");
      await button("Check fraction");
      await p.fill('#rescue-reason input[name="difference"]', "20");
      await p.selectOption('#rescue-reason select[name="reason"]', "matched");
      await button("Check comparison reasoning");
      assert.match(await text("#rescue-qualification"), /Open · Python/);
      await button("Implement the sector selector");
      await p.fill(
        "textarea",
        "def choose_sector(weights):\n    if not weights:\n        return None\n    best = 0\n    for i in range(len(weights)):\n        if weights[i] > weights[best]:\n            best = i\n    return best",
      );
      await run(/Passed five rescue/);
      await button("Transfer a negative search update");
      await p.fill(
        "textarea",
        "def remaining_share(weight, searched):\n    if searched == 1:\n        return None\n    return weight / (1 - searched)",
      );
      await run(/Passed five rescue/);
      await click("#close");
      await p.reload();
      await click("#rescue");
      assert.equal(await text("article h3"), "Update after an empty scan");
      await button("Qualification");
      assert.match(
        await text("#rescue-qualification"),
        /M14 qualification complete/,
      );
      await click("#close");
      await click("#menu");
      await button("AI Engineering Laboratory");
      assert.equal(await text("#heading"), "AI Engineering Laboratory");
      assert.deepEqual(errors, []);
      console.log(engine.name(), "passed");
    } finally {
      await b.close();
    }
  }
} finally {
  server.kill();
}
