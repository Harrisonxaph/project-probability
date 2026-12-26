import { classificationLessons } from "./classification-lessons.js";
import {
  assess,
  featureNames,
  features,
  manualPrediction,
  probeRows,
  training,
  validateSplit,
  validation,
  verifyProbabilities,
} from "./classification-model.js";

let fitted;
let threshold = 50;
let modelName = "bayes";
let probe = [1, 1];
const pct = (value) => (value * 100).toFixed(2) + "%";
const modelLabels = {
  bayes: "Bernoulli Naive Bayes",
  logistic: "Logistic regression",
};
const level = (value) => (value ? "High" : "Normal");

export function classificationLab({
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
    const item = classificationLessons[stage];
    remember(stage);
    log(item.topic, "Viewed");
    show(
      "Probabilistic Machine Learning",
      `<label>Choose a lesson<select id="classifier-lesson">${classificationLessons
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
      ["Open the classifier lab", experiment],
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
      ...(stage < classificationLessons.length - 1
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
      ...(stage === 0 ? [["Practice labelling a record", labelRecord]] : []),
      ...(stage >= 4
        ? [
            ["Check your reasoning", predict],
            ["Repair a class lookup", () => work(21)],
          ]
        : []),
    ]);
  }

  async function inspect() {
    const item = classificationLessons[stage];
    const index = stage;
    show(
      item.title + " · CPython replay",
      '<div id="classifier-trace">Loading recording…</div>',
    );
    const panel = body.querySelector("#classifier-trace");
    let timer;
    onCleanup(() => clearInterval(timer));
    try {
      const response = await fetch("classification-reference.json");
      if (!response.ok) throw new Error("Recording unavailable");
      const { recordings, version } = await response.json();
      if (!panel.isConnected) return;
      const events = recordings[index];
      panel.innerHTML = `<p>Recorded in CPython ${version}. The inspector shows values before the selected line.</p>
        <pre class="repeat-code"></pre><p id="classifier-step" aria-live="polite"></p><p id="classifier-state"></p>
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
        panel.querySelector("#classifier-step").textContent =
          `Step ${step + 1} of ${events.length} · ${line ? item.notes[line - 1] : "The program ended."}`;
        panel.querySelector("#classifier-state").textContent = [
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
        ["Open the classifier lab", experiment],
      ]);
    } catch {
      panel.textContent = "The recording could not load. Reload and retry.";
    }
  }

  function labelRecord() {
    show(
      "Label one inspected engine",
      "<p>Practice engine P01 recorded high vibration and normal heat. A later fictional inspection found no fault. Choose the label that belongs in a training record.</p>",
    );
    buttons(
      ["Fault", "Healthy"].map((label) => [
        label,
        () => {
          log("Features and labels", "Multiple choice", label === "Healthy");
          show(
            "Compare label and inputs",
            label === "Healthy"
              ? "<p>Healthy comes from the inspection. The earlier features remain [1, 0]. This practice record stays outside both lab datasets.</p>"
              : "<p>High vibration is an input. An inspection found no fault, so Healthy is the label. Try again with the same record.</p>",
          );
          buttons([
            ["Try again", labelRecord],
            ["Back to lesson", lesson],
          ]);
        },
      ]),
    );
  }

  function experiment() {
    validateSplit(training, validation);
    show(
      "Classify fictional engine readings",
      `
      <p>These synthetic examples use two binary inputs, high vibration and high heat. An inspection supplies the Fault or Healthy label. This toy dataset does not represent a real fleet.</p>
      <details id="classifier-training"><summary>Training · ${training.length} labelled records</summary>${datasetTable(training)}</details>
      <details id="classifier-heldout"><summary>Validation · ${validation.length} separate records</summary>${datasetTable(validation)}
      <p>Validation IDs differ from all training IDs. Similar feature pairs can recur because there are only four possible input patterns. The model receives only the two features. The validation inspection labels stay in the display layer, where they are used afterwards to count errors.</p></details>
      <div id="classifier-hand"></div>
      <p>Optional local scikit-learn, Python and their dependencies require about 43 MB when uncached. They download on request.</p>
      <button id="classifier-fit">Fit both models</button><button id="classifier-stop" disabled>Stop fitting</button>
      <p id="classifier-fit-status" role="status"></p><div id="classifier-output"></div>`,
    );
    const status = body.querySelector("#classifier-fit-status");
    const output = body.querySelector("#classifier-output");
    const fit = body.querySelector("#classifier-fit");
    const stop = body.querySelector("#classifier-stop");
    body.querySelector("#classifier-hand").innerHTML = manualTable();
    let worker, timeout;
    function cleanup() {
      worker?.terminate();
      worker = undefined;
      clearTimeout(timeout);
    }
    onCleanup(cleanup);
    function finish(message) {
      cleanup();
      fit.disabled = false;
      stop.disabled = true;
      status.textContent = message;
    }
    stop.onclick = () => finish("Fit stopped.");
    fit.onclick = () => {
      fit.disabled = true;
      stop.disabled = false;
      status.textContent = "Loading local Python and scikit-learn…";
      const pending = (worker = new Worker("classifier-worker.js"));
      timeout = setTimeout(
        () =>
          finish(
            "Stopped after 90 seconds. Retry when the local runtime is available.",
          ),
        90000,
      );
      pending.onerror = () =>
        finish("The local classifier worker could not start.");
      pending.onmessage = ({ data }) => {
        if (pending !== worker) return;
        if (data.error) return finish(data.error);
        try {
          for (const key of Object.keys(modelLabels)) {
            const run = data.result.models[key];
            verifyProbabilities(run.classes, run.validation, validation.length);
            verifyProbabilities(run.classes, run.probes, probeRows.length);
          }
          if (
            data.result.fitCount !== training.length ||
            data.result.validationCount !== validation.length
          )
            throw new RangeError(
              "The classifier did not preserve the training and validation split.",
            );
          const expected = manualPrediction(training, [1, 1]).find(
            (item) => item.label === "Fault",
          ).probability;
          const bayes = data.result.models.bayes;
          if (
            Math.abs(
              bayes.probes[3][bayes.classes.indexOf("Fault")] - expected,
            ) > 1e-10
          )
            throw new RangeError(
              "The fitted Bayes example disagreed with the hand calculation.",
            );
          fitted = data.result;
          finish("Both models fitted locally. Manual Bayes example agrees.");
          models();
        } catch (error) {
          finish(error.message);
        }
      };
      const unlabeled = validation.map(({ id, vibration, heat }) => ({
        id,
        vibration,
        heat,
      }));
      pending.postMessage({
        training,
        validation: unlabeled,
        probes: probeRows,
      });
    };
    if (fitted) {
      status.textContent = "Showing the fitted models from this session.";
      models();
    }
    buttons([
      ["Back to lesson", lesson],
      ["Check your reasoning", predict],
    ]);
    function models() {
      output.innerHTML = `
        <p>Local CPython ${fitted.python} · scikit-learn ${fitted.sklearn}. Each model fit ${fitted.fitCount} records and predicted ${fitted.validationCount} held-out feature rows.</p>
        <details><summary>Inspect the model calls</summary>
          <pre class="repeat-code"><code>from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import BernoulliNB
logistic = LogisticRegression(solver="liblinear", random_state=0)
bayes = BernoulliNB(alpha=1.0, binarize=None)
logistic.fit(x_train, y_train)
bayes.fit(x_train, y_train)
logistic_scores = logistic.predict_proba(x_validation)
bayes_scores = bayes.predict_proba(x_validation)</code></pre>
          <p>Imports give access to the model classes. The constructors set up the models. fit learns from feature rows and labels. Logistic regression fits weights and an intercept. BernoulliNB estimates binary feature likelihoods, with alpha adding one count for each possible state. binarize=None uses the supplied zeros and ones. predict_proba takes feature rows without labels.</p>
        </details>
        <details id="classifier-parameters"><summary>Inspect the learned parameters</summary>
          <p>Logistic regression models the score for the second class in its learned order, ${fitted.models.logistic.classes[1]}.
          Its intercept is ${fitted.models.logistic.parameters.intercept.toFixed(3)}. The weights for vibration and heat are
          ${fitted.models.logistic.parameters.weights.map((value) => value.toFixed(3)).join(" and ")}.
          The sigmoid gives that class’s estimate and the other class gets the complement.</p>
          ${fitted.models.bayes.classes
            .map(
              (
                label,
                i,
              ) => `<p>Naive Bayes · ${label} prior ${pct(fitted.models.bayes.parameters.priors[i])}.
          High vibration and high heat likelihoods within this label are
          ${fitted.models.bayes.parameters.highLikelihoods[i].map(pct).join(" and ")}.</p>`,
            )
            .join("")}
        </details>
        <h3>Try a new feature pair</h3><div class="classify-fields">${featureNames.map((name, i) => `<label>${name}<select data-feature="${i}"><option value="0" ${!probe[i] ? "selected" : ""}>No</option><option value="1" ${probe[i] ? "selected" : ""}>Yes</option></select></label>`).join("")}</div>
        <div id="classifier-probe"></div>
        <h3>Check held-out decisions</h3><div class="classify-fields">
        <label>Validation model<select id="classifier-model">${Object.entries(
          modelLabels,
        )
          .map(
            ([key, title]) =>
              `<option value="${key}" ${key === modelName ? "selected" : ""}>${key === "bayes" ? "Naive Bayes" : title}</option>`,
          )
          .join("")}</select></label>
        <label>Flag threshold (%)<input type="range" min="0" max="100" value="${threshold}" id="classifier-threshold"><output id="classifier-cutoff"></output></label></div>
        <div id="classifier-validation"></div>
        <p>Scores stay fixed as the threshold changes. Exploring the threshold on these records makes this a validation comparison. A final performance claim would need fresh untouched records. The displayed scores can be wrong or poorly calibrated.</p>
        <button id="classifier-export">Export validation comparison</button>`;
      const chosen = output.querySelector("#classifier-model");
      const slider = output.querySelector("#classifier-threshold");
      output.querySelectorAll("[data-feature]").forEach((select) => {
        select.onchange = () => {
          probe[Number(select.dataset.feature)] = Number(select.value);
          renderProbe();
        };
      });
      function renderProbe() {
        const index = probe[0] * 2 + probe[1];
        output.querySelector("#classifier-probe").innerHTML =
          `<table class="prob-table"><caption>predict_proba for the selected features</caption><thead><tr><th scope="col">Model</th><th scope="col">Learned class order</th><th scope="col">Probability row</th></tr></thead>
          <tbody>${Object.keys(modelLabels)
            .map((key) => {
              const run = fitted.models[key];
              return `<tr><th scope="row">${modelLabels[key]}</th><td>${run.classes.join(" · ")}</td><td>${run.probes[index].map(pct).join(" · ")}</td></tr>`;
            })
            .join(
              "",
            )}</tbody></table><p>Each row sums to 100% before display rounding. The Fault column is found by its label.</p>`;
      }
      function renderScores() {
        const selected = fitted.models[modelName];
        const { counts, rows } = assess(
          selected.classes,
          selected.validation,
          validation,
          threshold / 100,
        );
        output.querySelector("#classifier-cutoff").textContent =
          threshold + "%";
        slider.setAttribute("aria-valuetext", threshold + " percent");
        const view = output.querySelector("#classifier-validation");
        view.innerHTML = `<p id="classification-counts" role="status">True flags ${counts.tp} · False alarms ${counts.fp} · Missed faults ${counts.fn} · Correct clears ${counts.tn}</p>
          <table class="prob-table"><caption>Validation decisions at a ${threshold}% threshold</caption><thead><tr><th scope="col">Record</th><th scope="col">Actual label</th><th scope="col">P(Fault)</th><th scope="col">Decision</th></tr></thead>
          <tbody>${rows.map((row) => `<tr><th scope="row">${row.id}</th><td>${row.label}</td><td>${pct(row.score)}</td><td>${row.flagged ? "Flag" : "Clear"}</td></tr>`).join("")}</tbody></table>`;
      }
      chosen.onchange = () => {
        modelName = chosen.value;
        renderScores();
      };
      slider.oninput = () => {
        threshold = Number(slider.value);
        renderScores();
      };
      output.querySelector("#classifier-export").onclick = () =>
        download(
          {
            version: 1,
            dataset: "fictional engines v1",
            trainingIds: training.map((row) => row.id),
            fit: fitted,
            selectedModel: modelName,
            threshold,
            validation: assess(
              fitted.models[modelName].classes,
              fitted.models[modelName].validation,
              validation,
              threshold / 100,
            ),
          },
          "odds-classifier-validation",
        );
      renderProbe();
      renderScores();
    }
  }

  function predict() {
    show(
      "Use the learned class order",
      "<p>A model reports classes [Healthy, Fault] and gives the probability row [0.25, 0.75]. Will a 75% threshold flag the engine?</p>",
    );
    buttons(
      ["Flag at 75%", "Clear at 75%"].map((answer, index) => [
        answer,
        () => {
          log("Classification thresholds", "Multiple choice", index === 0);
          show(
            "Check the decision",
            index === 0
              ? "<p>Fault is the second column here. Its 75% score meets the inclusive threshold.</p>"
              : "<p>First locate Fault in the class list. Its score is 0.75. Equality meets the >= rule, so the engine is flagged. Try again.</p>",
          );
          buttons([
            ["Try again", predict],
            ["Open the classifier lab", experiment],
            ["Transfer to Python", () => work(22)],
          ]);
        },
      ]),
    );
  }

  lesson();
}

function manualTable() {
  const math = manualPrediction(training, [1, 1]);
  return `<details id="classifier-hand-example" open><summary>Work out the 75% prediction by hand</summary><p>For a probe high on both features, count matching values within each training label. Add one to the matching count and two to the group size, one for each binary state.</p>
    <ul>${math.map((item) => `<li>${item.label} · prior ${item.size}/8 × (${item.matches[0]} + 1)/(${item.size} + 2) × (${item.matches[1]} + 1)/(${item.size} + 2)</li>`).join("")}</ul>
    <p>Normalize the Fault weight by dividing it by the sum of both weights. The estimate is ${pct(math[0].probability)}. Fitting BernoulliNB with this data and smoothing reproduces the calculation.</p></details>`;
}

function datasetTable(rows) {
  return `<table class="prob-table"><thead><tr><th scope="col">Record</th><th scope="col">Vibration</th><th scope="col">Heat</th><th scope="col">Inspection</th></tr></thead><tbody>
    ${rows
      .map(
        (row) =>
          `<tr><th scope="row">${row.id}</th>${features(row)
            .map((value) => `<td>${level(value)}</td>`)
            .join("")}<td>${row.label}</td></tr>`,
      )
      .join("")}</tbody></table>`;
}
