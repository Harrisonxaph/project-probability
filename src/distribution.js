import { distributionLessons } from "./distribution-lessons.js";
import {
  demoValues,
  parseValues,
  describe,
  histogram,
  uniform,
  binomial,
  normalArea,
  normalDensity,
} from "./distribution-model.js";

const format = (value) =>
  value === null ? "undefined" : Number(value.toFixed(6)).toString();
const percent = (value) => (100 * value).toFixed(2) + "%";
const topics = [
  "Lists",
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
];

export function distributionLab({
  show,
  body,
  buttons,
  log,
  work,
  onCleanup,
  resume,
  remember,
}) {
  let stage = resume;
  let values = [...demoValues];
  function lesson() {
    const item = distributionLessons[stage];
    remember(stage);
    log(topics[stage], "Viewed");
    show(
      "Distribution Laboratory",
      `
      <label>Choose a lesson<select id="distribution-lesson">${topics
        .map(
          (title, i) =>
            `<option value="${i}" ${i === stage ? "selected" : ""}>${title}</option>`,
        )
        .join("")}</select></label>
      <h3>${item.title}</h3><p>${item.intro}</p><p>${item.maths}</p>`,
    );
    body.querySelector("select").onchange = (event) => {
      stage = Number(event.target.value);
      lesson();
    };
    buttons([
      ["Step through Python", inspect],
      [
        stage < 9 ? "Explore measurements" : "Explore shapes",
        () => (stage < 9 ? dataView() : shapes(stage - 9)),
      ],
      ...(stage > 0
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
      ...(stage < 11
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
      ...(stage >= 5 ? [["Check your reasoning", predict]] : []),
      ...(stage >= 2 ? [["Python tally practice", () => work(9)]] : []),
    ]);
  }

  function predict() {
    show(
      "Predict before exploring",
      "<p>Robot times are 1, 1, 2 and 4 seconds. Replace 4 with 12. Which moves, the mean or the median?</p>",
    );
    buttons(
      ["Only the mean", "Only the median", "Both"].map((answer, index) => [
        answer,
        () => {
          log("Mean", "Multiple choice", index === 0);
          show(
            "Check the prediction",
            "<p>The sum goes from 8 to 16 and the mean rises from 2 to 4. The two middle values stay 1 and 2, so their midpoint stays 1.5. For robot timing data, a rare delay can move the average a lot.</p>",
          );
          buttons([
            ["Try again", predict],
            ["Explore measurements", dataView],
            ["Back to lesson", lesson],
          ]);
        },
      ]),
    );
  }

  async function inspect() {
    const item = distributionLessons[stage];
    const number = stage;
    show(
      item.title + " · CPython replay",
      '<div id="distribution-trace">Loading recording…</div>',
    );
    const panel = body.querySelector("#distribution-trace");
    let timer;
    function pause() {
      clearInterval(timer);
      timer = undefined;
      const play = panel.querySelector("[data-play]");
      if (play) play.textContent = "Play";
    }
    onCleanup(pause);
    try {
      const response = await fetch("distribution-reference.json");
      if (!response.ok) throw new Error("Recording unavailable");
      const { version, recordings } = await response.json();
      if (!panel.isConnected) return;
      const events = recordings[number];
      panel.innerHTML = `<p>Recorded in CPython ${version}. Each step shows state before the highlighted line.</p>
        <pre class="repeat-code"></pre><p class="distribution-step" aria-live="polite"></p>
        <p class="distribution-variables"></p><div class="repeat-controls"><button>Restart</button><button>Previous</button><button data-play>Play</button><button>Next</button>
        <select aria-label="Replay speed"><option value="1200">1×</option><option value="600">2×</option><option value="2400">0.5×</option></select></div>
        <details><summary>Execution history</summary><ol></ol></details>`;
      const [restart, previous, play, next, speed] =
        panel.querySelector(".repeat-controls").children;
      const code = panel.querySelector("pre");
      const history = panel.querySelector("ol");
      let index = 0;
      let recorded = false;
      function render() {
        const [line, state, output] = events[index];
        const before = events[index - 1]?.[1] ?? {};
        code.replaceChildren(
          ...item.code.split("\n").map((source, i) => {
            const row = document.createElement("code");
            row.textContent = `${i + 1}  ${source}`;
            if (line === i + 1) row.setAttribute("aria-current", "step");
            return row;
          }),
        );
        panel.querySelector(".distribution-step").textContent =
          `Step ${index + 1} of ${events.length} · ${line ? item.lines[line - 1] : "The program has ended."}`;
        panel.querySelector(".distribution-variables").textContent = [
          ...Object.entries(state).map(
            ([name, [type, value]]) =>
              `${name} (${type}) · ${before[name]?.[1] ?? "undefined"} → ${value}`,
          ),
          `Output · ${output.trim() || "empty"}`,
        ].join("\n");
        history.replaceChildren(
          ...events.slice(0, index + 1).map(([event]) => {
            const entry = document.createElement("li");
            entry.textContent = event
              ? `Before line ${event}`
              : "Program ended";
            return entry;
          }),
        );
        previous.disabled = index === 0;
        next.disabled = index === events.length - 1;
        if (next.disabled) pause();
      }
      restart.onclick = () => {
        pause();
        index = 0;
        render();
      };
      previous.onclick = () => {
        pause();
        index--;
        render();
      };
      next.onclick = () => {
        index++;
        render();
        if (next.disabled && !recorded) {
          recorded = true;
          log(topics[number], "Worked example");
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
        ...(number >= 2 ? [["Python tally practice", () => work(9)]] : []),
      ]);
    } catch {
      panel.textContent = "Recording unavailable. Reload and retry.";
    }
  }

  function dataView() {
    show(
      "Explore robot travel times",
      `
      <p>Edit the measurements, then compare counts, centre and spread. Negative values represent seconds early relative to a target. Replace 4 with 12 and see which summaries change.</p>
      <form id="distribution-data">
        <label>Recorded times (seconds)<input name="values" maxlength="500"></label>
        <div class="distribution-fields"><label>Histogram bin width<select name="width">${[1, 2, 5, 10, 25, 50, 100, 250].map((x) => `<option ${x === 2 ? "selected" : ""}>${x}</option>`).join("")}</select></label>
        <label>Variance convention<select name="convention"><option value="population">Population (n)</option><option value="sample">Sample (n − 1)</option></select></label></div>
        <button>Update measurements</button>
      </form><p id="distribution-error" role="alert"></p><div id="distribution-results"></div>`,
    );
    const form = body.querySelector("form");
    const results = body.querySelector("#distribution-results");
    const error = body.querySelector("#distribution-error");
    form.elements.values.value = values.join(", ");
    function render() {
      const summary = describe(values);
      if (!summary) {
        results.textContent =
          "No measurements. A centre or spread cannot be calculated from an empty list.";
        return;
      }
      const sample = form.elements.convention.value === "sample";
      const variance = sample
        ? summary.sampleVariance
        : summary.populationVariance;
      const deviation = variance === null ? null : Math.sqrt(variance);
      const width = Number(form.elements.width.value);
      const bins = histogram(values, width);
      results.innerHTML = `
        <dl class="distribution-metrics">
          <div><dt>Mean</dt><dd>${format(summary.mean)} s</dd></div>
          <div><dt>Median</dt><dd>${format(summary.median)} s</dd></div>
          <div><dt>Mode${summary.modes.length > 1 ? "s" : ""}</dt><dd>${summary.modes.join(", ")} s</dd></div>
          <div><dt>Variance</dt><dd>${format(variance)}${variance === null ? "" : " s²"}</dd></div>
          <div><dt>Standard deviation</dt><dd>${format(deviation)}${deviation === null ? "" : " s"}</dd></div>
        </dl>
        ${variance === null ? "<p>Sample spread needs at least two values.</p>" : ""}
        <h3>Histogram · counts per bin</h3>
        ${
          bins.length <= 30
            ? bars(
                bins.map(({ low, high, count }) => [
                  `[${low}, ${high})`,
                  count,
                ]),
                "Histogram of travel times",
              )
            : "<p>Choose a wider bin to display this range in 30 bars or fewer.</p>"
        }
        <p>Each bin includes its left edge and excludes its right edge.</p>
        <details><summary>Frequency table</summary>
          ${numberTable("Time (s)", "Count", summary.frequencies)}
        </details>
        <details><summary>Inspect the arithmetic</summary><p>Sorted list · ${summary.sorted.join(", ")}</p>
          <p>Mean · ${summary.sum} / ${summary.size} = ${format(summary.mean)} s</p>
          <p>Sum of squared differences from the mean · ${format(summary.squares)} s²</p>
          <p>Variance divisor · ${sample ? summary.size + " − 1" : summary.size}</p>
          <p>Standard deviation · square root of the variance. Display rounded to six decimal places.</p>
        </details>`;
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      try {
        values = parseValues(form.elements.values.value);
        error.textContent = "";
        render();
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    form.elements.width.onchange = render;
    form.elements.convention.onchange = render;
    render();
    buttons([
      ["Back to lesson", lesson],
      ["Explore shapes", () => shapes(0)],
    ]);
  }

  function shapes(initial) {
    show(
      "Compare distribution shapes",
      `
      <p>Choose a model and change its inputs. Uniform and binomial put probability on separate outcomes. A normal curve puts probability over intervals.</p>
      <label>Model<select id="distribution-shape"><option>Uniform</option><option>Binomial</option><option>Normal</option></select></label>
      <div id="shape-controls"></div><div id="shape-results"></div>
      <details><summary>When to use each shape</summary><p>Uniform suits a fair die. Binomial suits counts of successes over a fixed number of independent, equal-chance trials. Normal can model continuous measurement noise with a roughly symmetric bell shape. Robot delay data with a long right tail may need a different model.</p></details>`,
    );
    const selector = body.querySelector("#distribution-shape");
    const controls = body.querySelector("#shape-controls");
    const results = body.querySelector("#shape-results");
    const states = [[4], [2, 50], [0, 1, 1]];
    selector.selectedIndex = initial;
    function changeShape() {
      const index = selector.selectedIndex;
      controls.innerHTML = [
        range("Equally likely faces", 2, 12, 1, states[0][0]),
        range("Number of trials", 1, 20, 1, states[1][0]) +
          range("Success chance (%)", 0, 100, 1, states[1][1]),
        range("Mean", -5, 5, 1, states[2][0]) +
          range("Standard deviation", 0.5, 3, 0.5, states[2][1]) +
          range(
            "Interval radius (standard deviations)",
            0,
            4,
            0.25,
            states[2][2],
          ),
      ][index];
      const inputs = [...controls.querySelectorAll("input")];
      function render() {
        const settings = inputs.map((input) => Number(input.value));
        states[index] = settings;
        inputs.forEach((input, i) => {
          input.nextElementSibling.value = settings[i];
        });
        if (index === 2) {
          const [mean, deviation, radius] = settings;
          const low = mean - radius * deviation;
          const high = mean + radius * deviation;
          results.innerHTML =
            normalChart(mean, deviation, radius) +
            `<p>Interval ${format(low)} to ${format(high)} · area ≈ ${percent(normalArea(-radius, radius))}</p>
            <p>Density at the mean · ${format(normalDensity(mean, mean, deviation))}. The curve height is density, and an exact point has zero probability.</p>
            <p>Total area across the real line = 1. Numeric area within ±8 standard deviations ≈ ${normalArea(-8, 8).toFixed(8)}.</p>`;
          return;
        }
        const points =
          index === 0
            ? uniform(settings[0])
            : binomial(settings[0], settings[1] / 100);
        const total = points.reduce((sum, point) => sum + point.mass, 0);
        results.innerHTML =
          bars(
            points.map(({ x, mass }) => [String(x), mass]),
            index === 0
              ? "Probability mass by face"
              : "Probability mass by success count",
          ) +
          `<p>Total probability mass ≈ ${total.toFixed(8)}. Individual bars represent exact outcomes.</p>
          <details><summary>Probability table</summary>${numberTable(
            index === 0 ? "Face" : "Successes",
            "Mass",
            points.map(({ x, mass }) => [x, percent(mass)]),
          )}</details>`;
      }
      inputs.forEach((input) => {
        input.oninput = render;
      });
      render();
    }
    selector.onchange = changeShape;
    changeShape();
    buttons([
      ["Back to lesson", lesson],
      ["Explore measurements", dataView],
    ]);
  }

  lesson();
}

function range(label, min, max, step, value) {
  return `<label><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output></output></label>`;
}

function numberTable(first, second, rows) {
  return `<table class="prob-table"><thead><tr><th scope="col">${first}</th><th scope="col">${second}</th></tr></thead><tbody>${rows
    .map(([x, y]) => `<tr><th scope="row">${x}</th><td>${y}</td></tr>`)
    .join("")}</tbody></table>`;
}

function bars(entries, label) {
  const isMass = label.includes("mass");
  const max = isMass ? 1 : Math.max(...entries.map(([, height]) => height), 1);
  return `<figure class="distribution-chart"><figcaption>${label}</figcaption>
    <div class="distribution-bars">${entries
      .map(
        ([name, height]) => `
      <div class="distribution-bar"><span>${isMass ? percent(height) : height}</span>
      <div class="distribution-column"><i style="height:${(100 * height) / max}%"></i></div><span>${name}</span></div>`,
      )
      .join("")}</div></figure>`;
}

function normalChart(mean, deviation, radius) {
  const project = (x) => 180 + x * 20;
  const height = (x) =>
    118 - (105 * normalDensity(x, mean, deviation)) / normalDensity(0, 0, 0.5);
  function points(from, to) {
    return Array.from({ length: 121 }, (_, i) => {
      const x = from + ((to - from) * i) / 120;
      return `${project(x).toFixed(2)},${height(x).toFixed(2)}`;
    }).join(" ");
  }
  const from = mean - radius * deviation;
  const to = mean + radius * deviation;
  // Keep a common scale for typical settings and widen it for extreme inputs.
  const extent = Math.max(8, Math.ceil(Math.abs(mean) + 4 * deviation));
  const left = -extent;
  const right = extent;
  const xOffset = project(left);
  const xWidth = project(right) - xOffset;
  return `<figure class="distribution-chart"><figcaption>Normal density · shaded interval</figcaption>
    <svg viewBox="${xOffset} 0 ${xWidth} 122" role="img" aria-label="Normal density curve with the selected interval shaded" preserveAspectRatio="none">
      <polygon fill="#7953db" points="${project(from)},118 ${points(from, to)} ${project(to)},118"/>
      <polyline fill="none" stroke="#67e8f9" stroke-width="2" vector-effect="non-scaling-stroke" points="${points(left, right)}"/>
      <path d="M${xOffset} 118h${xWidth}" stroke="#8b96af" stroke-width="1"/>
    </svg><div class="distribution-axis"><span>${format(left)}</span><span>0</span><span>${format(right)}</span></div></figure>`;
}
