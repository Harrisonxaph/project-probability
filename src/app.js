import { rescueLab } from "./rescue.js";
import { trackingLab } from "./tracking.js";
import { neuralLab } from "./neural.js";
import { confidenceLab } from "./confidence.js";
import { classificationLab } from "./classification.js";
import { networkLab } from "./networks.js";
import { evidenceLab } from "./evidence.js";
import { monteLab } from "./monte.js";
import { decisionLab } from "./decisions.js";
import { conditionLab } from "./conditions.js";
import { distributionLab } from "./distribution.js";
import { probabilityCalculator } from "./probability.js";
import { repetition } from "./repetition.js";
import { coin, die } from "./art.js";
import { trace, topics, levels, score, restore, choices } from "./model.js";
const $ = (id) => document.getElementById(id);
const dialog = document.querySelector("dialog"),
  body = document.querySelector("article");
const { rows, version } = await (await fetch("records.json")).json();
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const empty = () => ({ version: 1, lesson: 0, events: [] });
let playback;
let p = empty(),
  worker,
  timer,
  type = 0,
  fixed = null,
  custom = ["Mars", "Venus", "Earth"],
  run,
  index = 0,
  history = [],
  assisted = new Set();
try {
  if (localStorage.odds) p = restore(localStorage.odds);
} catch {
  alert("Local progress unavailable. Export your work before leaving.");
}
function save() {
  try {
    localStorage.odds = JSON.stringify(p);
  } catch {
    $("offline").textContent = "Storage full • Export progress";
  }
}
function log(i, kind, ok = true, note = "") {
  p.events.push({
    topic: typeof i === "string" ? i : topics[i],
    kind,
    ok,
    note,
    time: Date.now(),
  });
  save();
}
function pause() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = "▷ Play";
}
function stop() {
  clearInterval(playback);
  worker?.terminate();
  worker = null;
}
let cleanup;
function endActivity() {
  cleanup?.();
  cleanup = undefined;
}
function show(title, html) {
  endActivity();
  pause();
  stop();
  $("heading").textContent = title;
  body.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  $("heading").focus({ preventScroll: true });
  dialog.scrollTop = 0;
}
$("close").onclick = () => dialog.close();
dialog.onclose = () => {
  stop();
  endActivity();
};
function buttons(list) {
  for (const [label, fn] of list) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    body.append(b);
  }
}
function download(data, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const names = ["Coin", "Die", "Custom"],
  verbs = ["Flip coin", "Roll die", "Draw item"];
const items = () =>
  type === 0 ? ["Heads", "Tails"] : type === 1 ? [1, 2, 3, 4, 5, 6] : custom;
function start(t, seed = null) {
  pause();
  type = t;
  index = 0;
  const value =
    seed === null
      ? null
      : t === 2
        ? custom[Math.floor(Math.random() * custom.length)]
        : rows[seed][t];
  run = {
    type: t,
    seed,
    value,
    items: items(),
    ...trace(t, items(), t === 2 ? null : seed, value),
  };
  if (value !== null) {
    history.unshift({
      experiment: names[t],
      seed: t === 2 ? null : seed,
      mode: t === 2 ? "Math.random" : "CPython " + version,
      items: items(),
      value,
    });
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      $("object").animate(
        [
          { transform: "rotateX(0)" },
          { transform: "translateY(-18px) rotateX(360deg)" },
          { transform: "rotateX(720deg)" },
        ],
        460,
      );
  }
  $("flip").textContent = "↻  " + verbs[t];
  $("mode").textContent =
    t === 2
      ? "Illustration ⓘ"
      : seed === null
        ? "Python guide ⓘ"
        : "CPython replay ⓘ";
  Array.from($("tabs").children).forEach((b, i) => {
    b.className = i === t ? "on" : "";
    b.setAttribute("aria-pressed", i === t);
  });
  $("history").innerHTML =
    "<span>" +
    (history.length
      ? "Recent · " +
        history
          .slice(0, 3)
          .map((h) => esc(h.value))
          .join(" · ")
      : "No trials yet") +
    '</span><button id="records">History</button>';
  $("records").onclick = records;
  draw();
}
function sample() {
  start(
    type,
    type === 2 ? 0 : (fixed ?? Math.floor(Math.random() * rows.length)),
  );
}
function draw() {
  const { steps, lines, value, seed } = run;
  const [line, title, comment] = steps[index];
  const assigned = index >= steps.length - 2,
    printed = index === steps.length - 1;
  $("object").innerHTML =
    type === 0
      ? coin(value === "Tails")
      : type === 1
        ? die(value ?? 6)
        : esc(value ?? "?");
  $("outcome").textContent =
    value ?? ["Star = Heads", "Six faces", "Choose your labels"][type];
  $("code").innerHTML = lines
    .map(
      (s, i) =>
        '<div class="' +
        (line === i ? "active" : "") +
        '"><span>' +
        (i + 1) +
        "</span>" +
        esc(s).replace(
          /"(?:\\.|[^"\\])*"|\b(import|print|randint|choice|seed)\b/g,
          (x) =>
            x.startsWith('"') ? "<u>" + x + "</u>" : "<em>" + x + "</em>",
        ) +
        "</div>",
    )
    .join("");
  $("counter").textContent = "STEP " + (index + 1) + " / " + steps.length;
  $("title").textContent = title;
  $("comment").textContent = comment;
  $("state").textContent =
    "random • module (previously undefined)\nresult • " +
    (assigned
      ? JSON.stringify(value) +
        " (" +
        (type === 1 ? "int" : "str") +
        ", previously undefined)"
      : "not assigned") +
    (type === 2 ? "\nIllustrative display • " : "\nOutput • ") +
    (printed ? value : "nothing printed") +
    "\n\n" +
    steps
      .slice(0, index + 1)
      .map(([l, t], i) => i + 1 + ". Line " + (l + 1) + " · " + t)
      .join("\n");
  $("prev").disabled = !index;
  $("next").disabled = printed;
  if (printed) {
    pause();
    log(type === 1 ? 5 : 4, "Worked example");
  }
}
function next() {
  if (index === run.steps.length - 1) return;
  if (run.value === null && index === 0 && type !== 2) {
    const playing = timer;
    sample();
    index = 1;
    if (playing) play();
  } else if (run.value === null && index === 3) {
    const playing = timer;
    sample();
    index = 4;
    if (playing) play();
  } else index++;
  draw();
}
function play() {
  pause();
  $("play").textContent = "Ⅱ Pause";
  timer = setInterval(next, 2400 / parseFloat($("speed").value));
}
$("play").onclick = () => {
  if (timer) return pause();
  if (index === run.steps.length - 1) {
    index = 0;
    draw();
  }
  play();
};
$("speed").onchange = () => {
  if (timer) play();
};
$("next").onclick = () => {
  pause();
  next();
};
$("prev").onclick = () => {
  pause();
  index--;
  draw();
};
$("restart").onclick = () => {
  pause();
  index = 0;
  draw();
};
$("flip").onclick = sample;
Array.from($("tabs").children).forEach(
  (b, i) =>
    (b.onclick = () => {
      start(i);
      if (i === 2) options();
    }),
);
$("orbits").innerHTML = Array.from(
  { length: 24 },
  (_, i) =>
    '<i style="left:' +
    (((i * 43) % 111) - 5) +
    "%;top:" +
    (((i * 71) % 137) - 16) +
    "%;opacity:" +
    ((i % 4) + 1) / 4 +
    '"></i>',
).join("");
$("mode").onclick = () =>
  show(
    "What is running?",
    type === 2
      ? "Live browser draw with Math.random. The inspector illustrates equivalent Python operations. No Python output is recorded here."
      : "Before a draw this is an illustrative guide. Each draw replays an actual CPython " +
          version +
          " run. The browser picks one of 1,024 recorded seeds unless you set one. Each recording starts fresh. The explanations break one line into smaller operations. This finite bank may differ from ideal odds. Open Python Workshop for live local Python.",
  );
function options() {
  show(
    "Experiment settings",
    type === 2
      ? '<label>Comma-separated choices<input id="labels"></label>Repeat a label to give it more chances. Browser draws are unseeded.'
      : '<label>Recording seed · 0 to 1023<input id="seed" type="number" min="0" max="1023" placeholder="Random each time"></label>A seed sets the generator’s starting state. Reusing it with the same instructions and runtime repeats the result. Leave blank to pick a recording at random.',
  );
  if (type === 2) $("labels").value = custom.join(", ");
  else $("seed").value = fixed ?? "";
  buttons([
    [
      "Apply and draw",
      () => {
        try {
          if (type === 2) custom = choices($("labels").value);
          else {
            const el = $("seed");
            if (!el.checkValidity()) return el.reportValidity();
            fixed = el.value === "" ? null : Number(el.value);
          }
          dialog.close();
          sample();
        } catch (e) {
          alert(e.message);
        }
      },
    ],
    [
      "Reset experiment",
      () => {
        fixed = null;
        custom = ["Mars", "Venus", "Earth"];
        history = [];
        dialog.close();
        start(type);
      },
    ],
  ]);
}
$("options").onclick = options;
function records() {
  show("Session history", "Latest first. Compare trials or replay one.\n");
  buttons([["Export trials", () => download(history, "odds-trials")]]);
  for (const h of history.slice(0, 50))
    buttons([
      [
        h.experiment +
          " · " +
          h.value +
          " · " +
          (h.seed === null ? "Browser" : h.seed),
        () => {
          dialog.close();
          if (h.seed !== null) start(names.indexOf(h.experiment), h.seed);
          else {
            custom = h.items;
            start(2);
            run = {
              ...run,
              value: h.value,
              ...trace(2, custom, null, h.value),
            };
            draw();
          }
        },
      ],
    ]);
}
$("math").onclick = () => {
  const slots = items();
  const target = run.value ?? slots[0];
  log("Observed proportions", "Viewed");
  probabilityCalculator({
    show,
    body,
    buttons,
    log,
    work,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    initial: {
      numerator: slots.filter((slot) => slot === target).length,
      denominator: slots.length,
    },
    context: `Starting example · ${target} matches ${slots.filter((slot) => slot === target).length} of ${slots.length} slots in the current experiment.`,
  });
};
start(0);
const lessons = [
  [
    "A hidden coin",
    "Cover a coin with your hand. You know what could appear, even before you know what did appear.",
    'result = "Heads"',
    "Read right to left on this line. The equals sign gives the value on the right a name on the left. Change Heads to Tails and result now refers to Tails. This assignment alone never flips anything.",
  ],
  [
    "Name or text?",
    "A scoreboard needs words as well as numbers.",
    'print("Heads")',
    "Quotes make Heads a string (str), a piece of text. Without quotes Python looks for a name called Heads. Parentheses give print the text to display. Try printing result after the first lesson’s line.",
  ],
  [
    "Borrow a toolbox",
    "A referee needs a way to pick a side. Python comes with tools for sampling.",
    "import random",
    "import loads a module and gives you its name. The random module uses a recipe to make choices that appear unpredictable. Importing alone makes no choice.",
  ],
  [
    "Pack a bag",
    "Put two labelled slips in a bag.",
    'sides = ["Heads", "Tails"]',
    "The brackets hold a list, an ordered collection. The comma separates entries. Each position gets one chance. Remove Tails and Heads is certain. Open Custom and try two Heads and one Tails.",
  ],
  [
    "Make a draw",
    "Pick one slip without looking.",
    "result = random.choice(sides)",
    "Use the import and list first. A function is a reusable instruction. Its parameter is a place for input. The argument sides fills that place. The dot finds choice inside random. The parentheses call it. Its return value goes into result. Flip a coin and step through the inspector.",
  ],
  [
    "Roll a die",
    "A die has six possible numbers instead of two labels.",
    "result = random.randint(1, 6)",
    "Import random first. The two arguments are the smallest and largest integers allowed. Both count. No quotes means whole numbers, not text. Roll the die and inspect the return value.",
  ],
  [
    "Count the chances",
    "One face out of six shows a six. Divide one by six to find its share.",
    "probability = 1 / 6",
    "P(six) means the chance of six. P(six) = 1/6, about 0.1667 or 16.67%. Python uses / for division. This assumes equal chances. Actual counts can vary. Predict the chance of Heads for a fair coin before checking the maths.",
  ],
  [
    "Repeat a draw",
    "Imagine starting a shuffle from the same deck and following the same recipe.",
    "random.seed(42)",
    "Import random first. A seed restarts a deterministic recipe. This is pseudorandomness. A physical toss depends on real forces and is hard to predict. Set seed 42 and draw twice. Matching seeds across different tools need not give matching results.",
  ],
  [
    "Test a robot",
    "A robot engineer can sample a route from a list to test navigation.",
    'route = random.choice(["East", "West"])',
    "After importing random, store the selected text in route. A fixed seed can help reproduce a failure. Sampling test cases is engineering support for AI. No model learns from this call. Try the workshop without looking back.",
  ],
];
function path(i = p.lesson) {
  p.lesson = i;
  log(i, "Viewed");
  const [name, a, b, c] = lessons[i];
  show(
    i + 1 + " / 9 · " + name,
    a + "\n\n<code>" + b + "</code>\n\n" + c + "\n\n",
  );
  buttons([
    [
      "Try in Python",
      () =>
        work(
          3,
          (i === 1
            ? lessons[0][2] + "\n"
            : i >= 4 && i !== 6
              ? "import random\n"
              : "") +
            (i === 4 ? lessons[3][2] + "\n" : "") +
            b +
            (i === 7 ? "\nresult = random.randint(1, 6)" : "") +
            (i === 1 || i === 2
              ? ""
              : "\nprint(" +
                (i === 8
                  ? "route"
                  : i === 6
                    ? "probability"
                    : i === 3
                      ? "sides"
                      : "result") +
                ")"),
        ),
    ],
    [
      "Experiment",
      () => {
        dialog.close();
        start(i === 5 ? 1 : 0);
        if (i === 7) options();
      },
    ],
    ["Predict", predict],
  ]);
  if (i) buttons([["← Back", () => path(i - 1)]]);
  buttons([
    [
      i === 8 ? "Practice →" : "Next lesson →",
      () => (i === 8 ? work() : path(i + 1)),
    ],
  ]);
}
function predict() {
  show(
    "Predict before flipping",
    "A fair coin has two equal sides. After three tails, what is the chance of Heads on the next independent toss? Explain your choice by selecting a reason.\n",
  );
  buttons(
    [
      "100% because Heads is due",
      "50% because the coin has no memory",
      "0% because the streak must continue",
    ].map((s, i) => [
      s,
      () => {
        log(6, "Multiple choice", i === 1, s);
        show(
          "Check your reasoning",
          (i === 1
            ? "Exactly. "
            : "The past tosses do not change this coin. ") +
            "One of two equally likely sides is Heads. 1 / 2 = 0.5 or 50%. Either outcome can still appear.\n",
        );
        buttons([
          ["Retry", predict],
          ["Return to lesson", () => path()],
        ]);
      },
    ]),
  );
}
function repeated() {
  repetition({
    show,
    body,
    buttons,
    log,
    download,
    work,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.repeatLesson ?? 0,
    remember: (stage) => {
      p.repeatLesson = stage;
      save();
    },
  });
}
$("repeated").onclick = repeated;
function distributions() {
  distributionLab({
    show,
    body,
    buttons,
    log,
    work,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.distributionLesson ?? 0,
    remember: (stage) => {
      p.distributionLesson = stage;
      save();
    },
  });
}
$("distribution").onclick = distributions;
function conditions() {
  conditionLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.conditionLesson ?? 0,
    remember: (stage) => {
      p.conditionLesson = stage;
      save();
    },
  });
}
$("conditions").onclick = conditions;
function decisions() {
  decisionLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.decisionLesson ?? 0,
    remember: (stage) => {
      p.decisionLesson = stage;
      save();
    },
  });
}
$("decisions").onclick = decisions;
function monteCarlo() {
  monteLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.monteLesson ?? 0,
    remember: (stage) => {
      p.monteLesson = stage;
      save();
    },
  });
}
$("monte").onclick = monteCarlo;
function evidence() {
  evidenceLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.evidenceLesson ?? 0,
    remember: (stage) => {
      p.evidenceLesson = stage;
      save();
    },
  });
}
$("evidence").onclick = evidence;
function networks() {
  networkLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.networkLesson ?? 0,
    remember: (stage) => {
      p.networkLesson = stage;
      save();
    },
  });
}
$("networks").onclick = networks;
function classifiers() {
  classificationLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.classificationLesson ?? 0,
    remember: (stage) => {
      p.classificationLesson = stage;
      save();
    },
  });
}
$("classifiers").onclick = classifiers;
function confidence() {
  confidenceLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.confidenceLesson ?? 0,
    remember: (stage) => {
      p.confidenceLesson = stage;
      save();
    },
  });
}
$("confidence").onclick = confidence;
function neural() {
  neuralLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.neuralLesson ?? 0,
    remember: (stage) => {
      p.neuralLesson = stage;
      save();
    },
  });
}
$("neural").onclick = neural;
function tracking() {
  trackingLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.trackingLesson ?? 0,
    remember: (stage) => {
      p.trackingLesson = stage;
      save();
    },
  });
}
$("tracking").onclick = tracking;
function rescue() {
  rescueLab({
    show,
    body,
    buttons,
    log,
    work,
    download,
    onCleanup: (fn) => {
      cleanup = fn;
    },
    resume: p.rescueLesson ?? 0,
    remember: (stage) => {
      p.rescueLesson = stage;
      save();
    },
    qualified: () => ({
      math: p.events.some(
        (e) =>
          e.topic === "Rescue qualification mathematics" &&
          e.kind === "Calculation" &&
          e.ok,
      ),
      ai: p.events.some(
        (e) =>
          e.topic === "Rescue qualification reasoning" &&
          e.kind === "Prediction reasoning" &&
          e.ok,
      ),
      python: p.events.some(
        (e) =>
          e.topic === "Rescue implementation" &&
          e.kind === "Independent coding" &&
          e.ok,
      ),
    }),
  });
}
$("rescue").onclick = rescue;
function aiLaboratory() {
  show(
    "AI Engineering Laboratory",
    "<p>Choose an experiment and inspect the Python, assumptions and evaluation behind its decisions.</p>",
  );
  buttons([
    ["Probabilistic Machine Learning", classifiers],
    ["AI Confidence Laboratory", confidence],
    ["Neural Network Probabilities", neural],
    ["Tracking Under Uncertainty", tracking],
    ["Search and Rescue", rescue],
  ]);
}
$("lesson").onclick = () => path();
$("guide").onclick = () => path(0);
$("lab").onclick = () => path();
function work(
  task = 0,
  source = task === 0
    ? 'import random\ncolor = random.choice(["Red" "Blue"])\nprint(color)'
    : task === 4
      ? 'heads = 0\nfor result in flips:\n    if result == "Heads":\n        heads += 1\n    print(heads)'
      : task === 7
        ? "probability = total / matches\nprint(probability)"
        : task === 9
          ? "counts = {}\nfor time in times:\n    counts[time] = counts.get(time, 1) + 1\nprint(counts)"
          : task === 11
            ? 'if first == "Red":\n    if second == "Red":\n        print("Two red")\n    else:\n        print("First blue")\nelse:\n    print("First red only")'
            : task === 13
              ? "def expected_fuel(storm_chance, clear, storm):\n    clear_chance = 1 - storm_chance\n    print(clear_chance * clear + storm_chance * storm)"
              : task === 15
                ? 'over = 0\nfor fuel in costs:\n    if fuel >= budget:\n        over += 1\nif len(costs) == 0:\n    print("No trials")\nelse:\n    print(over / len(costs))'
                : task === 17
                  ? "def posterior(prior, sensitivity, false_positive):\n    fault_weight = prior * sensitivity\n    healthy_weight = (1 - prior) * false_positive\n    evidence = fault_weight + healthy_weight\n    if evidence == 0:\n        return None\n    return fault_weight / sensitivity"
                  : task === 19
                    ? "likelihood = table[signal][parent]\nprint(prior * likelihood)"
                    : task === 21
                      ? "fault_score = probabilities[1]\nprint(fault_score >= threshold)"
                      : task === 23
                        ? "def squared_error(p, y):\n    return p - y"
                        : task === 25
                          ? "def first_probability(first, second):\n    left = exp(first)\n    right = exp(second)\n    return left / (left + right)"
                          : task === 27
                            ? "def measurement_weight(predicted, likelihood):\n    return predicted + likelihood"
                            : "",
) {
  const tasks = [
    "Repair",
    "Implement",
    "Transfer",
    "Free practice",
    "Repair tally",
    "Write tally",
    "Count warnings",
    "Repair ratio",
    "Route completion",
    "Repair frequency table",
    "Tally football scores",
    "Repair nested branches",
    "Classify sensor checks",
    "Repair expected fuel",
    "Estimate robot travel time",
    "Repair journey estimate",
    "Estimate late deliveries",
    "Repair Bayesian update",
    "Update a robot obstacle estimate",
    "Repair a conditional table lookup",
    "Compute a robot route joint probability",
    "Repair probability column lookup",
    "Flag late robot deliveries",
    "Repair Brier contribution",
    "Score two delivery forecasts",
    "Repair softmax overflow",
    "Choose a drone action by temperature",
    "Repair tracking measurement weight",
    "Normalize a rover position weight",
    "Implement sector selection",
    "Transfer a negative search update",
  ];
  show(
    "Python Workshop",
    "Local CPython via Pyodide · optional download on first run (~14 MB). Code stays here. Practice supports the lesson syntax only.\n",
  );
  buttons(tasks.map((s, i) => [s, () => work(i)]));
  body.insertAdjacentHTML(
    "beforeend",
    "<h3>" +
      tasks[task] +
      "</h3>" +
      [
        "Repair the list so Red and Blue are separate choices. Store one draw and print it.",
        "From memory, import the tool, select once from Heads and Tails, store the answer and print it.",
        "A botanist needs one random tree from Oak, Ash and Elm. Write the whole program. Store and print one choice.",
        "Try import random, assignments, lists, choice, randint, seed and print. Each run starts at seed 0.",
        "Python already has a list called flips. In for result in flips, result takes each string from that list in order. Repair the indentation so print runs once at the end.",
        "Python provides flips. Use a loop and a counter to count Heads. Print the final tally once, even if flips is empty.",
        'A test robot provides readings, a list of strings such as "OK" and "WARN". Count the WARN entries and print one total. Each warning is a test observation.',
        "Python provides matches and total. Repair the order of division so it prints the matching share once.",
        "Python provides completed and attempted, the counts of robot routes. Write a program that prints the observed completion share as a decimal. The tests all have at least one attempt.",
        "Python provides times, a list of whole travel times. This frequency table counts each new value one time too many. Repair it so it prints one dictionary.",
        "Python provides goals, a list of goals scored per match. Write a loop that counts how many matches had each score. Print one dictionary. For zero matches, print an empty dictionary.",
        'Python provides first and second as colour strings. The branches are nested correctly, but two messages are in the wrong branches. Print "Two red" for two Reds, "First red only" for Red then Blue, and "First blue" when the first ball is Blue.',
        'Python provides warning and fault as Boolean values. Print "True warning" if both are True, "False alarm" if warning alone is True, "Missed fault" if fault alone is True, or "Clear" if both are False. Print exactly one label.',
        "The function prints a number, but the mission planner needs it back as a value. Fix expected_fuel(storm_chance, clear, storm) so it returns the weighted fuel estimate.",
        "A delivery robot can take a short time when its path is clear or a longer time when traffic blocks it. Define expected_time(blocked_chance, clear, blocked) and return the weighted travel time. Use the three named parameters in that order.",
        'Python supplies costs and budget. The estimator counts journeys at the budget as over budget. Repair the comparison. Print the over-budget proportion or "No trials" for an empty list.',
        'Python supplies delays and limit for simulated robot deliveries. Write a loop that counts delays strictly greater than limit and prints the sampled proportion. For an empty list print "No trials". len(delays) returns the number of recorded delays.',
        "Repair posterior(prior, sensitivity, false_positive). This function normalizes by sensitivity instead of the total probability of a warning. Return the updated probability, or None if warnings are impossible. None is Python’s value for an absent result.",
        "A delivery robot receives a signal about a possible obstacle. Define obstacle_posterior(prior, signal_if_blocked, signal_if_clear). Return the probability the path is blocked after a signal, or None if the signal is impossible. The inputs are shares from zero to one.",
        "Python supplies table, a nested dictionary, plus parent, signal and prior. The lookup is backwards. Read the parent row first, then the signal state. Print prior × the resulting likelihood.",
        "Python supplies cpt, a nested table where cpt[blocked][signal] is the chance of a signal state given the robot path state. The variables blocked and signal are Boolean. prior is the probability of the supplied path state. Print their joint probability by finding the appropriate row and multiplying the two factors.",
        "Python supplies classes, probabilities and threshold. The starter assumes Fault always uses column 1. Find Fault in classes first, then print True when its probability meets or exceeds the threshold, otherwise False.",
        "Python supplies the classes Late and On time in varying order, a matching list of probabilities, and a threshold. Print the Boolean decision to flag a late delivery. Equality qualifies. Use the label to find the right position.",
        "Repair squared_error(p, y). The starter returns the signed difference. Return the squared difference between the fault forecast p and the verified binary outcome y.",
        "Two robot deliveries have late forecasts p_first and p_second and actual binary outcomes y_first and y_second. Define two_trial_brier(p_first, y_first, p_second, y_second). Return the mean of their two squared probability errors.",
        "Repair first_probability(first, second). The starter exponentiates raw scores and can overflow. Subtract the larger score from both first, then return the normalized weight of the first token. Python supplies exp and max.",
        "Two drone actions have raw scores first and second. Define action_probability(first, second, temperature). Divide both scores by temperature, stabilize the exponentials, and return the first action’s softmax probability. Python supplies exp and max. Temperature is positive.",
        "Repair measurement_weight(predicted, likelihood). A cell’s measurement weight is its predicted probability multiplied by the reading likelihood.",
        "Define cell_probability(weight, total). Return a rover cell’s share of the total measurement weight. Return None if the total is zero and the measurement cannot be normalized.",
        "Define choose_sector(weights). Return the index of the largest probability. For ties return the earliest index. Return None if the list is empty. You can scan the indices or find the maximum and then its first position.",
        "A field robot found no target in a surveyed zone. Define remaining_share(weight, searched). weight is the old mass of another zone, and searched is the removed mass. Return the updated probability for the other zone, or None if searched was 1.",
      ][task] +
      '<textarea aria-label="Python code" spellcheck="false" autocapitalize="off" autocorrect="off" rows="6" maxlength="800"></textarea><div role="status" id="report"></div>',
  );
  const editor = body.querySelector("textarea");
  editor.value = source;
  const report = $("report");
  buttons([
    [
      "Run Python",
      () => {
        stop();
        body.querySelector("#frames")?.remove();
        const w = (worker = new Worker("worker.js"));
        report.textContent = "Loading Python locally…";
        const finish = (msg) => {
          if (worker === w) {
            stop();
            report.textContent = msg;
          }
        };
        w.onerror = () =>
          finish("Python failed to load. Check your connection.");
        setTimeout(
          () =>
            finish("Stopped after 45 seconds. Retry or shorten your example."),
          45000,
        );
        w.onmessage = ({ data: [out, ok, err, frames] }) => {
          if (worker !== w) return;
          const helped = assisted.has(task);
          if (task !== 3 && !err.startsWith("Runtime unavailable"))
            log(
              [
                3,
                4,
                4,
                4,
                "Loops and counters",
                "Loops and counters",
                "Loops and counters",
                "Division",
                "Division",
                "Frequency tables",
                "Frequency tables",
                "Nested conditions",
                "Boolean logic",
                "Function definitions",
                "Function definitions",
                "Simulation implementation",
                "Simulation implementation",
                "Bayesian implementation",
                "Bayesian implementation",
                "Network implementation",
                "Network implementation",
                "Classifier implementation",
                "Classifier implementation",
                "Calibration implementation",
                "Calibration implementation",
                "Neural probability implementation",
                "Neural probability implementation",
                "Tracking implementation",
                "Tracking implementation",
                "Rescue implementation",
                "Rescue transfer",
              ][task],
              helped
                ? "Assisted coding"
                : [
                    "Debugging",
                    "Independent coding",
                    "Transfer",
                    "Assisted coding",
                    "Debugging",
                    "Independent coding",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Debugging",
                    "Transfer",
                    "Independent coding",
                    "Transfer",
                  ][task],
              ok,
              err,
            );
          finish(
            ((task >= 13 && task < 15) ||
            (task >= 17 && task < 19) ||
            task >= 23
              ? "Return · "
              : "Output · ") +
              (out || "(none)") +
              "\n" +
              (ok
                ? task === 3
                  ? "Ran locally."
                  : (task >= 29
                      ? "Passed five rescue checks."
                      : task >= 27
                        ? "Passed five tracking checks."
                        : task >= 25
                          ? "Passed five softmax checks."
                          : task >= 23
                            ? "Passed five Brier checks."
                            : task >= 21
                              ? "Passed four classifier checks."
                              : task >= 19
                                ? "Passed four network checks."
                                : task >= 17
                                  ? "Passed five evidence checks."
                                  : task >= 15
                                    ? "Passed five estimate checks."
                                    : task >= 13
                                      ? "Passed five function checks."
                                      : task >= 11
                                        ? "Passed four branch checks."
                                        : task >= 9
                                          ? "Passed four frequency checks."
                                          : task >= 7
                                            ? "Passed four ratio checks."
                                            : task >= 4
                                              ? "Passed five input cases."
                                              : "Passed 12 seeded checks.") +
                    (helped ? " Assisted practice." : "")
                : err +
                  (task >= 29
                    ? "\nFor [0.2, 0.6, 0.2], the largest mass is at index 1. After removing mass 0.2, normalize by the remaining 0.8."
                    : task >= 27
                      ? "\nA predicted mass of 0.5 and likelihood 0.25 yield weight 0.125."
                      : task >= 25
                        ? "\nFor equal scores, subtracting the common maximum gives two weights of one. Each probability is one half."
                        : task >= 23
                          ? "\nA forecast of 0.5 for a fault has error (0.5 − 1)² = 0.25."
                          : task >= 21
                            ? "\nFor classes [Fault, Healthy], the Fault score is at index 0."
                            : task >= 19
                              ? "\nRead the outer key first. With prior 0.1 and row probability 0.8, the product is 0.08."
                              : task >= 17
                                ? "\nIf the two weighted branches are 0.1 and 0.3, the posterior is 0.1 / 0.4 = 0.25."
                                : task >= 15
                                  ? "\nWith costs [2, 4] and budget 2, only 4 is over. The estimate is 1 / 2."
                                  : task >= 13
                                    ? "\nFor a 50% chance of each cost, 0.5 × 2 + 0.5 × 4 returns 3."
                                    : task >= 11
                                      ? "\nRead the outer condition first. Follow only the selected branch, then check its inner condition."
                                      : task >= 9
                                        ? "\nFor [2, 2], start from zero and count both observations to get {2: 2}."
                                        : task >= 7
                                          ? "\nOne completed route out of two gives 1 / 2 = 0.5."
                                          : task >= 4
                                            ? "\nFor a single Tails, the counter remains zero and print displays 0 once."
                                            : '\nSmaller example · ["A", "B"] holds two separate strings. Edit and retry.')),
          );
          if (frames?.length) inspectFrames(frames);
        };
        w.postMessage({ source: editor.value, task });
      },
    ],
    [
      "Stop",
      () => {
        stop();
        report.textContent = "Stopped";
      },
    ],
    [
      "Hint",
      () => {
        assisted.add(task);
        report.textContent =
          task >= 29
            ? "For selection, compare positions from left to right and replace the best only for a strictly larger value. For a miss, divide by the surviving mass when positive."
            : task >= 27
              ? "Multiply for a joint weight. To normalize, divide by the total only when it is positive."
              : task >= 25
                ? "Subtract max of the two scaled scores before calling exp. Divide the first weight by the sum of both weights."
                : task >= 23
                  ? "Subtract the actual label, square the difference with ** 2, and average the two terms when there are two forecasts."
                  : task >= 21
                    ? "Use classes.index with the target label. Use that position in probabilities and compare the result with >= threshold."
                    : task >= 19
                      ? "Look up the row for the given parent, then look up the child state inside that row. Multiply that number by prior."
                      : task >= 17
                        ? "Multiply prior by its signal likelihood. Multiply 1 − prior by its likelihood. Divide the first term by their sum, or return None for a zero sum."
                        : task >= 15
                          ? "Use > for a strict comparison. Divide the count by len of the list only when it has entries."
                          : task >= 13
                            ? "Give the clear outcome the remaining share. Add both weighted costs, then use return so the caller gets the number."
                            : task >= 11
                              ? "Follow one path for each Boolean pair. Align each else with the if it belongs to."
                              : task >= 9
                                ? "Start with an empty dictionary. The get method should return zero for a new key."
                                : task >= 7
                                  ? "Divide the matching count by the total count, then print the result."
                                  : task >= 4
                                    ? "Start at zero. Each match adds one. Remove all leading spaces from the final print line."
                                    : "Import first. Separate quoted strings with commas inside square brackets. Call random.choice with that list, then print the name you assigned.";
      },
    ],
    ["Lessons", () => path()],
  ]);
}
$("work").onclick = () => work();
function progress() {
  show(
    "Learning progress",
    "Saved on this device · lesson " +
      (p.lesson + 1) +
      " of 9\n0 unfamiliar · 1 recognition · 2 understanding · 3 prediction · 4 application · 5 diagnosis · 6 independent coding · 7 transfer\n" +
      topics
        .map(
          (t, i) =>
            (i === 0
              ? "\n<b>Python</b>\n"
              : i === 6
                ? "\n<b>Mathematics</b>\n"
                : i === 7
                  ? "\n<b>AI engineering</b>\n"
                  : i === 9
                    ? "\n<b>Python practice</b>\n"
                    : i === 11
                      ? "\n<b>Mathematics practice</b>\n"
                      : i === 12
                        ? "\n<b>Python and data</b>\n"
                        : i === 15
                          ? "\n<b>Distribution mathematics</b>\n"
                          : i === 23
                            ? "\n<b>Python conditions</b>\n"
                            : i === 25
                              ? "\n<b>Conditional probability and dependence</b>\n"
                              : i === 29
                                ? "\n<b>Python functions</b>\n"
                                : i === 30
                                  ? "\n<b>Decision mathematics</b>\n"
                                  : i === 33
                                    ? "\n<b>AI decision engineering</b>\n"
                                    : i === 34
                                      ? "\n<b>Simulation engineering</b>\n"
                                      : i === 36
                                        ? "\n<b>Estimation mathematics</b>\n"
                                        : i === 38
                                          ? "\n<b>Python simulation</b>\n"
                                          : i === 41
                                            ? "\n<b>Bayesian mathematics</b>\n"
                                            : i === 45
                                              ? "\n<b>AI evidence reasoning</b>\n"
                                              : i === 46
                                                ? "\n<b>Python evidence updates</b>\n"
                                                : i === 47
                                                  ? "\n<b>Python network data</b>\n"
                                                  : i === 48
                                                    ? "\n<b>Probabilistic networks</b>\n"
                                                    : i === 53
                                                      ? "\n<b>Python network implementation</b>\n"
                                                      : i === 54
                                                        ? "\n<b>AI classification</b>\n"
                                                        : i === 60
                                                          ? "\n<b>Python classifiers</b>\n"
                                                          : i === 61
                                                            ? "\n<b>Calibration mathematics</b>\n"
                                                            : i === 65
                                                              ? "\n<b>AI evaluation</b>\n"
                                                              : i === 67
                                                                ? "\n<b>Python calibration</b>\n"
                                                                : i === 68
                                                                  ? "\n<b>Neural probabilities</b>\n"
                                                                  : i === 75
                                                                    ? "\n<b>Python neural probability</b>\n"
                                                                    : i === 76
                                                                      ? "\n<b>Tracking mathematics</b>\n"
                                                                      : i === 80
                                                                        ? "\n<b>AI state estimation</b>\n"
                                                                        : i ===
                                                                            82
                                                                          ? "\n<b>Python tracking</b>\n"
                                                                          : "") +
            t +
            " · " +
            score(p.events, t) +
            "/7",
        )
        .join("\n") +
      "\n<details><summary>Evidence log</summary>" +
      p.events
        .slice()
        .reverse()
        .map((e) =>
          esc(
            new Date(e.time).toLocaleString() +
              " · " +
              e.topic +
              " · " +
              e.kind +
              (e.ok ? "" : " · retry") +
              " " +
              e.note,
          ),
        )
        .join("\n") +
      "</details>",
  );
  buttons([
    ["Resume", () => path()],
    ...(p.rescueLesson === undefined
      ? []
      : [["Resume Search and Rescue", rescue]]),
    ...(p.trackingLesson === undefined ? [] : [["Resume tracking", tracking]]),
    ...(p.neuralLesson === undefined
      ? []
      : [["Resume neural probabilities", neural]]),
    ...(p.confidenceLesson === undefined
      ? []
      : [["Resume AI confidence", confidence]]),
    ...(p.classificationLesson === undefined
      ? []
      : [["Resume probabilistic classification", classifiers]]),
    ...(p.networkLesson === undefined
      ? []
      : [["Resume Bayesian Networks", networks]]),
    ...(p.evidenceLesson === undefined
      ? []
      : [["Resume Bayesian evidence", evidence]]),
    ...(p.monteLesson === undefined
      ? []
      : [["Resume Monte Carlo", monteCarlo]]),
    ...(p.decisionLesson === undefined
      ? []
      : [["Resume the Decision Laboratory", decisions]]),
    ...(p.conditionLesson === undefined
      ? []
      : [["Resume conditional probability", conditions]]),
    ...(p.distributionLesson === undefined
      ? []
      : [["Resume distribution lessons", distributions]]),
    ...(p.repeatLesson === undefined
      ? []
      : [["Resume repeated experiments", repeated]]),
    ["Export JSON", () => download(p, "odds-progress")],
    ["Import JSON", () => $("file").click()],
    [
      "Reset progress",
      () => {
        if (confirm("Erase local learning evidence?")) {
          p = empty();
          save();
          progress();
        }
      },
    ],
  ]);
  body.insertAdjacentHTML(
    "beforeend",
    '<input hidden style="display:none" id="file" type="file" accept=".json">',
  );
  $("file").onchange = async (e) => {
    try {
      const data = restore(await e.target.files[0].text());
      if (confirm("Replace local progress?")) {
        p = data;
        save();
        progress();
      }
    } catch {
      alert("Invalid progress file. Saved progress unchanged.");
    }
  };
}
$("progress").onclick = progress;
$("menu").onclick = () => {
  show("Project Odds", "The Probability and AI Engineering Laboratory\n");
  buttons([
    ["Start here", () => path(0)],
    ["Experiment Laboratory", () => dialog.close()],
    ["Repeated experiments", repeated],
    ["Distribution Laboratory", distributions],
    ["Conditional Probability", conditions],
    ["Decision Laboratory", decisions],
    ["Monte Carlo Laboratory", monteCarlo],
    ["Bayesian Evidence Laboratory", evidence],
    ["Bayesian Networks", networks],
    ["Probabilistic Machine Learning", classifiers],
    ["AI Confidence Laboratory", confidence],
    ["Neural Network Probabilities", neural],
    ["Tracking Under Uncertainty", tracking],
    ["Python Workshop", () => work()],
    ["Mathematics Workshop", $("math").onclick],
    ["Engineering Challenges", () => work(1)],
    [
      "Knowledge Library",
      () => {
        show("Knowledge Library", "");
        buttons([
          ...topics.slice(0, 9).map((s, i) => [s, () => path(i)]),
          ["Loops and counters", repeated],
          ["Probability Calculator", $("math").onclick],
          ["Distribution Laboratory", distributions],
          ["Conditional Probability", conditions],
          ["Decision Laboratory", decisions],
          ["Monte Carlo Laboratory", monteCarlo],
          ["Bayesian Evidence Laboratory", evidence],
          ["Bayesian Networks", networks],
          ["Probabilistic Machine Learning", classifiers],
          ["AI Confidence Laboratory", confidence],
          ["Neural Network Probabilities", neural],
          ["Tracking Under Uncertainty", tracking],
        ]);
      },
    ],
    ["Learning Progress", progress],
    ["Settings", options],
    ["AI Engineering Laboratory", aiLaboratory],
    ["Search and Rescue", rescue],
    [
      "Mission preview",
      () => {
        show(
          "Preview the rescue mission",
          "<p>Follow a missing probe using uncertain readings and a limited supply of scan credits. The Tracking Under Uncertainty lessons introduce the map before the independent mission.</p>",
        );
        buttons([
          ["Learn tracking first", tracking],
          ["Open the mission briefing", rescue],
        ]);
      },
    ],
  ]);
};
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      const setReady = () => {
        $("offline").textContent = "Core available offline";
      };
      if (navigator.serviceWorker.controller) setReady();
      else
        navigator.serviceWorker.addEventListener("controllerchange", setReady, {
          once: true,
        });
    })
    .catch(() => ($("offline").textContent = "Offline cache unavailable"));
function inspectFrames(frames) {
  body.insertAdjacentHTML(
    "beforeend",
    '<div id="frames"><h3>Local run · seed 0</h3><div id="frame"></div><button id="first">Restart</button><button id="back">Previous</button><button id="auto">Play</button><button id="forward">Next</button><select id="rate" aria-label="Replay speed"><option>1×</option><option>2×</option><option>0.5×</option></select></div>',
  );
  let j = 0;
  const halt = () => {
    clearInterval(playback);
    playback = null;
    $("auto").textContent = "Play";
  };
  function render() {
    const [line, src, before, after, out] = frames[j];
    const note = src.startsWith("import ")
      ? "Make the module available."
      : src.startsWith("print(")
        ? "Display the argument."
        : src.includes("=")
          ? "Evaluate the right side first. Store its value under the name on the left."
          : "Evaluate this expression.";
    $("frame").innerHTML =
      "Line " +
      line +
      " · <code>" +
      esc(src) +
      "</code>\n" +
      note +
      "\n" +
      Object.entries(after)
        .map(([k, v]) =>
          esc(k + " · " + (before[k] ?? "undefined") + " → " + v),
        )
        .join("\n") +
      "\nOutput · " +
      esc(out || "(none)");
    $("back").disabled = j === 0;
    $("forward").disabled = j === frames.length - 1;
    if ($("forward").disabled) halt();
  }
  $("first").onclick = () => {
    halt();
    j = 0;
    render();
  };
  $("back").onclick = () => {
    halt();
    j--;
    render();
  };
  $("forward").onclick = () => {
    halt();
    j++;
    render();
  };
  $("auto").onclick = () => {
    if (playback) return halt();
    if (j === frames.length - 1) {
      j = 0;
      render();
    }
    if (frames.length === 1) return;
    $("auto").textContent = "Pause";
    playback = setInterval(
      () => {
        j++;
        render();
      },
      2000 / parseFloat($("rate").value),
    );
  };
  $("rate").onchange = () => {
    if (playback) {
      halt();
      $("auto").click();
    }
  };
  halt();
  render();
}
