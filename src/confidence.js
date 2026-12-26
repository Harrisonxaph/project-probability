import { confidenceLessons } from "./confidence-lessons.js";
import {
  confidenceData,
  confidenceMethods,
  confidenceMetrics,
  pairedRows,
  reliability,
  verifyConfidenceSplits,
} from "./confidence-model.js";

let finalResult;
let selectedMethod = "raw";
const percent = (value) => (value * 100).toFixed(1) + "%";
const metric = (value) =>
  value === Infinity ? "∞ (unclipped)" : value.toFixed(4);

function diagram(bins) {
  const x = (value) => 45 + 247 * value;
  const y = (value) => 238 - 210 * value;
  const populated = bins.filter((bin) => bin.count);
  return `<figure class="confidence-figure">
      <figcaption>Reliability diagram · observed fault share versus mean forecast</figcaption>
      <svg viewBox="0 0 310 280" role="img" aria-label="Reliability diagram. The dashed line marks perfect agreement. The table lists every bin.">
        ${[0, 0.25, 0.5, 0.75, 1]
          .map(
            (
              t,
            ) => `<path d="M${x(t)} 28V238 M45 ${y(t)}H292" stroke="#384260" fill="none"/>
          <text x="${x(t)}" y="255" text-anchor="middle">${Math.round(t * 100)}%</text>
          <text x="39" y="${y(t) + 4}" text-anchor="end">${Math.round(t * 100)}%</text>`,
          )
          .join("")}
        <path d="M45 238L292 28" stroke="#a9adc8" stroke-dasharray="5 6" fill="none"/>
        ${populated.map((bin) => `<circle cx="${x(bin.mean)}" cy="${y(bin.rate)}" r="5.5" stroke="#101323" stroke-width="2" fill="#63dfeb"/>`).join("")}
        <text x="170" y="273" text-anchor="middle">Mean forecast</text>
      </svg><p>The dashed line marks agreement. Points below it overestimate the fault share for that bin. Points above it underestimate the share.</p>
    </figure>`;
}

function binTable(bins) {
  return `<table class="prob-table"><caption>Reliability bins · upper edge excluded except 100%</caption>
    <thead><tr><th scope="col">Forecast range</th><th scope="col">Cases</th><th scope="col">Mean</th><th scope="col">Observed</th></tr></thead>
    <tbody>${bins.map((bin) => `<tr><th scope="row">${Math.round(bin.low * 100)}–${Math.round(bin.high * 100)}%</th><td>${bin.count}</td><td>${bin.count ? percent(bin.mean) : "—"}</td><td>${bin.count ? percent(bin.rate) : "—"}</td></tr>`).join("")}</tbody></table>`;
}

export function confidenceLab({
  show,
  body,
  buttons,
  log,
  work,
  download,
  onCleanup,
  resume,
  remember,
}) {
  let stage = resume;
  function lesson() {
    const item = confidenceLessons[stage];
    remember(stage);
    log(item.topic, "Viewed");
    show(
      "AI Confidence Laboratory",
      `<label>Choose a lesson<select id="confidence-lesson">${confidenceLessons
        .map(
          ({ title }, i) =>
            `<option value="${i}" ${i === stage ? "selected" : ""}>${title}</option>`,
        )
        .join("")}</select></label>
      <h3>${item.title}</h3><p>${item.story}</p><p>${item.maths}</p>`,
    );
    body.querySelector("select").onchange = (event) => {
      stage = Number(event.target.value);
      lesson();
    };
    buttons([
      ["Step through Python", inspect],
      ["Explore a reliability diagram", hand],
      ["Open the calibration study", study],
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
      ...(stage < confidenceLessons.length - 1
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
      ...(stage >= 2
        ? [
            ["Check your calculation", practice],
            ["Repair Brier code", () => work(23)],
          ]
        : []),
    ]);
  }

  async function inspect() {
    const item = confidenceLessons[stage];
    const index = stage;
    show(
      item.title + " · CPython replay",
      '<div id="confidence-trace">Loading recording…</div>',
    );
    const panel = body.querySelector("#confidence-trace");
    let timer;
    onCleanup(() => clearInterval(timer));
    try {
      const response = await fetch("confidence-reference.json");
      if (!response.ok) throw new Error("Recording unavailable");
      const { recordings, version } = await response.json();
      if (!panel.isConnected) return;
      const events = recordings[index];
      panel.innerHTML = `<p>Recorded in CPython ${version}. The inspector shows values before the selected line.</p>
        <pre class="repeat-code"></pre><p id="confidence-step" aria-live="polite"></p><p id="confidence-state"></p>
        <div class="repeat-controls"><button>Restart</button><button>Previous</button><button>Play</button><button>Next</button>
        <select aria-label="Replay speed"><option value="1100">1×</option><option value="550">2×</option><option value="2200">0.5×</option></select></div>
        <details><summary>Execution history</summary><ol></ol></details>`;
      const [restart, previous, play, next, speed] =
        panel.querySelector(".repeat-controls").children;
      let step = 0;
      let logged = false;
      function pause() {
        clearInterval(timer);
        timer = undefined;
        play.textContent = "Play";
      }
      function draw() {
        const [line, state, output] = events[step];
        const before = events[step - 1]?.[1] ?? {};
        panel.querySelector("pre").replaceChildren(
          ...item.code.split("\n").map((source, i) => {
            const code = document.createElement("code");
            code.textContent = `${i + 1}  ${source}`;
            if (line === i + 1) code.setAttribute("aria-current", "step");
            return code;
          }),
        );
        panel.querySelector("#confidence-step").textContent =
          `Step ${step + 1} of ${events.length} · ${line ? item.notes[line - 1] : "The program ended."}`;
        panel.querySelector("#confidence-state").textContent = [
          ...Object.entries(state).map(
            ([name, [type, value]]) =>
              `${name} (${type}) · ${before[name]?.[1] ?? "undefined"} → ${value}`,
          ),
          `Output · ${output.trim() || "empty"}`,
        ].join("\n");
        panel.querySelector("ol").replaceChildren(
          ...events.slice(0, step + 1).map(([current]) => {
            const entry = document.createElement("li");
            entry.textContent = current
              ? `Before line ${current}`
              : "Program ended";
            return entry;
          }),
        );
        previous.disabled = !step;
        next.disabled = step === events.length - 1;
        if (next.disabled) pause();
      }
      restart.onclick = () => {
        pause();
        step = 0;
        draw();
      };
      previous.onclick = () => {
        pause();
        step--;
        draw();
      };
      next.onclick = () => {
        step++;
        draw();
        if (next.disabled && !logged) {
          logged = true;
          log(item.topic, "Worked example");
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
      draw();
      buttons([
        ["Back to lesson", lesson],
        ["Explore a reliability diagram", hand],
      ]);
    } catch {
      panel.textContent = "The recording could not load. Reload and retry.";
    }
  }

  function hand() {
    show(
      "Explore a reliability diagram",
      `<p>Imagine ten engines that all receive the same fault score. Change the forecast or the number of faults confirmed after inspection.</p>
      <div class="confidence-fields"><label>Forecast (%)<input type="range" min="0" max="100" value="80" id="confidence-forecast"><output id="confidence-forecast-value"></output></label>
      <label>Confirmed faults out of 10<input type="range" min="0" max="10" value="4" id="confidence-events"><output id="confidence-events-value"></output></label></div>
      <button id="confidence-over">Overestimate example</button><button id="confidence-under">Underestimate example</button>
      <p id="confidence-comparison" role="status"></p><div id="confidence-hand"></div>`,
    );
    const forecast = body.querySelector("#confidence-forecast");
    const cases = body.querySelector("#confidence-events");
    function render() {
      const p = Number(forecast.value) / 100;
      const positives = Number(cases.value);
      const actual = positives / 10;
      body.querySelector("#confidence-forecast-value").textContent = percent(p);
      body.querySelector("#confidence-events-value").textContent =
        String(positives);
      forecast.setAttribute("aria-valuetext", percent(p));
      cases.setAttribute("aria-valuetext", positives + " of 10");
      const probs = Array(10).fill(p);
      const outcomes = Array.from({ length: 10 }, (_, i) =>
        Number(i < positives),
      );
      const stats = confidenceMetrics(probs, outcomes);
      const bins = reliability(probs, outcomes);
      body.querySelector("#confidence-comparison").textContent =
        `Forecast ${percent(p)} · observed ${positives}/10 = ${percent(actual)}. The forecast ${p === actual ? "matches" : p > actual ? "overestimates" : "underestimates"} the observed share.`;
      body.querySelector("#confidence-hand").innerHTML =
        diagram(bins) +
        binTable(bins) +
        `<p id="confidence-hand-metrics">Brier ${metric(stats.brier)} · log loss ${metric(stats.logLoss)}.</p>
        <p>These are illustrative inputs. An observed share from ten cases can change a lot with one more fault.</p>`;
    }
    function preset(p) {
      forecast.value = p;
      cases.value = 4;
      render();
    }
    body.querySelector("#confidence-over").onclick = () => preset(80);
    body.querySelector("#confidence-under").onclick = () => preset(20);
    forecast.oninput = cases.oninput = render;
    render();
    buttons([
      ["Back to lesson", lesson],
      ["Open the calibration study", study],
    ]);
  }

  function study() {
    verifyConfidenceSplits(confidenceData);
    show(
      "Evaluate calibration on unseen engines",
      `
      <p>The inputs are synthetic load levels from 1 to 6. The label is whether a later inspection finds a fault. Three groups of distinct engines play different roles.</p>
      <table class="prob-table"><caption>Predeclared study sets</caption><thead><tr><th scope="col">Set</th><th scope="col">Records</th><th scope="col">Role</th></tr></thead><tbody>
      <tr><th scope="row">Training</th><td>36</td><td>Fit a base logistic model</td></tr>
      <tr><th scope="row">Calibration</th><td>36</td><td>Fit sigmoid and isotonic adjustments on base scores</td></tr>
      <tr><th scope="row">Final</th><td>36</td><td>Compare all three fixed methods on unseen examples</td></tr></tbody></table>
      <details><summary>Inspect the training and calibration counts</summary>${cohortTable(confidenceData.training, "Training groups")}${cohortTable(confidenceData.calibration, "Calibration groups")}</details>
      <details id="confidence-fit-code"><summary>Read the Python calibration steps</summary>
        <pre class="repeat-code"><code>base.fit(x_train, y_train)
column = list(base.classes_).index(1)
cal_scores = base.predict_proba(x_cal)[:, column]
linear = base.decision_function(x_cal).reshape(-1, 1)
sigmoid = LogisticRegression(solver="liblinear", random_state=0)
sigmoid.fit(linear, y_cal)
isotonic = IsotonicRegression(out_of_bounds="clip")
isotonic.fit(cal_scores, y_cal)</code></pre>
        <p>Fit the base on training features and labels. Find the column for the fault label 1. The slice [:, column] keeps that column from every calibration row.</p>
        <p>The linear score comes before the base model's probability mapping. reshape(-1, 1) makes one column and lets NumPy infer the row count. The second logistic model learns the sigmoid adjustment using only these calibration scores and labels.</p>
        <p>Isotonic regression learns a non-decreasing mapping from the base probabilities and calibration labels. A score outside the calibration range uses the nearest fitted boundary value.</p>
      </details>
      <p>The optional local Python and scikit-learn runtime needs about 43 MB if uncached. Final features are sent only for the reveal. Final labels stay outside the fitting worker.</p>
      <button id="confidence-fit">Fit base and calibrators</button><button id="confidence-reveal" disabled>Reveal final evaluation</button><button id="confidence-stop" disabled>Stop study</button>
      <p id="confidence-status" role="status"></p><div id="confidence-results"></div>`,
    );
    const fit = body.querySelector("#confidence-fit");
    const reveal = body.querySelector("#confidence-reveal");
    const stop = body.querySelector("#confidence-stop");
    const status = body.querySelector("#confidence-status");
    let worker, timeout, prepared;
    function cleanup() {
      worker?.terminate();
      worker = undefined;
      clearTimeout(timeout);
    }
    onCleanup(cleanup);
    function fail(text) {
      cleanup();
      prepared = undefined;
      fit.disabled = false;
      reveal.disabled = true;
      stop.disabled = true;
      status.textContent = text;
    }
    function armTimeout() {
      clearTimeout(timeout);
      timeout = setTimeout(
        () =>
          fail(
            "Stopped after 90 seconds. Retry when the local runtime is ready.",
          ),
        90000,
      );
    }
    if (finalResult) {
      fit.disabled = true;
      status.textContent = "Final comparison already revealed in this session.";
      renderFinal();
    }
    stop.onclick = () => fail("Study stopped.");
    fit.onclick = () => {
      fit.disabled = true;
      stop.disabled = false;
      status.textContent =
        "Loading local Python and fitting the three fixed methods…";
      const pending = (worker = new Worker("confidence-worker.js"));
      armTimeout();
      pending.onerror = () => fail("The local study worker could not start.");
      pending.onmessage = ({ data }) => {
        if (pending !== worker) return;
        clearTimeout(timeout);
        if (data.error) return fail(data.error);
        if (data.action === "prepare") {
          prepared = data.result;
          reveal.disabled = false;
          status.textContent =
            "Base and calibrators are fixed. The final set has not been read by the worker.";
          return;
        }
        try {
          const { ids, scores } = data.result;
          const outcomes = confidenceData.final.map((row) => row.outcome);
          if (
            ids.length !== outcomes.length ||
            ids.some((id, i) => id !== confidenceData.final[i].id)
          )
            throw new RangeError(
              "Final records did not match the held-out set.",
            );
          for (const method of Object.keys(confidenceMethods))
            pairedRows(scores[method], outcomes);
          finalResult = { ...prepared, ids, scores };
          cleanup();
          stop.disabled = true;
          fit.disabled = true;
          status.textContent =
            "Final comparison revealed. All methods used the same unseen cases.";
          renderFinal();
        } catch (error) {
          fail(error.message);
        }
      };
      pending.postMessage({
        action: "prepare",
        training: confidenceData.training,
        calibration: confidenceData.calibration,
      });
    };
    reveal.onclick = () => {
      if (!worker || !prepared) return;
      reveal.disabled = true;
      status.textContent = "Scoring the locked final set…";
      armTimeout();
      worker.postMessage({
        action: "evaluate",
        final: confidenceData.final.map(({ id, load }) => ({ id, load })),
      });
    };
    buttons([
      ["Back to lesson", lesson],
      ["Explore a reliability diagram", hand],
    ]);
    function renderFinal() {
      const outcomes = confidenceData.final.map((row) => row.outcome);
      const methodKeys = Object.keys(confidenceMethods);
      const metrics = Object.fromEntries(
        methodKeys.map((key) => [
          key,
          confidenceMetrics(finalResult.scores[key], outcomes),
        ]),
      );
      const results = body.querySelector("#confidence-results");
      results.innerHTML = `<p>Local CPython ${finalResult.python} · scikit-learn ${finalResult.sklearn}. The three methods were fixed before this set was revealed.</p>
        <table class="prob-table"><caption>Final results · lower loss means smaller error</caption><thead><tr><th scope="col">Forecast</th><th scope="col">Brier</th><th scope="col">Log loss</th><th scope="col">Wrong endpoints</th></tr></thead>
        <tbody>${methodKeys.map((key) => `<tr><th scope="row">${confidenceMethods[key]}</th><td>${metric(metrics[key].brier)}</td><td>${metric(metrics[key].logLoss)}</td><td>${metrics[key].impossible}</td></tr>`).join("")}</tbody></table>
        <p>Log loss is unclipped. A forecast that assigns zero probability to an outcome that occurs gives infinite loss. Small samples and extreme fitted probabilities can change the comparison.</p>
        <label>Reliability method<select id="confidence-method">${methodKeys.map((key) => `<option value="${key}" ${key === selectedMethod ? "selected" : ""}>${confidenceMethods[key]}</option>`).join("")}</select></label>
        <div id="confidence-final-diagram"></div>
        <details><summary>Inspect final examples</summary><table class="prob-table"><thead><tr><th scope="col">Record</th><th scope="col">Load</th><th scope="col">Fault?</th><th scope="col">Base</th><th scope="col">Sigmoid</th><th scope="col">Isotonic</th></tr></thead>
        <tbody>${confidenceData.final
          .map(
            (
              row,
              i,
            ) => `<tr><th scope="row">${row.id}</th><td>${row.load}</td><td>${row.outcome ? "Yes" : "No"}</td>
        ${methodKeys.map((key) => `<td>${percent(finalResult.scores[key][i])}</td>`).join("")}</tr>`,
          )
          .join("")}</tbody></table></details>
        <p>These are fixed synthetic cohorts. Revisiting the lab shows the same study. A new performance claim would need fresh untouched examples.</p>
        <button id="confidence-export">Export final comparison</button>`;
      const view = results.querySelector("#confidence-method");
      function diagramView() {
        const bins = reliability(finalResult.scores[selectedMethod], outcomes);
        results.querySelector("#confidence-final-diagram").innerHTML =
          diagram(bins) + binTable(bins);
      }
      view.onchange = () => {
        selectedMethod = view.value;
        diagramView();
      };
      results.querySelector("#confidence-export").onclick = () =>
        download(
          {
            version: 1,
            study: "fictional engine load v1",
            logLossConvention: "unclipped",
            splitIds: Object.fromEntries(
              Object.entries(confidenceData).map(([phase, rows]) => [
                phase,
                rows.map((row) => row.id),
              ]),
            ),
            final: confidenceData.final,
            scores: finalResult.scores,
            metrics: Object.fromEntries(
              methodKeys.map((key) => [
                key,
                {
                  ...metrics[key],
                  logLoss:
                    metrics[key].logLoss === Infinity
                      ? "Infinity"
                      : metrics[key].logLoss,
                },
              ]),
            ),
          },
          "odds-confidence-final",
        );
      diagramView();
    }
  }

  function practice() {
    show(
      "Calculate a binary Brier score",
      '<p>Two forecasts are 0.75 and 0.25. The first engine has a fault and the second is healthy. Enter the mean of their squared errors.</p><form id="confidence-practice"><label>Brier score<input name="answer" type="number" step="any" min="0" max="1" required></label><button>Check Brier score</button></form><p role="status"></p>',
    );
    const form = body.querySelector("form");
    form.onsubmit = (event) => {
      event.preventDefault();
      const ok = form.elements.answer.valueAsNumber === 0.0625;
      log("Brier score", "Calculation", ok);
      body.querySelector("[role=status]").textContent = ok
        ? "(0.75 − 1)² = (0.25 − 0)² = 0.0625. Their mean is 0.0625."
        : "Subtract the actual label first. In a smaller example, one 0.5 forecast for an actual fault has squared error (0.5 − 1)² = 0.25. Now square each error and average the two.";
    };
    buttons([
      ["Back to lesson", lesson],
      ["Transfer to Python", () => work(24)],
    ]);
  }
  lesson();
}

function cohortTable(rows, caption) {
  return `<table class="prob-table"><caption>${caption}</caption><thead><tr><th scope="col">Load</th><th scope="col">Cases</th><th scope="col">Faults</th></tr></thead><tbody>
    ${[1, 2, 3, 4, 5, 6]
      .map((load) => {
        const group = rows.filter((row) => row.load === load);
        return `<tr><th scope="row">${load}</th><td>${group.length}</td><td>${group.reduce((sum, row) => sum + row.outcome, 0)}</td></tr>`;
      })
      .join("")}</tbody></table>`;
}
