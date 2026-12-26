import { evidenceLessons } from "./evidence-lessons.js";
import {
  barShare,
  engineCohort,
  engineDefaults,
  engineTotal,
  faultShare,
  initialBelief,
  parseRate,
  percentage,
  rateScale,
  sensorUpdate,
} from "./evidence-model.js";

const count = (thousandths) =>
  (thousandths / rateScale).toLocaleString("en", { maximumFractionDigits: 3 });
const rate = (tenths) =>
  (tenths / 10).toLocaleString("en", { maximumFractionDigits: 1 }) + "%";

function mix(fault, healthy, label) {
  const total = fault + healthy;
  return `<div class="evidence-mix"><p>${label}</p>
    <div class="evidence-bar" aria-hidden="true"><span style="width:${barShare(fault, total)}%"></span></div>
    <div class="evidence-legend"><span>Fault · ${percentage(fault, total)}</span><span>Healthy · ${percentage(healthy, total)}</span></div></div>`;
}

let settings = { ...engineDefaults };
let belief = initialBelief(settings.prevalence);
let reports = [];

export function evidenceLab({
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
    const item = evidenceLessons[stage];
    remember(stage);
    log(item.topic, "Viewed");
    show(
      "Bayesian Evidence Laboratory",
      `<label>Choose a lesson<select id="evidence-lesson">${evidenceLessons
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
      ["Explore the engine cohort", cohort],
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
      ...(stage < evidenceLessons.length - 1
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
      ...(stage >= 3
        ? [
            ["Check your reasoning", predict],
            ["Repair a Bayes calculation", () => work(17)],
          ]
        : []),
    ]);
  }

  async function inspect() {
    const item = evidenceLessons[stage];
    const index = stage;
    show(
      item.title + " · CPython replay",
      '<div id="evidence-trace">Loading recording…</div>',
    );
    const panel = body.querySelector("#evidence-trace");
    let timer;
    onCleanup(() => clearInterval(timer));
    try {
      const response = await fetch("evidence-reference.json");
      if (!response.ok) throw new Error("Recording unavailable");
      const { recordings, version } = await response.json();
      if (!panel.isConnected) return;
      const events = recordings[index];
      panel.innerHTML = `<p>Recorded in CPython ${version}. State appears before the highlighted line.</p>
        <pre class="repeat-code"></pre><p id="evidence-step" aria-live="polite"></p><p id="evidence-state"></p>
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
        panel.querySelector("#evidence-step").textContent =
          `Step ${step + 1} of ${events.length} · ${line ? item.notes[line - 1] : "The program ended."}`;
        panel.querySelector("#evidence-state").textContent = [
          ...Object.entries(state).map(
            ([name, [type, value]]) =>
              `${name} (${type}) · ${before[name]?.[1] ?? "undefined"} → ${value}`,
          ),
          `Output · ${output.trim() || "empty"}`,
        ].join("\n");
        panel.querySelector("ol").replaceChildren(
          ...events.slice(0, step + 1).map(([line]) => {
            const entry = document.createElement("li");
            entry.textContent = line ? `Before line ${line}` : "Program ended";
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
        ["Explore the engine cohort", cohort],
      ]);
    } catch {
      panel.textContent = "The recording could not load. Reload and retry.";
    }
  }

  function field(key, label, value = settings[key]) {
    return `<label>${label}<input name="${key}" inputmode="decimal" maxlength="5" required value="${value / 10}"></label>`;
  }

  function resetReports() {
    belief = initialBelief(settings.prevalence);
    reports = [];
  }

  function cohort() {
    show(
      "Read a fleet warning",
      `<p>Start with ${engineTotal.toLocaleString("en")} fictional engines. Change the assumptions and follow the two groups through the same sensor.</p>
      <form id="evidence-cohort-form"><div class="evidence-fields">
        ${field("prevalence", "Fault prevalence (%)")}
        ${field("sensitivity", "Sensitivity (%)")}
        ${field("falsePositive", "False positive rate (%)")}
      </div><button>Update cohort</button></form>
      <p id="cohort-error" role="alert"></p><div id="cohort-result"></div>
      <details><summary>How to read these numbers</summary><p>These are expected counts under your assumptions. A fractional count is an average over comparable cohorts. The lab displays percentages rounded to two decimal places. Changing the cohort starts a fresh evidence sequence.</p></details>`,
    );
    const form = body.querySelector("form");
    const error = body.querySelector("#cohort-error");
    const result = body.querySelector("#cohort-result");
    function render() {
      const {
        fault,
        healthy,
        trueWarnings,
        falseWarnings,
        missed,
        clear,
        warnings,
        quiet,
      } = engineCohort(settings);
      result.innerHTML = `
        <h3>1 · Split the starting population</h3>
        <p><b>${count(fault)} faulty</b> and <b>${count(healthy)} healthy</b>. Fault prevalence is the prior.</p>
        ${mix(BigInt(fault), BigInt(healthy), "Before the sensor reports")}
        <h3>2 · Apply the sensor likelihoods</h3>
        <p>Faulty: ${count(fault)} × ${rate(settings.sensitivity)} gives ${count(trueWarnings)} true warnings.</p>
        <p>Healthy: ${count(healthy)} × ${rate(settings.falsePositive)} gives ${count(falseWarnings)} false warnings.</p>
        <table class="prob-table"><caption>Expected checks in a cohort of 10,000</caption>
          <thead><tr><th scope="col">Condition</th><th scope="col">Warning</th><th scope="col">No warning</th><th scope="col">Total</th></tr></thead>
          <tbody><tr><th scope="row">Fault</th><td>${count(trueWarnings)}</td><td>${count(missed)}</td><td>${count(fault)}</td></tr>
          <tr><th scope="row">Healthy</th><td>${count(falseWarnings)}</td><td>${count(clear)}</td><td>${count(healthy)}</td></tr>
          <tr><th scope="row">Total</th><td>${count(warnings)}</td><td>${count(quiet)}</td><td>10,000</td></tr></tbody></table>
        <p>${count(missed)} missed faults (false negatives) and ${count(clear)} quiet healthy engines (true negatives).</p>
        <h3>3 · Normalize within the reported group</h3>
        <p>${count(trueWarnings)} + ${count(falseWarnings)} = ${count(warnings)} warnings. Their share of the whole cohort is the evidence probability, ${percentage(BigInt(warnings), BigInt(engineTotal * rateScale))}.</p>
        <p id="cohort-posterior" role="status">${warnings ? `Fault given warning · ${count(trueWarnings)} / ${count(warnings)} · ${percentage(BigInt(trueWarnings), BigInt(warnings))}` : "Fault given warning is undefined because no warnings are possible in this model."}</p>
        ${warnings ? mix(BigInt(trueWarnings), BigInt(falseWarnings), "Among warning cases") : ""}
        <p>${quiet ? `Fault given no warning · ${count(missed)} / ${count(quiet)} · ${percentage(BigInt(missed), BigInt(quiet))}` : "Fault given no warning is undefined because quiet reports are impossible in this model."}</p>`;
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      try {
        settings = Object.fromEntries(
          Object.keys(engineDefaults).map((key) => [
            key,
            parseRate(form.elements[key].value),
          ]),
        );
        resetReports();
        error.textContent = "";
        render();
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    render();
    buttons([
      ["Open sequential updates", sequence],
      ["Back to lesson", lesson],
      ["Check your reasoning", predict],
    ]);
  }

  function sequence() {
    show(
      "Update one engine with new evidence",
      `
      <p>Start at the cohort’s fault prevalence of ${rate(settings.prevalence)}. Each fresh report uses the current posterior as its prior.</p>
      <p>Use a separate sensor measurement only if its errors are independent of earlier errors given fault or health and the engine condition stays fixed. A copied report adds no information. An AI system combining sensors needs to account for shared noise and changing equipment state.</p>
      <form id="evidence-sequence-form"><div class="evidence-fields">
        ${field("sensitivity", "New sensor sensitivity (%)")}
        ${field("falsePositive", "New sensor false positive rate (%)")}
      </div><button name="report" value="warning">Add warning</button><button name="report" value="quiet">Add no warning</button></form>
      <button id="evidence-copy">Copy the last report</button><button id="evidence-undo">Undo last</button><button id="evidence-reset">Restart sequence</button>
      <p id="sequence-error" role="alert"></p><div id="sequence-result"></div>
      <details id="evidence-history-group"><summary>Report history</summary><ol id="evidence-history"></ol><button id="evidence-export">Export report history</button></details>`,
    );
    const form = body.querySelector("form");
    const error = body.querySelector("#sequence-error");
    const status = body.querySelector("#sequence-result");
    const copy = body.querySelector("#evidence-copy");
    const undo = body.querySelector("#evidence-undo");
    const exportButton = body.querySelector("#evidence-export");
    function render() {
      const latest = reports.at(-1);
      const detail = latest?.kind === "fresh" ? latest.update : null;
      status.innerHTML = `<p id="sequence-posterior" role="status">Last valid fault probability · ${faultShare(belief)}</p>
        ${
          detail
            ? `<h3>Inspect this update</h3><p>Prior fault probability · ${faultShare(detail.before)}</p>
          <p>Fault branch: prior fault share × ${rate(detail.faultRate)} likelihood = ${percentage(detail.weighted.fault, detail.evidenceDenominator)} joint chance.<br>Healthy branch: prior healthy share × ${rate(detail.healthyRate)} likelihood = ${percentage(detail.weighted.healthy, detail.evidenceDenominator)} joint chance.</p>
          <p>Evidence probability · ${percentage(detail.evidenceNumerator, detail.evidenceDenominator)}. This is the sum of those two products.</p>
          ${
            detail.posterior
              ? mix(
                  detail.posterior.fault,
                  detail.posterior.healthy,
                  "Posterior · divide each branch by the evidence probability",
                )
              : "<p>Posterior undefined. Neither branch can produce this report. The last valid belief is kept. Undo the report or restart before adding evidence.</p>"
          }`
            : latest?.kind === "copy"
              ? `<p>Copied report ${latest.source}. The fault probability stays the same.</p>`
              : ""
        }`;
      const blocked = latest?.kind === "fresh" && !latest.update.posterior;
      for (const button of form.querySelectorAll("button"))
        button.disabled = blocked || reports.length >= 12;
      copy.disabled = blocked || reports.length === 0 || reports.length >= 12;
      undo.disabled = exportButton.disabled = !reports.length;
      body.querySelector("#evidence-history").replaceChildren(
        ...reports.map((report, i) => {
          const item = document.createElement("li");
          if (report.kind === "copy") {
            item.textContent = `${i + 1} · Copy of report ${report.source} · no update · ${faultShare(report.after)}`;
          } else {
            const { sensitivity, falsePositive } = report.profile;
            item.textContent = `${i + 1} · ${report.warning ? "Warning" : "No warning"} · sensitivity ${rate(sensitivity)}, false positives ${rate(falsePositive)} · ${report.update.posterior ? faultShare(report.after) : "impossible report"}`;
          }
          return item;
        }),
      );
      if (reports.length >= 12)
        status.insertAdjacentHTML(
          "beforeend",
          "<p>Sequence limit reached. Export, undo or restart to continue.</p>",
        );
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      try {
        const profile = {
          sensitivity: parseRate(form.elements.sensitivity.value),
          falsePositive: parseRate(form.elements.falsePositive.value),
        };
        const warning = event.submitter?.value !== "quiet";
        const update = sensorUpdate(belief, profile, warning);
        belief = update.posterior ?? belief;
        reports.push({
          kind: "fresh",
          profile,
          warning,
          update,
          after: belief,
        });
        error.textContent = "";
        render();
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    copy.onclick = () => {
      const source =
        reports.findLastIndex((report) => report.kind === "fresh") + 1;
      reports.push({ kind: "copy", source, after: belief });
      error.textContent = "";
      render();
    };
    undo.onclick = () => {
      reports.pop();
      belief = reports.at(-1)?.after ?? initialBelief(settings.prevalence);
      error.textContent = "";
      render();
    };
    body.querySelector("#evidence-reset").onclick = () => {
      resetReports();
      error.textContent = "";
      render();
    };
    exportButton.onclick = () =>
      download(
        JSON.parse(
          JSON.stringify(
            {
              version: 1,
              assumption:
                "Fresh reports are conditionally independent given a fixed engine state.",
              rateScale,
              initial: settings,
              reports,
            },
            (_, value) =>
              typeof value === "bigint" ? value.toString() : value,
          ),
        ),
        "odds-evidence-reports",
      );
    render();
    buttons([
      ["Back to cohort", cohort],
      ["Back to lesson", lesson],
    ]);
  }

  function predict() {
    show(
      "What does a warning tell you?",
      "<p>A sensor flags 95 of 100 faulty engines. It also flags 495 healthy engines. If you choose one of the flagged engines, how often does it actually have a fault?</p>",
    );
    buttons(
      ["95 / 100", "95 / 590", "495 / 590"].map((answer, index) => [
        answer,
        () => {
          log("Posterior probability", "Multiple choice", index === 1);
          show(
            "Check the denominator",
            index === 1
              ? "<p>You started within the warning group. There are 590 warnings and 95 genuine faults among them, so the posterior is about 16.10%.</p>"
              : "<p>Start with all warnings. In a smaller group with one faulty warning and three false warnings, the share would be 1 / 4. Here use 95 divided by 95 + 495. Try again.</p>",
          );
          buttons([
            ["Try again", predict],
            ["Back to cohort", cohort],
            ["Transfer to Python", () => work(18)],
          ]);
        },
      ]),
    );
  }

  lesson();
}
