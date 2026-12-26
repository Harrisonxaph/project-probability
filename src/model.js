export const topics = [
  "Variables",
  "Strings",
  "Imports",
  "Lists",
  "Function calls",
  "Inclusive integers",
  "Equal chances",
  "Reproducibility",
  "AI sampling",
  "Loops and counters",
  "Division",
  "Observed proportions",
  "Dictionaries",
  "Frequency tables",
  "Histograms",
  "Mean",
  "Median",
  "Mode",
  "Variance",
  "Standard deviation",
  "Uniform distribution",
  "Binomial distribution",
  "Normal distribution",
  "Boolean logic",
  "Nested conditions",
  "Dependence",
  "Joint probability",
  "Conditional probability",
  "Independence",
  "Function definitions",
  "Expected value",
  "Decision risk",
  "Decision thresholds",
  "Decision under uncertainty",
  "Monte Carlo trials",
  "Random sampling",
  "Monte Carlo estimates",
  "Estimation uncertainty",
  "NumPy arrays",
  "Vectorization",
  "Simulation implementation",
  "Prior probability",
  "Sensor likelihoods",
  "Evidence normalization",
  "Posterior probability",
  "Sequential evidence",
  "Bayesian implementation",
  "Nested dictionaries",
  "Bayesian network graphs",
  "Conditional probability tables",
  "Network factorization",
  "Network evidence",
  "Exact inference",
  "Network implementation",
  "Features and labels",
  "Training and validation",
  "Bernoulli Naive Bayes",
  "Logistic regression",
  "Classifier probability rows",
  "Classification thresholds",
  "Classifier implementation",
  "Confidence calibration",
  "Reliability diagrams",
  "Brier score",
  "Log loss",
  "Calibration methods",
  "Final calibration evaluation",
  "Calibration implementation",
  "PyTorch tensors",
  "Sigmoid probability",
  "Stable softmax",
  "Tensor probability operations",
  "Cross-entropy",
  "Sampling temperature",
  "Next-token sampling",
  "Neural probability implementation",
  "Tracking coordinates",
  "Motion prediction",
  "Measurement weighting",
  "Tracking normalization",
  "Particle resampling",
  "Spatial probability maps",
  "Tracking implementation",
  "Rescue assumptions",
  "Rescue evidence",
  "Rescue search updates",
  "Search policy evaluation",
  "Rescue implementation",
  "Rescue transfer",
  "Rescue qualification mathematics",
  "Rescue qualification reasoning",
];
export const levels = {
  Viewed: 1,
  "Worked example": 1,
  "Guided practice": 1,
  "Multiple choice": 1,
  Calculation: 2,
  "Prediction reasoning": 3,
  "Assisted coding": 4,
  Debugging: 5,
  "Independent coding": 6,
  "Independent explanation": 2,
  Transfer: 7,
};
export function restore(raw) {
  const p = JSON.parse(raw);
  if (
    p.version !== 1 ||
    !Number.isInteger(p.lesson) ||
    p.lesson < 0 ||
    p.lesson > 8 ||
    (p.repeatLesson !== undefined &&
      (!Number.isInteger(p.repeatLesson) ||
        p.repeatLesson < 0 ||
        p.repeatLesson > 2)) ||
    (p.distributionLesson !== undefined &&
      (!Number.isInteger(p.distributionLesson) ||
        p.distributionLesson < 0 ||
        p.distributionLesson > 11)) ||
    (p.conditionLesson !== undefined &&
      (!Number.isInteger(p.conditionLesson) ||
        p.conditionLesson < 0 ||
        p.conditionLesson > 5)) ||
    (p.decisionLesson !== undefined &&
      (!Number.isInteger(p.decisionLesson) ||
        p.decisionLesson < 0 ||
        p.decisionLesson > 4)) ||
    (p.monteLesson !== undefined &&
      (!Number.isInteger(p.monteLesson) ||
        p.monteLesson < 0 ||
        p.monteLesson > 5)) ||
    (p.evidenceLesson !== undefined &&
      (!Number.isInteger(p.evidenceLesson) ||
        p.evidenceLesson < 0 ||
        p.evidenceLesson > 5)) ||
    (p.networkLesson !== undefined &&
      (!Number.isInteger(p.networkLesson) ||
        p.networkLesson < 0 ||
        p.networkLesson > 5)) ||
    (p.classificationLesson !== undefined &&
      (!Number.isInteger(p.classificationLesson) ||
        p.classificationLesson < 0 ||
        p.classificationLesson > 5)) ||
    (p.confidenceLesson !== undefined &&
      (!Number.isInteger(p.confidenceLesson) ||
        p.confidenceLesson < 0 ||
        p.confidenceLesson > 5)) ||
    (p.neuralLesson !== undefined &&
      (!Number.isInteger(p.neuralLesson) ||
        p.neuralLesson < 0 ||
        p.neuralLesson > 6)) ||
    (p.trackingLesson !== undefined &&
      (!Number.isInteger(p.trackingLesson) ||
        p.trackingLesson < 0 ||
        p.trackingLesson > 5)) ||
    (p.rescueLesson !== undefined &&
      (!Number.isInteger(p.rescueLesson) ||
        p.rescueLesson < 0 ||
        p.rescueLesson > 3)) ||
    !Array.isArray(p.events) ||
    !p.events.every(
      (e) =>
        topics.includes(e.topic) &&
        Object.hasOwn(levels, e.kind) &&
        typeof e.ok === "boolean" &&
        Number.isFinite(e.time) &&
        typeof e.note === "string",
    )
  )
    throw Error("Invalid progress");
  return p;
}
export function score(events, topic) {
  let n = 0;
  for (const e of events)
    if (e.ok && e.topic === topic) n = Math.max(n, levels[e.kind]);
  return n;
}
export function chance(a, b) {
  if (
    !Number.isSafeInteger(a) ||
    !Number.isSafeInteger(b) ||
    a < 0 ||
    b <= 0 ||
    a > b
  )
    throw Error("Check the counts");
  return a / b;
}
export function choices(s) {
  const a = s.split(",").map((x) => x.trim());
  if (
    a.length > 8 ||
    a.some((x) => !x || x.length > 16 || /[\x00-\x1f]/.test(x))
  )
    throw Error("Use 1–8 non-empty labels, up to 16 characters each.");
  return a;
}
export function trace(type, items, seed, value) {
  const die = type === 1;
  const args = die ? "1, 6" : JSON.stringify(items).replaceAll('","', '", "');
  const fn = die ? "randint" : "choice";
  const lines = [
    "import random",
    ...(seed === null ? [] : ["random.seed(" + seed + ")"]),
    "result = random." + fn + "(" + args + ")",
    "print(result)",
  ];
  const v = value === null ? "?" : JSON.stringify(value);
  const line = lines.length - 2;
  return {
    lines,
    steps: [
      [
        0,
        "Bring in the toolbox",
        "import makes a module (a collection of tools) available by name. Without it, Python won’t know what random means.",
      ],
      ...(seed === null
        ? []
        : [
            [
              1,
              "Set a starting point",
              "The dot finds seed inside random. Parentheses call it with a whole number. Omit this reset and you cannot count on repeating the draw.",
            ],
          ]),
      [
        line,
        die ? "Set the endpoints" : "Collect the options",
        die
          ? "1 and 6 are integers, whole numbers of type int. The comma separates two inputs. Change 6 to 5 and six becomes impossible."
          : "Quotes mark each string (text). Square brackets make a list. Commas separate its entries. An empty list gives choice nothing to pick.",
      ],
      [
        line,
        "Call the function",
        die
          ? "The dot finds randint in random. Parentheses pass both arguments. Either boundary can be returned, including 6."
          : "The dot finds choice in random. Parentheses call this function with the list as its argument. Without a call there is no draw.",
      ],
      [
        line,
        "Select one possibility",
        die
          ? "Each whole number from 1 through 6 has the same chance."
          : "Each position gets an equal chance. Repeating a label gives that label more ways to win.",
      ],
      [
        line,
        "Return a value",
        "The call gives " +
          v +
          " back to the expression on the right. It hasn’t been saved under a name yet.",
      ],
      [
        line,
        "Store the result",
        "A variable is a name for a value. = assigns the right side to result. Remove result = and the next line cannot find this name.",
      ],
      [
        line + 1,
        "Show the result",
        "print reads result and displays its value. Quotes mark text in code and disappear here. Without print, the value stays stored but silent.",
      ],
    ],
  };
}
