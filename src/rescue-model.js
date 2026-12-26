import { clamp, likelihood, normalize } from "./tracking-model.js";
import { wilsonInterval } from "./monte-model.js";

export const WIDTH = 7,
  HEIGHT = 5,
  CELLS = WIDTH * HEIGHT;
export const defaults = Object.freeze({
  seed: 42,
  fuel: 3,
  reliability: 75,
  contact: 65,
  scans: 5,
});
export const policies = ["random", "rule", "probability"];
export const coordinate = (index) => [index % WIDTH, Math.floor(index / WIDTH)];
const indexAt = (x, y) => y * WIDTH + x;
const initial = () =>
  Array.from({ length: CELLS }, (_, i) =>
    i === 15 ? 0.5 : i === 14 || i === 16 ? 0.25 : 0,
  );
export const mass = (values) => values.reduce((sum, value) => sum + value, 0);

export function checkMission(settings) {
  const ranges = {
    seed: [0, 0xffffffff],
    fuel: [0, 5],
    reliability: [0, 100],
    contact: [0, 100],
    scans: [1, 8],
  };
  for (const [key, [low, high]] of Object.entries(ranges))
    if (
      !Number.isInteger(settings[key]) ||
      settings[key] < low ||
      settings[key] > high
    )
      throw new RangeError(
        `Use a whole number between ${low} and ${high} for ${key}.`,
      );
}

function rng(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function offset(draw, centre) {
  return draw < (1 - centre) / 2 ? -1 : draw < (1 + centre) / 2 ? 0 : 1;
}

export function makeScenario(settings) {
  checkMission(settings);
  const draw = rng(settings.seed);
  const first = draw();
  let x = first < 0.25 ? 0 : first < 0.75 ? 1 : 2,
    y = 2;
  const turns = [];
  for (let turn = 0; turn < settings.scans; turn++) {
    if (turn < settings.fuel) {
      x = clamp(x + 1 + offset(draw(), 0.5), WIDTH);
      y = clamp(y + offset(draw(), 0.5), HEIGHT);
    }
    const contact = draw() < settings.contact / 100;
    const rx = clamp(x + offset(draw(), settings.reliability / 100), WIDTH);
    const ry = clamp(y + offset(draw(), settings.reliability / 100), HEIGHT);
    turns.push(
      Object.freeze({
        trueCell: indexAt(x, y),
        reading: contact ? Object.freeze([rx, ry]) : null,
      }),
    );
  }
  return Object.freeze({ turns: Object.freeze(turns) });
}

export function prediction(prior, moving) {
  if (!moving) return [...prior];
  const next = Array(CELLS).fill(0);
  const offsets = [
    [-1, 0.25],
    [0, 0.5],
    [1, 0.25],
  ];
  prior.forEach((probability, i) => {
    const [x, y] = coordinate(i);
    for (const [dx, px] of offsets)
      for (const [dy, py] of offsets)
        next[indexAt(clamp(x + 1 + dx, WIDTH), clamp(y + dy, HEIGHT))] +=
          probability * px * py;
  });
  return next;
}

export function observe(prior, reading, reliability) {
  if (!reading)
    return { posterior: [...prior], likelihoods: null, evidenceMass: 1 };
  const likelihoods = prior.map((_, i) => {
    const [x, y] = coordinate(i);
    return (
      likelihood(x, reading[0], WIDTH, reliability) *
      likelihood(y, reading[1], HEIGHT, reliability)
    );
  });
  const weights = prior.map((p, i) => p * likelihoods[i]);
  return {
    posterior: normalize(weights) ?? [...prior],
    likelihoods,
    evidenceMass: mass(weights),
  };
}

export function highest(weights) {
  return weights.reduce(
    (best, value, index) => (value > weights[best] ? index : best),
    0,
  );
}

export function chooseScan(policy, map, turn, settings, draw) {
  if (policy === "probability") return highest(map);
  if (policy === "rule")
    return indexAt(clamp(1 + Math.min(turn + 1, settings.fuel), WIDTH), 2);
  if (policy === "random") return Math.floor(draw() * CELLS);
  throw new RangeError("Choose a known policy.");
}

export function startMission(settings) {
  checkMission(settings);
  const game = {
    settings: { ...settings },
    scenario: makeScenario(settings),
    history: [],
    prior: initial(),
    status: "active",
  };
  return prepare(game);
}

function prepare(game) {
  const turn = game.history.length;
  const reading = game.scenario.turns[turn].reading;
  const predicted = prediction(game.prior, turn < game.settings.fuel);
  return {
    ...game,
    frame: {
      turn,
      reading,
      predicted,
      ...observe(predicted, reading, game.settings.reliability / 100),
    },
  };
}

export function scan(game, sector) {
  if (game.status !== "active") throw new RangeError("This mission has ended.");
  if (!Number.isInteger(sector) || sector < 0 || sector >= CELLS)
    throw new RangeError("Choose a valid sector.");
  const found = game.scenario.turns[game.frame.turn].trueCell === sector;
  const missed = [...game.frame.posterior];
  missed[sector] = 0;
  const conditioned = found ? null : normalize(missed);
  const nextPrior = conditioned ?? game.frame.posterior;
  const history = [
    ...game.history,
    {
      ...game.frame,
      sector,
      found,
      afterMiss: found ? null : nextPrior,
      missConflict: !found && !conditioned,
    },
  ];
  const status = found
    ? "found"
    : history.length >= game.settings.scans
      ? "exhausted"
      : "active";
  const updated = { ...game, history, prior: nextPrior, status };
  return status === "active" ? prepare(updated) : updated;
}

export function runPolicy(settings, scenario, policy) {
  const draw = rng((settings.seed ^ 0x9e3779b9) >>> 0);
  let game = prepare({
    settings,
    scenario,
    history: [],
    prior: initial(),
    status: "active",
  });
  while (game.status === "active")
    game = scan(
      game,
      chooseScan(policy, game.frame.posterior, game.frame.turn, settings, draw),
    );
  return { found: game.status === "found", scans: game.history.length };
}

export function comparePolicies(settings, trials) {
  checkMission(settings);
  if (!Number.isInteger(trials) || trials < 1 || trials > 10000)
    throw new RangeError("Use one to 10,000 missions.");
  const seedStream = rng(settings.seed);
  const totals = Object.fromEntries(
    policies.map((name) => [
      name,
      { found: 0, scans: 0, only: 0, comparedOnly: 0 },
    ]),
  );
  for (let i = 0; i < trials; i++) {
    const current = { ...settings, seed: Math.floor(seedStream() * 2 ** 32) };
    const scenario = makeScenario(current);
    const results = Object.fromEntries(
      policies.map((name) => [name, runPolicy(current, scenario, name)]),
    );
    for (const name of policies) {
      const result = results[name],
        row = totals[name];
      row.found += Number(result.found);
      row.scans += result.scans;
      row.only += Number(result.found && !results.probability.found);
      row.comparedOnly += Number(!result.found && results.probability.found);
    }
  }
  return Object.fromEntries(
    policies.map((name) => [
      name,
      {
        ...totals[name],
        failed: trials - totals[name].found,
        interval: wilsonInterval(totals[name].found, trials),
      },
    ]),
  );
}
