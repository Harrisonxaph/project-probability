import { rescueLessons } from "./rescue-lessons.js";
import {
  WIDTH,
  checkMission,
  coordinate,
  defaults,
  highest,
  policies,
  scan,
  startMission,
} from "./rescue-model.js";

const percent = (value) => (value * 100).toFixed(2) + "%";
const names = {
  random: "Random",
  rule: "Course-following",
  probability: "Probability-guided",
};
const coord = (index) => coordinate(index).join(", ");
const fields = [
  ["seed", "Mission seed", 0, 4294967295],
  ["fuel", "Estimated movement turns left", 0, 5],
  ["reliability", "Signal accuracy per axis (%)", 0, 100],
  ["contact", "Contact chance per turn (%)", 0, 100],
  ["scans", "Search credits", 1, 8],
];
let settings = { ...defaults };
let savedComparison;

export function rescueLab({
  show,
  body,
  buttons,
  log,
  work,
  download,
  onCleanup,
  resume,
  remember,
  qualified,
}) {
  let index = resume;
  function lesson() {
    const [title, topic, story, maths] = rescueLessons[index];
    remember(index);
    log(topic, "Viewed");
    show(
      "Spacecraft Search and Rescue",
      `<label>Choose a brief<select id="rescue-lesson">${rescueLessons.map(([name], i) => `<option value="${i}" ${i === index ? "selected" : ""}>${name}</option>`).join("")}</select></label>
      <h3>${title}</h3><p>${story}</p><p>${maths}</p>`,
    );
    body.querySelector("select").onchange = (event) => {
      index = Number(event.target.value);
      lesson();
    };
    buttons([
      ["Step through Python", inspect],
      ["Open the search mission", mission],
      ["Compare search policies", comparison],
      ...(index
        ? [
            [
              "Previous brief",
              () => {
                index--;
                lesson();
              },
            ],
          ]
        : []),
      ...(index < rescueLessons.length - 1
        ? [
            [
              "Next brief",
              () => {
                index++;
                lesson();
              },
            ],
          ]
        : []),
      ["Qualification", qualification],
    ]);
  }

  async function inspect() {
    const [title, topic, , , source, notes] = rescueLessons[index];
    const current = index;
    show(
      title + " · CPython replay",
      '<div id="rescue-python">Loading recording…</div>',
    );
    const panel = body.querySelector("#rescue-python");
    let timer;
    onCleanup(() => clearInterval(timer));
    try {
      const response = await fetch("rescue-reference.json");
      if (!response.ok) throw Error("Recording unavailable");
      const { recordings, version } = await response.json();
      if (!panel.isConnected) return;
      const events = recordings[current];
      panel.innerHTML = `<p>Recorded in CPython ${version}. Values appear before the highlighted line runs.</p>
        <pre class="repeat-code"></pre><p id="rescue-python-step" aria-live="polite"></p><p id="rescue-python-state"></p>
        <div class="repeat-controls"><button>Restart</button><button>Previous</button><button>Play</button><button>Next</button><select aria-label="Replay speed"><option value="1100">1×</option><option value="550">2×</option><option value="2200">0.5×</option></select></div>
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
          ...source.split("\n").map((text, i) => {
            const code = document.createElement("code");
            code.textContent = `${i + 1}  ${text}`;
            if (line === i + 1) code.setAttribute("aria-current", "step");
            return code;
          }),
        );
        panel.querySelector("#rescue-python-step").textContent =
          `Step ${step + 1} of ${events.length} · ${line ? notes[line - 1] : "The program ended."}`;
        panel.querySelector("#rescue-python-state").textContent = [
          ...Object.entries(state).map(
            ([name, [type, value]]) =>
              `${name} (${type}) · ${before[name]?.[1] ?? "undefined"} → ${value}`,
          ),
          `Output · ${output.trim() || "empty"}`,
        ].join("\n");
        panel.querySelector("ol").replaceChildren(
          ...events.slice(0, step + 1).map(([line]) => {
            const item = document.createElement("li");
            item.textContent = line ? `Before line ${line}` : "Program ended";
            return item;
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
      draw();
      buttons([
        ["Back to briefing", lesson],
        ["Open the search mission", mission],
      ]);
    } catch {
      panel.textContent = "The recording could not load. Reload and retry.";
    }
  }

  const fieldMarkup = (values) =>
    fields
      .map(
        ([name, label, min, max]) =>
          `<label>${label}<input name="${name}" type="number" min="${min}" max="${max}" value="${values[name]}" required></label>`,
      )
      .join("");
  function readForm(form) {
    const value = Object.fromEntries(
      fields.map(([name]) => [name, form.elements[name].valueAsNumber]),
    );
    checkMission(value);
    return value;
  }

  function mission() {
    let game = startMission(settings);
    let frameIndex = null;
    let selected = highest(game.frame.posterior);
    let mode = "signal";
    let timer;
    show(
      "Find the missing probe",
      `
      <p>Last known position (1, 2). The probe was heading east. Use the noisy reports and spend one search credit per scan. Choose a map sector, then confirm the scan.</p>
      <details id="rescue-setup"><summary>Mission settings and restart</summary><form id="rescue-settings"><div class="rescue-fields">${fieldMarkup(settings)}</div>
      <button>Restart mission</button></form></details><div id="rescue-view"></div>
      <div class="repeat-controls" id="rescue-actions"><button>Scan selected sector</button><button>Select most likely</button><button>Previous turn</button><button>Play replay</button><button>Next turn</button><button>Return to live map</button></div>
      <p id="rescue-action-status" role="status"></p><p id="rescue-error" role="alert"></p>
      <details id="rescue-history-group"><summary>Mission log and export</summary><ol id="rescue-log"></ol><button id="rescue-export">Export played turns</button></details>
      <details><summary>Mission model</summary><p>The craft moves east for the configured fuel estimate, with independent one-cell drift on each axis. It then stops. Motion, radio availability, and bearing noise come from the mission seed. Sector scans are perfect in this simulation. An empty scan eliminates the sector only for the current turn. x increases rightward and y increases down.</p></details>`,
    );
    const main = body.querySelector("#rescue-view");
    const status = body.querySelector("#rescue-action-status");
    const error = body.querySelector("#rescue-error");
    const form = body.querySelector("#rescue-settings");
    const [search, suggest, previous, play, next, live] =
      body.querySelector("#rescue-actions").children;
    function pause() {
      clearInterval(timer);
      timer = undefined;
      play.textContent = "Play replay";
    }
    onCleanup(pause);
    function current() {
      return frameIndex === null ? game.frame : game.history[frameIndex];
    }
    function render() {
      const frame = current();
      const last = game.history.at(-1);
      const ended = game.status !== "active";
      const viewing = frameIndex !== null || ended;
      const logEntry = frameIndex !== null ? frame : ended ? last : null;
      const map =
        mode === "prediction"
          ? frame.predicted
          : mode === "miss" && logEntry?.afterMiss
            ? logEntry.afterMiss
            : frame.posterior;
      const readingCell = frame.reading
        ? frame.reading[1] * WIDTH + frame.reading[0]
        : -1;
      const trueCell = ended ? game.scenario.turns[frame.turn].trueCell : -1;
      const flags = (i) =>
        [
          i === readingCell ? "signal" : null,
          i === logEntry?.sector ? "scan" : null,
          i === trueCell ? "actual" : null,
        ]
          .filter(Boolean)
          .join(" ");
      const estimatedFuel = Math.max(0, game.settings.fuel - frame.turn - 1);
      const title = ended
        ? game.status === "found"
          ? "Probe located"
          : "Search credits exhausted"
        : viewing
          ? "Review a played turn"
          : "Search in progress";
      main.innerHTML = `<div class="rescue-brief"><div><small>Mission status</small><h3 id="rescue-title">${title}</h3></div><div><small>Turn ${frame.turn + 1} · ${game.settings.scans - game.history.length} credits left</small>
        <p>Predicted fuel · ${estimatedFuel} movement turns after this turn</p></div></div>
        <p id="rescue-signal">${frame.reading ? `Signal reported sector (${frame.reading.join(", ")}) at ${game.settings.reliability}% per-axis accuracy.` : "No contact this turn. The model keeps its motion prediction."}
        ${frame.evidenceMass === 0 ? " The reading had zero support. The map retains its prediction." : ""}</p>
        ${ended ? `<p id="rescue-truth">Simulated location on this turn · (${coord(trueCell)}).</p>` : ""}
        <label>Map layer<select id="rescue-layer"><option value="signal" ${mode === "signal" ? "selected" : ""}>After signal</option><option value="prediction" ${mode === "prediction" ? "selected" : ""}>Motion prediction</option>
          ${logEntry?.afterMiss ? `<option value="miss" ${mode === "miss" ? "selected" : ""}>After empty scan</option>` : ""}</select></label>
        <div class="tracking-map-scroll"><div class="tracking-grid rescue-grid" style="--tracking-width:${WIDTH}" role="group" aria-label="Search probability map">${map.map((value, i) => `<button data-sector="${i}" data-marks="${flags(i)}" aria-label="Sector ${coord(i)}, ${percent(value)} ${flags(i)}" style="--tracking-mass:${Math.round(value * 100)}%">${coordinate(i).join(",")}<small>${percent(value)}</small></button>`).join("")}</div></div>
        <p class="rescue-key">Cyan outline · signal. Amber outline · scan. Green dot · location revealed after the mission.</p>
        <p id="rescue-sector"></p>`;
      function details() {
        main
          .querySelectorAll("[data-sector]")
          .forEach((button) =>
            button.setAttribute(
              "aria-pressed",
              Number(button.dataset.sector) === selected,
            ),
          );
        const likelihood = frame.likelihoods?.[selected];
        main.querySelector("#rescue-sector").textContent =
          `Sector (${coord(selected)}) · prediction ${percent(frame.predicted[selected])}` +
          (likelihood === undefined
            ? " · no measurement update"
            : ` × likelihood ${percent(likelihood)}; evidence mass ${percent(frame.evidenceMass)}`) +
          ` · belief after signal ${percent(frame.posterior[selected])}` +
          (logEntry?.afterMiss
            ? ` · after empty scan ${percent(logEntry.afterMiss[selected])}`
            : "") +
          ".";
      }
      main.querySelectorAll("[data-sector]").forEach(
        (button) =>
          (button.onclick = () => {
            selected = Number(button.dataset.sector);
            details();
          }),
      );
      main.querySelector("#rescue-layer").onchange = (event) => {
        mode = event.target.value;
        render();
        main.querySelector("#rescue-layer").focus();
      };
      details();
      search.disabled = suggest.disabled = viewing;
      const replayIndex = frameIndex ?? game.history.length;
      previous.disabled = replayIndex === 0;
      next.disabled =
        frameIndex === null || frameIndex >= game.history.length - 1;
      live.disabled = frameIndex === null;
      play.disabled = !game.history.length;
      body.querySelector("#rescue-export").disabled = !game.history.length;
      body.querySelector("#rescue-log").replaceChildren(
        ...game.history.map((entry) => {
          const item = document.createElement("li");
          const replay = document.createElement("button");
          replay.textContent = `Turn ${entry.turn + 1} · scan (${coord(entry.sector)}) · ${entry.found ? "found" : "empty"}`;
          replay.onclick = () => {
            pause();
            frameIndex = entry.turn;
            mode = "signal";
            render();
          };
          item.append(replay);
          return item;
        }),
      );
    }
    search.onclick = () => {
      if (game.status !== "active" || frameIndex !== null) return;
      const was = game.frame.posterior[selected];
      const sector = selected;
      game = scan(game, sector);
      const recorded = game.history.at(-1);
      status.textContent = recorded.found
        ? `Located at (${coord(sector)}). The sector had ${percent(was)} before the scan.`
        : `Empty scan at (${coord(sector)}) with ${percent(was)} before scanning. ${recorded.missConflict ? "The miss conflicts with the model's full mass; the map could not be normalized." : "The missed sector’s probability was zeroed before motion."}`;
      selected =
        game.status === "active" ? highest(game.frame.posterior) : sector;
      mode = "signal";
      render();
    };
    suggest.onclick = () => {
      selected = highest(game.frame.posterior);
      status.textContent = `Selected (${coord(selected)}), a maximum of ${percent(game.frame.posterior[selected])} for this turn. Equal choices use the first sector in row order.`;
      render();
    };
    previous.onclick = () => {
      pause();
      frameIndex = (frameIndex ?? game.history.length) - 1;
      mode = "signal";
      render();
    };
    next.onclick = () => {
      frameIndex++;
      mode = "signal";
      render();
      if (frameIndex >= game.history.length - 1) pause();
    };
    live.onclick = () => {
      pause();
      frameIndex = null;
      mode = "signal";
      render();
    };
    play.onclick = () => {
      if (timer) return pause();
      frameIndex = 0;
      mode = "signal";
      render();
      if (game.history.length > 1) {
        play.textContent = "Pause replay";
        timer = setInterval(next.onclick, 1350);
      }
    };
    form.onsubmit = (event) => {
      event.preventDefault();
      try {
        settings = readForm(form);
        game = startMission(settings);
        pause();
        frameIndex = null;
        mode = "signal";
        selected = highest(game.frame.posterior);
        error.textContent = status.textContent = "";
        render();
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    body.querySelector("#rescue-export").onclick = () =>
      download(
        {
          version: 1,
          settings: game.settings,
          status: game.status,
          turns: game.history.map((entry) => ({
            ...entry,
            ...(game.status === "active"
              ? {}
              : {
                  revealedLocation: coordinate(
                    game.scenario.turns[entry.turn].trueCell,
                  ),
                }),
          })),
        },
        "odds-rescue-mission",
      );
    render();
    buttons([
      ["Back to briefing", lesson],
      ["Compare search policies", comparison],
      ["Qualification", qualification],
    ]);
  }

  function comparison() {
    show(
      "Compare three search policies",
      `<p>Each policy gets the same hidden trajectories, observations and scan limit. Random picks a sector uniformly. The course rule follows the nominal eastward route. Probability-guided search scans a highest-belief sector each turn. That maximizes the chance of this scan under the model. It does not plan ahead across later turns.</p>
      <form id="rescue-comparison"><div class="rescue-fields">${fieldMarkup(settings)}<label>Matched missions<input name="trials" type="number" min="1" max="10000" value="200" required></label></div>
      <button>Run matched missions</button><button type="button" id="rescue-stop" disabled>Stop batch</button></form>
      <p id="rescue-compare-status" role="status"></p><div id="rescue-results"></div>
      <p>The simulation tests these policies under simplified assumptions. Success intervals describe sampling variation. Comparing intervals alone does not test paired differences. A method can lose particular missions even if its aggregate success is higher.</p>`,
    );
    const form = body.querySelector("form");
    const stop = body.querySelector("#rescue-stop");
    const status = body.querySelector("#rescue-compare-status");
    const output = body.querySelector("#rescue-results");
    let worker;
    function cleanup() {
      worker?.terminate();
      worker = undefined;
      stop.disabled = true;
    }
    onCleanup(cleanup);
    stop.onclick = () => {
      cleanup();
      status.textContent = "Batch stopped.";
    };
    function render({ result, trials, config }) {
      output.innerHTML = `<table class="prob-table"><caption>${trials.toLocaleString("en")} matched missions · seed ${config.seed}</caption>
        <thead><tr><th scope="col">Policy</th><th scope="col">Found</th><th scope="col">Failed</th><th scope="col">Success and 95% Wilson interval</th></tr></thead>
        <tbody>${policies.map((name) => `<tr><th scope="row">${names[name]}</th><td>${result[name].found}</td><td>${result[name].failed}</td><td>${percent(result[name].found / trials)}<br>${result[name].interval.map(percent).join(" to ")}</td></tr>`).join("")}</tbody></table>
        <p>Fuel ${config.fuel} turns · reliability ${config.reliability}% · contact ${config.contact}% · ${config.scans} ${config.scans === 1 ? "credit" : "credits"}.</p>
        <details><summary>Matched disagreements and scan use</summary>${policies.map((name) => `<p>${names[name]} averaged ${(result[name].scans / trials).toFixed(2)} scans.${name === "probability" ? "" : ` It alone found the probe in ${result[name].only} missions compared with the probability policy. Probability alone found it in ${result[name].comparedOnly}.`}</p>`).join("")}</details>
        <button id="rescue-compare-export">Export policy results</button>`;
      output.querySelector("button").onclick = () =>
        download(
          { version: 1, settings: config, trials, policies: result },
          "odds-rescue-policies",
        );
    }
    if (savedComparison) render(savedComparison);
    form.onsubmit = (event) => {
      event.preventDefault();
      try {
        const config = readForm(form),
          trials = form.elements.trials.valueAsNumber;
        cleanup();
        status.textContent = "Simulating matched missions…";
        stop.disabled = false;
        const pending = (worker = new Worker("rescue-worker.js", {
          type: "module",
        }));
        pending.onerror = () => {
          if (worker === pending) {
            cleanup();
            status.textContent = "The comparison worker could not start.";
          }
        };
        pending.onmessage = ({ data }) => {
          if (worker !== pending) return;
          cleanup();
          status.textContent = data.error ?? "Matched comparison complete.";
          if (!data.error) {
            savedComparison = { config, trials, result: data.result };
            render(savedComparison);
          }
        };
        pending.postMessage({ settings: config, trials });
      } catch (problem) {
        status.textContent = problem.message;
      }
    };
    buttons([
      ["Back to briefing", lesson],
      ["Open the search mission", mission],
      ["Qualification", qualification],
    ]);
  }

  function qualification() {
    show(
      "Search and rescue qualification",
      `<p>Complete three checks. Practice and retries stay available. The coding check uses genuine local Python and requires an unaided implementation.</p>
      <ul id="rescue-qualification"></ul>
      <form id="rescue-math"><p>An empty scan removes the middle sector from [0.2, 0.3, 0.5]. Enter the surviving third sector’s probability as a fraction.</p>
      <div class="rescue-fields"><label>Numerator<input name="top" type="number" min="0" max="10000" required></label><label>Denominator<input name="bottom" type="number" min="1" max="10000" required></label></div><button>Check fraction</button></form>
      <form id="rescue-reason"><p>In ten matched missions the probability policy alone found the probe three times, while the course policy alone found it once.</p>
      <div class="rescue-fields"><label>Probability policy advantage (percentage points)<input name="difference" type="number" min="-100" max="100" required></label>
      <label>What can you conclude?<select name="reason"><option value="">Choose a reason</option><option value="matched">It had an advantage in this simulated set</option><option value="always">It always wins under any conditions</option></select></label></div><button>Check comparison reasoning</button></form>
      <p id="rescue-qualification-feedback" role="status"></p>`,
    );
    const feedback = body.querySelector("#rescue-qualification-feedback");
    function refresh() {
      const checks = qualified();
      body.querySelector("#rescue-qualification").innerHTML =
        [
          ["Mathematics · normalize a miss", checks.math],
          ["AI engineering · interpret matched results", checks.ai],
          ["Python · independently implement a sector selector", checks.python],
        ]
          .map(
            ([label, pass]) =>
              `<li>${pass ? "Complete" : "Open"} · ${label}</li>`,
          )
          .join("") +
        (Object.values(checks).every(Boolean)
          ? "<li><strong>M14 qualification complete.</strong></li>"
          : "");
    }
    body.querySelector("#rescue-math").onsubmit = (event) => {
      event.preventDefault();
      const { top, bottom } = event.target.elements;
      const ok = top.valueAsNumber * 7 === bottom.valueAsNumber * 5;
      log("Rescue qualification mathematics", "Calculation", ok);
      feedback.textContent = ok
        ? "Correct. The third sector has five of the seven remaining tenths."
        : "Add the surviving weights, 0.2 and 0.5. Divide 0.5 by the surviving total and retry.";
      refresh();
    };
    body.querySelector("#rescue-reason").onsubmit = (event) => {
      event.preventDefault();
      const { difference, reason } = event.target.elements;
      const ok = difference.valueAsNumber === 20 && reason.value === "matched";
      log("Rescue qualification reasoning", "Prediction reasoning", ok);
      feedback.textContent = ok
        ? "Correct. The paired advantage is (3 − 1) / 10 = 20 percentage points in this set."
        : "Subtract the two counts of exclusive successes and divide by all ten cases, then convert to percentage points. Limit the conclusion to this simulation.";
      refresh();
    };
    refresh();
    buttons([
      ["Implement the sector selector", () => work(29)],
      ["Transfer to a field robot", () => work(30)],
      ["Back to briefing", lesson],
    ]);
  }
  lesson();
}
