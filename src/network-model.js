export const scale = 1000;
export const equipment = Object.freeze(["fault", "warning", "heat"]);
export const labels = Object.freeze({
  fault: "Power fault",
  warning: "Warning light",
  heat: "Heat alarm",
});

export function bitKeys(length) {
  return Array.from({ length: 2 ** length }, (_, i) =>
    length ? i.toString(2).padStart(length, "0") : "",
  );
}

export function sharedCause() {
  return {
    fault: { parents: [], rows: { "": [900, 100] } },
    warning: { parents: ["fault"], rows: { 0: [900, 100], 1: [200, 800] } },
    heat: { parents: ["fault"], rows: { 0: [800, 200], 1: [300, 700] } },
  };
}

export function chain() {
  const net = sharedCause();
  net.warning = { parents: ["heat"], rows: { 0: [950, 50], 1: [250, 750] } };
  return net;
}

export function validateNetwork(net) {
  const names = Object.keys(net);
  if (!names.length || names.length > 5)
    throw new RangeError("Use one to five nodes.");
  for (const name of names) {
    const { parents, rows } = net[name] ?? {};
    if (
      !Array.isArray(parents) ||
      new Set(parents).size !== parents.length ||
      parents.some((parent) => !names.includes(parent))
    )
      throw new RangeError(
        "Every parent must be an existing node and appear only once.",
      );
    const keys = bitKeys(parents.length);
    if (!rows || Object.keys(rows).length !== keys.length)
      throw new RangeError(
        `Provide one row per parent combination for ${labels[name] ?? name}.`,
      );
    for (const key of keys) {
      const row = rows[key];
      if (
        !Array.isArray(row) ||
        row.length !== 2 ||
        !row.every((x) => Number.isInteger(x) && x >= 0 && x <= scale) ||
        row[0] + row[1] !== scale
      )
        throw new RangeError(
          `Each row for ${labels[name] ?? name} needs two probabilities that add to 100%.`,
        );
    }
  }

  const order = [];
  const remaining = new Set(names);
  while (remaining.size) {
    const ready = [...remaining].filter((name) =>
      net[name].parents.every((parent) => order.includes(parent)),
    );
    if (!ready.length)
      throw new RangeError(
        "These arrows form a cycle. Remove an arrow from the loop.",
      );
    ready.forEach((name) => {
      order.push(name);
      remaining.delete(name);
    });
  }
  return order;
}

export function assignments(vars) {
  return bitKeys(vars.length).map((bits) =>
    Object.fromEntries(vars.map((name, i) => [name, Number(bits[i])])),
  );
}

function factorValue(factor, state) {
  return factor.values.get(factor.vars.map((name) => state[name]).join(""));
}

function makeFactor(vars, compute) {
  return {
    vars,
    values: new Map(
      assignments(vars).map((state) => [
        vars.map((name) => state[name]).join(""),
        compute(state),
      ]),
    ),
  };
}

function checkInputs(net, query, evidence) {
  const order = validateNetwork(net);
  if (
    !order.includes(query) ||
    Object.entries(evidence).some(
      ([name, value]) => !order.includes(name) || ![0, 1].includes(value),
    )
  )
    throw new RangeError("Choose known nodes and Yes or No states.");
  return order;
}

export function enumerate(net, query, evidence) {
  const order = checkInputs(net, query, evidence);
  const weights = [0n, 0n];
  const worlds = assignments(order).map((state) => {
    const terms = order.map(
      (name) =>
        net[name].rows[
          net[name].parents.map((parent) => state[parent]).join("")
        ][state[name]],
    );
    const weight = terms.reduce((product, term) => product * BigInt(term), 1n);
    const matches = Object.entries(evidence).every(
      ([name, value]) => state[name] === value,
    );
    if (matches) weights[state[query]] += weight;
    return { state, terms, weight, matches };
  });
  return {
    order,
    worlds,
    weights,
    denominator: BigInt(scale) ** BigInt(order.length),
  };
}

export function propagate(net, query, evidence) {
  const order = checkInputs(net, query, evidence);
  const observed = Object.hasOwn(evidence, query);
  let factors = order.map((name) => {
    const { parents, rows } = net[name];
    const vars = [...parents, name].filter(
      (variable) => !Object.hasOwn(evidence, variable),
    );
    return makeFactor(vars, (state) => {
      const known = { ...evidence, ...state };
      return BigInt(
        rows[parents.map((parent) => known[parent]).join("")][known[name]],
      );
    });
  });
  const steps = [];
  for (const variable of order.filter(
    (name) => name !== query && !Object.hasOwn(evidence, name),
  )) {
    const involved = factors.filter((factor) => factor.vars.includes(variable));
    const remaining = [
      ...new Set(involved.flatMap((factor) => factor.vars)),
    ].filter((name) => name !== variable);
    const combined = makeFactor(remaining, (state) =>
      [0, 1].reduce((sum, value) => {
        const full = { ...state, [variable]: value };
        return (
          sum +
          involved.reduce(
            (product, factor) => product * factorValue(factor, full),
            1n,
          )
        );
      }, 0n),
    );
    steps.push({
      variable,
      inputs: involved.map((factor) => factor.vars),
      output: combined,
    });
    factors = [
      ...factors.filter((factor) => !involved.includes(factor)),
      combined,
    ];
  }
  const weights = [0, 1].map((value) =>
    observed && value !== evidence[query]
      ? 0n
      : factors.reduce(
          (product, factor) =>
            product * factorValue(factor, { [query]: value }),
          1n,
        ),
  );
  return { weights, steps };
}

export function parsePercent(text) {
  if (!/^\d{1,3}(?:\.\d)?$/.test(text))
    throw new RangeError(
      "Enter a percentage from 0 to 100 with up to one decimal place.",
    );
  const value = Math.round(Number(text) * 10);
  if (value > scale) throw new RangeError("A percentage cannot exceed 100.");
  return value;
}
