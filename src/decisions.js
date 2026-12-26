import { decisionLessons } from "./decision-lessons.js";
import { evaluateMission, missionDefaults } from "./decision-model.js";

const history = [];
let savedScenario;
const fuel = (hundredths) =>
  (hundredths / 100).toLocaleString("en", { maximumFractionDigits: 2 });

function recommendation({ preferred }) {
  if (!preferred.length)
    return "Neither route meets the risk threshold. Revisit the plan or obtain more fuel.";
  if (preferred.length > 1)
    return "Tie. Both eligible routes have the same expected fuel cost. Compare their risks or collect more information.";
  return `${preferred[0]} is preferred by this rule. It has the lowest expected fuel among the eligible routes.`;
}

export function decisionLab({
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
  let settings = { ...(history.at(-1)?.settings ?? missionDefaults) };

  function lesson() {
    const item = decisionLessons[stage];
    remember(stage);
    log(item.topic, "Viewed");
    show(
      "Decision Laboratory",
      `<label>Choose a lesson<select id="decision-lesson">${decisionLessons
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
      ["Open the mission planner", planner],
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
      ...(stage < decisionLessons.length - 1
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
      ...(stage >= 1
        ? [
            ["Check your calculation", predict],
            ["Repair a Python function", () => work(13)],
          ]
        : []),
    ]);
  }

  async function inspect() {
    const item = decisionLessons[stage];
    show(
      item.title + " · CPython replay",
      '<div id="decision-trace">Loading recording…</div>',
    );
    const panel = body.querySelector("#decision-trace");
    let timer;
    function pause() {
      clearInterval(timer);
      timer = undefined;
      const play = panel.querySelector("[data-play]");
      if (play) play.textContent = "Play";
    }
    onCleanup(pause);
    try {
      const response = await fetch("decision-reference.json");
      if (!response.ok) throw new Error("Recording unavailable");
      const { version, recordings } = await response.json();
      if (!panel.isConnected) return;
      const frames = recordings[stage];
      panel.innerHTML = `<p>Recorded in CPython ${version}. A line event shows state before the line runs. Call and return events show what crosses the function boundary.</p>
        <pre class="repeat-code"></pre><p id="decision-step" aria-live="polite"></p><p id="decision-state"></p>
        <div class="repeat-controls"><button>Restart</button><button>Previous</button><button data-play>Play</button><button>Next</button>
        <select aria-label="Replay speed"><option value="1100">1×</option><option value="550">2×</option><option value="2200">0.5×</option></select></div>
        <details><summary>Execution history</summary><ol></ol></details>`;
      const [restart, previous, play, next, speed] =
        panel.querySelector(".repeat-controls").children;
      let cursor = 0;
      let logged = false;
      function render() {
        const { line, state, output, event, scope, value } = frames[cursor];
        const before =
          frames.slice(0, cursor).findLast((frame) => frame.scope === scope)
            ?.state ?? {};
        const heading =
          event === "call"
            ? `Call ${scope}. The arguments now have local parameter names.`
            : value
              ? `Return ${value[1]} (${value[0]}) from ${scope}. Execution resumes at the caller.`
              : event === "return"
                ? "The program has ended."
                : item.notes[line - 1];
        panel.querySelector("pre").replaceChildren(
          ...item.code.split("\n").map((code, i) => {
            const row = document.createElement("code");
            row.textContent = `${i + 1}  ${code}`;
            if (line === i + 1 && (event !== "return" || value))
              row.setAttribute("aria-current", "step");
            return row;
          }),
        );
        panel.querySelector("#decision-step").textContent =
          `Step ${cursor + 1} of ${frames.length} · ${heading}`;
        panel.querySelector("#decision-state").textContent = [
          scope === "<module>" ? "Outside the function" : `Inside ${scope}`,
          ...Object.entries(state).map(
            ([name, [type, current]]) =>
              `${name} (${type}) · ${before[name]?.[1] ?? "undefined"} → ${current}`,
          ),
          `Output · ${output.trim() || "empty"}`,
        ].join("\n");
        panel.querySelector("ol").replaceChildren(
          ...frames.slice(0, cursor + 1).map((frame) => {
            const entry = document.createElement("li");
            entry.textContent =
              frame.event === "line"
                ? `Before line ${frame.line}`
                : frame.scope === "<module>"
                  ? "Program ended"
                  : `${frame.event === "call" ? "Call" : "Return from"} ${frame.scope}`;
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
      render();
      buttons([
        ["Back to lesson", lesson],
        ["Open the mission planner", planner],
      ]);
    } catch {
      panel.textContent = "The recording could not load. Reload and try again.";
    }
  }

  function planner() {
    show(
      "Plan a probe route",
      `<p>A probe can fly a direct route or take a sheltered route. Choose the forecast, fuel costs and risk rule, then compare the options.</p>
      <form id="decision-form"><fieldset><legend>Forecast and costs</legend><div class="decision-fields">
        ${input("storm", "Storm chance (%)")}
        ${input("clearFuel", "Direct fuel in clear weather")}
        ${input("stormFuel", "Direct fuel in a storm")}
        ${input("steadyFuel", "Sheltered fuel in any weather")}
      </div></fieldset><fieldset><legend>Decision rule</legend><div class="decision-fields">
        ${input("fuelLimit", "Available fuel (units)")}
        ${input("riskLimit", "Maximum over-limit chance (%)")}
      </div></fieldset><button>Evaluate routes</button><button type="button" id="mission-pin">Save as baseline</button></form>
      <p id="mission-error" role="alert"></p><div id="mission-results"></div>
      <p>The forecast and costs are assumptions for this fictional plan. Expected fuel is a weighted average. Qualifying can still mean some trips exceed available fuel. Set the risk threshold to zero to exclude any route with a positive over-limit chance under this model.</p>
      <details id="mission-history-group"><summary>Decision history</summary><ol id="mission-history"></ol><button id="mission-export">Export mission decisions</button></details>`,
    );
    function input(name, label) {
      return `<label>${label}<input name="${name}" type="number" required min="0" max="100" value="${settings[name]}"></label>`;
    }
    const form = body.querySelector("form");
    const results = body.querySelector("#mission-results");
    const error = body.querySelector("#mission-error");
    function render(result) {
      results.innerHTML = `<p id="mission-preferred" role="status">${recommendation(result)}</p>
        <table class="prob-table"><caption>Compare options under the current assumptions</caption>
        <thead><tr><th scope="col">Route</th><th scope="col">Expected fuel</th><th scope="col">Over-limit chance</th><th scope="col">Rule</th></tr></thead>
        <tbody>${result.routes.map((route) => `<tr><th scope="row">${route.name}</th><td>${fuel(route.expectedHundredths)} units</td><td>${route.risk}%</td><td>${route.eligible ? "Eligible" : "Excluded"}</td></tr>`).join("")}</tbody></table>
        <details><summary>Inspect the calculations</summary>
        ${result.routes
          .map(
            (route) => `<h3>${route.name}</h3><p>${route.outcomes
              .map(
                ({ label, chance, cost }) =>
                  `${label}: ${chance}% × ${cost} units`,
              )
              .join(
                " + ",
              )} = ${fuel(route.expectedHundredths)} expected units.</p>
          <p>Add the chances of outcomes whose cost is more than ${settings.fuelLimit} units. Total risk is ${route.risk}%. The threshold is ${settings.riskLimit}%.</p>`,
          )
          .join("")}</details>
        ${savedScenario ? '<div id="mission-baseline"></div>' : ""}`;
      if (savedScenario) {
        const previous = savedScenario.result;
        results.querySelector("#mission-baseline").innerHTML =
          `<h3>Saved baseline</h3>
          <p>Storm ${savedScenario.settings.storm}% · available fuel ${savedScenario.settings.fuelLimit} · risk threshold ${savedScenario.settings.riskLimit}%</p>
          <p>${previous.routes.map((route) => `${route.name}: ${fuel(route.expectedHundredths)} units expected, ${route.risk}% over-limit chance`).join(" · ")}</p>
          <p>${recommendation(previous)}</p>`;
      }
      const list = body.querySelector("#mission-history");
      list.replaceChildren(
        ...history
          .slice()
          .reverse()
          .map(({ settings: recorded, result: decision }) => {
            const item = document.createElement("li");
            item.textContent = `Storm ${recorded.storm}% · fuel ${recorded.fuelLimit} · threshold ${recorded.riskLimit}% · ${decision.preferred.join(" / ") || "No qualifying route"}`;
            return item;
          }),
      );
      body.querySelector("#mission-export").disabled = !history.length;
    }
    function evaluate() {
      const next = Object.fromEntries(
        Object.keys(missionDefaults).map((key) => [
          key,
          form.elements[key].valueAsNumber,
        ]),
      );
      const result = evaluateMission(next);
      settings = next;
      const entry = { settings, result };
      history.push(entry);
      if (history.length > 20) history.shift();
      return entry;
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      try {
        render(evaluate().result);
        error.textContent = "";
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    body.querySelector("#mission-pin").onclick = () => {
      if (!form.reportValidity()) return;
      try {
        savedScenario = evaluate();
        render(savedScenario.result);
        error.textContent = "";
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    body.querySelector("#mission-export").onclick = () =>
      download(
        { version: 1, baseline: savedScenario ?? null, decisions: history },
        "odds-mission-decisions",
      );
    render(evaluateMission(settings));
    buttons([
      ["Back to lesson", lesson],
      ["Check your calculation", predict],
    ]);
  }

  function predict() {
    show(
      "Calculate expected fuel",
      '<p>A route costs 2 units in clear weather and 10 in a storm. The weather model says 25% storm. Enter the expected fuel in units.</p><form id="decision-check"><label>Expected fuel<input type="number" name="answer" min="0" max="100" step="any" required></label><button>Check forecast</button></form><p role="status"></p>',
    );
    const form = body.querySelector("form");
    form.onsubmit = (event) => {
      event.preventDefault();
      const correct = form.elements.answer.valueAsNumber === 4;
      log("Expected value", "Calculation", correct);
      body.querySelector("[role=status]").textContent = correct
        ? "0.75 × 2 + 0.25 × 10 = 4. The weighted average is 4 fuel units."
        : "The weights are 75% clear and 25% storm. Try multiplying each fuel cost by its own weight, then adding. With equal chances, a smaller example is 0.5 × 2 + 0.5 × 4 = 3.";
    };
    buttons([
      ["Back to lesson", lesson],
      ["Open the mission planner", planner],
      ["Transfer to Python", () => work(14)],
    ]);
  }

  lesson();
}
