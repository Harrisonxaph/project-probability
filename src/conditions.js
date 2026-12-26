import { conditionLessons } from "./condition-lessons.js";
import { contingency, drawTree, paths } from "./condition-model.js";

const history = [];

const topics = [
  "Boolean logic",
  "Nested conditions",
  "Dependence",
  "Joint probability",
  "Conditional probability",
  "Independence",
];
const percentage = (n, d) => ((100 * n) / d).toFixed(2) + "%";
const ratio = (n, d) =>
  d ? `${n} / ${d} ≈ ${percentage(n, d)}` : "undefined · given group is empty";

function table(cells, labels, caption) {
  const [ab, aOnly, bOnly, neither] = cells;
  const { a, b, total } = contingency(cells);
  return `<table class="prob-table"><caption>${caption}</caption>
    <thead><tr><th scope="col">Group</th><th scope="col">${labels[2]}</th><th scope="col">${labels[3]}</th><th scope="col">Total</th></tr></thead>
    <tbody><tr><th scope="row">${labels[0]}</th><td>${ab}</td><td>${aOnly}</td><td>${a}</td></tr>
    <tr><th scope="row">${labels[1]}</th><td>${bOnly}</td><td>${neither}</td><td>${total - a}</td></tr>
    <tr><th scope="row">Total</th><td>${b}</td><td>${total - b}</td><td>${total}</td></tr></tbody></table>`;
}

function directions(counts, a, b, observed = false) {
  const conditional = observed ? "Observed share" : "Probability";
  return `<dl class="condition-results">
    <dt>${conditional} of ${b} given ${a}</dt><dd>${ratio(counts.both, counts.a)}</dd>
    <dt>${conditional} of ${a} given ${b}</dt><dd>${ratio(counts.both, counts.b)}</dd></dl>
    <p>${
      counts.independent === null
        ? "There is no joint distribution for an empty table."
        : observed
          ? counts.independent
            ? "These observed proportions satisfy the product rule."
            : "These observed proportions differ from the independence product rule."
          : counts.independent
            ? "Independent in this model. The joint probability equals the product of the marginal probabilities."
            : "Dependent in this model. The joint probability differs from the product of the marginal probabilities."
    }</p>`;
}

export function conditionLab({
  show,
  body,
  buttons,
  log,
  work,
  onCleanup,
  resume,
  remember,
  download,
}) {
  let stage = resume;
  let settings = { red: 2, blue: 1, replace: false };
  let sensorCells = [4, 1, 6, 9];
  function lesson() {
    const item = conditionLessons[stage];
    remember(stage);
    log(topics[stage], "Viewed");
    show(
      "Conditional Probability",
      `<label>Choose a lesson<select id="condition-lesson">${conditionLessons
        .map(
          ({ title }, i) =>
            `<option value="${i}" ${i === stage ? "selected" : ""}>${title}</option>`,
        )
        .join("")}</select></label>
      <h3>${item.title}</h3><p>${item.story}</p><p>${item.maths}</p>
      ${stage === 0 ? '<details><summary>Or and not</summary><p><code>first == "Red" or second == "Red"</code> is true if at least one colour is red, including when both are red. <code>not both_red</code> reverses the Boolean value stored in both_red.</p></details>' : ""}`,
    );
    body.querySelector("select").onchange = (event) => {
      stage = Number(event.target.value);
      lesson();
    };
    buttons([
      ["Step through Python", inspect],
      ["Explore the draw tree", draws],
      ["Explore sensor readings", sensor],
      ...(stage
        ? [
            [
              "Previous lesson",
              () => {
                stage--;
                lesson();
              },
            ],
          ]
        : []),
      ...(stage < conditionLessons.length - 1
        ? [
            [
              "Next lesson",
              () => {
                stage++;
                lesson();
              },
            ],
          ]
        : []),
      ...(stage >= 1 ? [["Repair a branch", () => work(11)]] : []),
    ]);
  }

  async function inspect() {
    const item = conditionLessons[stage];
    const topic = topics[stage];
    show(
      item.title + " · CPython replay",
      '<div id="condition-trace">Loading recording…</div>',
    );
    const panel = body.querySelector("#condition-trace");
    let timer;
    function pause() {
      clearInterval(timer);
      timer = undefined;
      const play = panel.querySelector("[data-play]");
      if (play) play.textContent = "Play";
    }
    onCleanup(pause);
    try {
      const response = await fetch("condition-reference.json");
      if (!response.ok) throw new Error("Cannot load recording");
      const { version, recordings } = await response.json();
      if (!panel.isConnected) return;
      const frames = recordings[stage];
      panel.innerHTML = `<p>Recorded in CPython ${version}. State appears before the highlighted instruction.</p>
        <pre class="repeat-code"></pre><p id="condition-step" aria-live="polite"></p><p id="condition-state"></p>
        <div class="repeat-controls"><button>Restart</button><button>Previous</button><button data-play>Play</button><button>Next</button>
        <select aria-label="Replay speed"><option value="1100">1×</option><option value="550">2×</option><option value="2200">0.5×</option></select></div>
        <details><summary>Execution history</summary><ol></ol></details>`;
      const [restart, previous, play, next, speed] =
        panel.querySelector(".repeat-controls").children;
      let cursor = 0;
      let logged = false;
      function render() {
        const [line, state, output] = frames[cursor];
        const before = frames[cursor - 1]?.[1] ?? {};
        panel.querySelector("pre").replaceChildren(
          ...item.code.split("\n").map((code, i) => {
            const row = document.createElement("code");
            row.textContent = `${i + 1}  ${code}`;
            if (line === i + 1) row.setAttribute("aria-current", "step");
            return row;
          }),
        );
        panel.querySelector("#condition-step").textContent =
          `Step ${cursor + 1} of ${frames.length} · ${line ? item.notes[line - 1] : "The program ended."}`;
        panel.querySelector("#condition-state").textContent = [
          ...Object.entries(state).map(
            ([key, [type, value]]) =>
              `${key} (${type}) · ${before[key]?.[1] ?? "undefined"} → ${value}`,
          ),
          `Output · ${output.trim() || "empty"}`,
        ].join("\n");
        panel.querySelector("ol").replaceChildren(
          ...frames.slice(0, cursor + 1).map(([current]) => {
            const entry = document.createElement("li");
            entry.textContent = current
              ? `Before line ${current}`
              : "Program ended";
            return entry;
          }),
        );
        previous.disabled = cursor === 0;
        next.disabled = cursor === frames.length - 1;
        if (next.disabled) pause();
      }
      restart.onclick = () => {
        pause();
        cursor = 0;
        render();
      };
      previous.onclick = () => {
        pause();
        cursor--;
        render();
      };
      next.onclick = () => {
        cursor++;
        render();
        if (next.disabled && !logged) {
          logged = true;
          log(topic, "Worked example");
        }
      };
      play.onclick = () => {
        if (timer) return pause();
        if (next.disabled) restart.onclick();
        play.textContent = "Pause";
        timer = setInterval(next.onclick, Number(speed.value));
      };
      speed.onchange = () => {
        if (timer) {
          pause();
          play.onclick();
        }
      };
      render();
      buttons([
        ["Back to lesson", lesson],
        ["Explore the draw tree", draws],
      ]);
    } catch {
      panel.textContent = "The recording could not load. Reload and try again.";
    }
  }

  function draws() {
    show(
      "Two draws from a bag",
      `<p>First predict the chance of another red ball after seeing Red. Then change whether the ball goes back in.</p>
      <form id="condition-bag"><div class="condition-fields">
        <label>Red balls<input name="red" type="number" min="0" max="100" required value="${settings.red}"></label>
        <label>Blue balls<input name="blue" type="number" min="0" max="100" required value="${settings.blue}"></label>
      </div><label>After draw one<select name="replace"><option value="no">Hold the ball aside</option><option value="yes" ${settings.replace ? "selected" : ""}>Return the ball and remix</option></select></label>
      <button>Update draw tree</button></form><p id="draw-error" role="alert"></p>
      <div id="condition-tree"></div><div id="draw-table"></div><div id="draw-simulation"></div>`,
    );
    const form = body.querySelector("form");
    const tree = body.querySelector("#condition-tree");
    const error = body.querySelector("#draw-error");
    let worker, timer;
    function stop() {
      worker?.terminate();
      worker = undefined;
      clearInterval(timer);
      timer = undefined;
    }
    onCleanup(stop);
    function render(model) {
      stop();
      error.textContent = "";
      const { leaves, table: counts } = model;
      tree.innerHTML = `<h3>Probability tree</h3><ul class="branch-tree">${[
        "Red",
        "Blue",
      ]
        .map((first) => {
          const branch = leaves.filter((leaf) => leaf.first === first);
          return `<li><b data-colour="${first}">First ${first}</b> · ${ratio(branch[0].firstCount, branch[0].total)}
          <ul>${branch
            .map(
              (
                leaf,
              ) => `<li><b data-colour="${leaf.second}">Then ${leaf.second}</b> ·
          ${leaf.secondCount === null ? "conditional undefined" : ratio(leaf.secondCount, leaf.afterTotal)}
          <small>Joint path · ${ratio(leaf.joint, counts.total)}</small></li>`,
            )
            .join("")}</ul></li>`;
        })
        .join(
          "",
        )}</ul><p>Multiply the branch fractions to get the joint path. An impossible first draw makes that path zero even though a conditional chance on it is undefined.</p>`;
      body.querySelector("#draw-table").innerHTML =
        table(
          leaves.map((leaf) => leaf.joint),
          ["First Red", "First Blue", "Second Red", "Second Blue"],
          "Equally likely ordered ball pairs · exact model",
        ) + directions(counts, "first Red", "second Red");
      simulatePanel();
    }
    function simulatePanel() {
      const panel = body.querySelector("#draw-simulation");
      panel.innerHTML = `<details><summary>Simulate and replay draws</summary>
        <p>Compare the exact model with seeded browser samples. Every trial starts with the original bag. The browser uses a reproducible 32-bit pseudorandom generator, which can have correlations.</p>
        <form id="condition-sim"><div class="condition-fields"><label>Trials<input name="size" type="number" min="1" max="100000" value="10" required></label>
        <label>Seed<input name="seed" type="number" min="0" max="4294967295" value="42" required></label></div>
        <button>Run draw batch</button><button type="button" data-stop disabled>Cancel batch</button></form>
        <p role="status"></p><div data-results></div></details>`;
      const config = panel.querySelector("form");
      const cancel = panel.querySelector("[data-stop]");
      const status = panel.querySelector("[role=status]");
      const results = panel.querySelector("[data-results]");
      function resultsView(result) {
        const prev = history.at(-2);
        results.innerHTML =
          table(
            result.counts,
            ["First Red", "First Blue", "Second Red", "Second Blue"],
            `Observed counts · ${result.size} trials · seed ${result.seed} · ${result.red} red, ${result.blue} blue · ${result.replace ? "with" : "without"} replacement`,
          ) +
          (prev
            ? `<p>Previous batch · ${prev.size} trials · seed ${prev.seed} · ${prev.red} red, ${prev.blue} blue · ${prev.replace ? "with" : "without"} replacement · Red then Red ${ratio(prev.counts[0], prev.size)}.</p>`
            : "") +
          '<p data-replay></p><div class="repeat-controls"><button>Restart replay</button><button>Replay</button><button>Next draw pair</button><button>Fast-forward</button></div><button data-export>Export draw history</button>';
        const [restart, play, next, end] =
          results.querySelector(".repeat-controls").children;
        let i = 0;
        function update() {
          const path = i && paths[result.outcomes[i - 1]];
          results.querySelector("[data-replay]").textContent =
            `${i} / ${result.size}${path ? " · " + path.first + " then " + path.second : " · ready"}`;
          next.disabled = end.disabled = i === result.size;
          play.textContent = timer ? "Pause" : i ? "Resume" : "Replay";
        }
        restart.onclick = () => {
          stop();
          i = 0;
          update();
        };
        next.onclick = () => {
          i++;
          if (i === result.size) stop();
          update();
        };
        end.onclick = () => {
          stop();
          i = result.size;
          update();
        };
        play.onclick = () => {
          if (timer) stop();
          else {
            if (i === result.size) i = 0;
            timer = setInterval(next.onclick, 500);
          }
          update();
        };
        results.querySelector("[data-export]").onclick = () =>
          download(
            {
              version: 1,
              generator: "LCG32, equal contiguous blocks with rejection",
              outcomeLabels: paths.map(
                (path) => `${path.first} then ${path.second}`,
              ),
              batches: history.map((batch) => ({
                ...batch,
                outcomes: Array.from(batch.outcomes),
              })),
            },
            "odds-draws",
          );
        update();
      }
      cancel.onclick = () => {
        stop();
        cancel.disabled = true;
        status.textContent = "Batch cancelled.";
      };
      config.onsubmit = (event) => {
        event.preventDefault();
        stop();
        results.replaceChildren();
        const pending = (worker = new Worker("condition-worker.js", {
          type: "module",
        }));
        cancel.disabled = false;
        status.textContent = "Sampling…";
        pending.onerror = () => {
          if (pending === worker) {
            stop();
            cancel.disabled = true;
            status.textContent = "The batch worker could not start.";
          }
        };
        pending.onmessage = ({ data }) => {
          if (pending !== worker) return;
          stop();
          cancel.disabled = true;
          status.textContent = data.error ?? "Batch ready.";
          if (data.result) {
            history.push(data.result);
            if (history.length > 10) history.shift();
            resultsView(data.result);
          }
        };
        pending.postMessage({
          ...settings,
          size: config.elements.size.valueAsNumber,
          seed: config.elements.seed.valueAsNumber,
        });
      };
      if (history.length) resultsView(history.at(-1));
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      try {
        const red = form.elements.red.valueAsNumber;
        const blue = form.elements.blue.valueAsNumber;
        const replace = form.elements.replace.value === "yes";
        const model = drawTree(red, blue, replace);
        settings = { red, blue, replace };
        render(model);
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    render(drawTree(settings.red, settings.blue, settings.replace));
    buttons([
      ["Back to lesson", lesson],
      ["Explore sensor readings", sensor],
    ]);
  }

  function sensor() {
    show(
      "Read a sensor contingency table",
      `
      <p>Each fictional equipment check is classified by its actual fault status and whether a sensor warned. A warning can appear when the equipment is healthy.</p>
      <form id="sensor-form"><div class="condition-fields">${[
        "Fault and warning",
        "Fault without warning",
        "Healthy and warning",
        "Healthy without warning",
      ]
        .map(
          (label, i) =>
            `<label>${label}<input name="cell${i}" type="number" min="0" max="10000" required value="${sensorCells[i]}"></label>`,
        )
        .join("")}</div><button>Update sensor table</button></form>
      <p id="sensor-error" role="alert"></p><div id="sensor-results"></div>`,
    );
    const form = body.querySelector("form");
    function render() {
      body.querySelector("#sensor-results").innerHTML =
        table(
          sensorCells,
          ["Fault", "Healthy", "Warning", "No warning"],
          "Observed equipment checks",
        ) +
        directions(contingency(sensorCells), "fault", "warning", true) +
        "<p>Both shares use the same intersection count. The given group tells you which total belongs in the denominator.</p>";
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      const next = sensorCells.map(
        (_, i) => form.elements["cell" + i].valueAsNumber,
      );
      try {
        contingency(next);
        sensorCells = next;
        body.querySelector("#sensor-error").textContent = "";
        render();
      } catch (problem) {
        body.querySelector("#sensor-error").textContent = problem.message;
      }
    };
    render();
    buttons([
      ["Check conditional direction", check],
      ["Back to lesson", lesson],
      ["Explore the draw tree", draws],
      ["Transfer to Python", () => work(12)],
    ]);
  }

  function check() {
    show(
      "Choose the given group",
      "<p>Four of ten warnings are genuine faults. Five checks had actual faults. You hear a warning. What share of warnings are genuine faults?</p>",
    );
    buttons(
      ["4 / 10", "4 / 5", "5 / 10"].map((choice, i) => [
        choice,
        () => {
          log("Conditional probability", "Multiple choice", i === 0);
          show(
            "Check the direction",
            i === 0
              ? "<p>Yes. Start with the ten warnings. Four overlap with the fault group, so the share is 40%.</p>"
              : "<p>Start with the warnings, because that is what you heard. There are ten of them. Count only the four with genuine faults. With two warnings and one fault among them, the same method would give 1 / 2.</p>",
          );
          buttons([
            ["Try again", check],
            ["Back to sensor readings", sensor],
          ]);
        },
      ]),
    );
  }

  lesson();
}
