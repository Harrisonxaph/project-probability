import { trackingLessons } from "./tracking-lessons.js";
import { moveTrack, startTrack } from "./tracking-model.js";

const pct = (value) => (value * 100).toFixed(2) + "%";
const phaseLabels = [
  "Prediction",
  "Measurement weights",
  "Normalized posterior",
  "Resampled particles",
];

export function trackingLab({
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
  let index = resume;
  function lesson() {
    const [title, topic, story, maths] = trackingLessons[index];
    remember(index);
    log(topic, "Viewed");
    show(
      "Tracking Under Uncertainty",
      `<label>Choose a lesson<select id="tracking-lesson">${trackingLessons.map(([name], i) => `<option value="${i}" ${i === index ? "selected" : ""}>${name}</option>`).join("")}</select></label>
      <h3>${title}</h3><p>${story}</p><p>${maths}</p>`,
    );
    body.querySelector("select").onchange = (event) => {
      index = Number(event.target.value);
      lesson();
    };
    buttons([
      ["Step through Python", inspect],
      ["Open the tracking rail", () => experiment(1)],
      ...(index
        ? [
            [
              "Previous lesson",
              () => {
                index--;
                lesson();
              },
            ],
          ]
        : []),
      ...(index < trackingLessons.length - 1
        ? [
            [
              "Next lesson",
              () => {
                index++;
                lesson();
              },
            ],
          ]
        : []),
      ...(index === 5 ? [["Open the tracking map", () => experiment(2)]] : []),
      ...(index >= 3
        ? [
            ["Repair a measurement weight", () => work(27)],
            ["Transfer to a rover cell", () => work(28)],
          ]
        : []),
    ]);
  }

  async function inspect() {
    const [title, topic, , , source, notes] = trackingLessons[index];
    const current = index;
    show(
      title + " · CPython replay",
      '<div id="tracking-replay">Loading recording…</div>',
    );
    const panel = body.querySelector("#tracking-replay");
    let timer;
    onCleanup(() => clearInterval(timer));
    try {
      const response = await fetch("tracking-reference.json");
      if (!response.ok) throw Error("Recording unavailable");
      const { recordings, version } = await response.json();
      if (!panel.isConnected) return;
      const events = recordings[current];
      panel.innerHTML = `<p>Recorded in CPython ${version}. Values appear before the highlighted line runs.</p>
        <pre class="repeat-code"></pre><p id="tracking-python-step" aria-live="polite"></p><p id="tracking-python-state"></p>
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
        panel.querySelector("#tracking-python-step").textContent =
          `Step ${step + 1} of ${events.length} · ${line ? notes[line - 1] : "The program ended."}`;
        panel.querySelector("#tracking-python-state").textContent = [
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
        ["Back to lesson", lesson],
        ["Open the tracking rail", () => experiment(1)],
      ]);
    } catch {
      panel.textContent = "The recording could not load. Reload and retry.";
    }
  }

  function experiment(dimension) {
    let state = startTrack(dimension);
    let history = [];
    let phase = 0;
    let selected = dimension === 1 ? 3 : 17;
    let timer;
    show(
      dimension === 1 ? "Track along a rail" : "Track across a grid",
      `<p>Supply a movement command and a fictional sensor report. Predict where the mass will move before applying a reading. Compare the exact grid with the particle approximation. The reading is an observation, while the probe’s location remains uncertain.</p>
      <form id="tracking-reset"><div class="tracking-fields"><label>Particle count<input name="count" type="number" min="1" max="2048" value="64" required></label>
      <label>Seed<input name="seed" type="number" min="0" max="4294967295" value="42" required></label></div><button>Reset tracking</button></form>
      <form id="tracking-reading"><div class="tracking-fields">
      <label>Move x<input name="dx" type="number" min="-2" max="2" value="1" required></label>
      <label>Report x<input name="x" type="number" min="0" max="6" value="4" required></label>
      ${dimension === 2 ? '<label>Move y<input name="dy" type="number" min="-2" max="2" value="0" required></label><label>Report y<input name="y" type="number" min="0" max="4" value="2" required></label>' : ""}
      <label>Sensor accuracy per axis (%)<input name="accuracy" type="number" min="0" max="100" value="75" required></label>
      </div><button>Apply reading</button></form><p id="tracking-error" role="alert"></p>
      <div id="tracking-result"></div>
      <div class="repeat-controls" id="tracking-phases"><button>Previous phase</button><button>Play phases</button><button>Next phase</button><button>Undo reading</button></div>
      <details><summary>Assumptions and history</summary>
      <p>Motion error is −1, 0 or +1 per active axis with probabilities 1/4, 1/2 and 1/4. The sensor reports the correct coordinate with the stated accuracy before clamping. The remaining chance is split equally between neighboring cells. At a wall, out-of-bounds proposals collapse onto the boundary. The axes are independent in this model.</p>
      <p>Systematic resampling uses a seeded 32-bit LCG for its offset. If no particle supports a possible reading, the exact posterior restores the particle cloud. If even the exact map assigns zero likelihood to the reading, retain the motion prediction and flag the conflict.</p>
      <ol id="tracking-history"></ol><button id="tracking-export">Export tracking history</button></details>`,
    );
    const reading = body.querySelector("#tracking-reading");
    const reset = body.querySelector("#tracking-reset");
    const result = body.querySelector("#tracking-result");
    const error = body.querySelector("#tracking-error");
    const [previous, play, next, undo] =
      body.querySelector("#tracking-phases").children;
    function pause() {
      clearInterval(timer);
      timer = undefined;
      play.textContent = "Play phases";
    }
    onCleanup(pause);
    function render() {
      const latest = history.at(-1)?.result;
      const values = !latest
        ? state.exact
        : [
            latest.prediction,
            latest.weighted,
            latest.posterior ?? latest.prediction,
            latest.frequencies.map((n) => n / state.count),
          ][phase];
      const title = !latest
        ? "Starting position belief"
        : phase === 2 && !latest.posterior
          ? "Prediction retained · no posterior"
          : phase === 3 && !latest.posterior
            ? "Predicted particles · resampling skipped"
            : phaseLabels[phase];
      const total = values.reduce((sum, value) => sum + value, 0);
      result.innerHTML = `<h3 id="tracking-phase">${title}</h3><p id="tracking-mass">Step ${state.step} · ${latest && phase === 1 ? "Evidence mass" : "Map mass"} ${pct(total)}</p>
        ${latest?.recovery === "grid recovery" ? "<p id='tracking-recovery'>All particle weights were zero. Redrew particles from the exact posterior.</p>" : latest?.recovery ? "<p id='tracking-recovery'>The model cannot explain this reading. Kept the prediction and skipped measurement resampling.</p>" : ""}
        <p>Coordinates start at zero. x increases rightward${dimension === 2 ? " and y increases down the rows" : ""}.</p>
        ${
          latest?.resampling && phase === 3
            ? `<details id="tracking-draws"><summary>Inspect resampling draws</summary>
          <p>Source · ${latest.resampling.source}. Start at an offset of ${pct(latest.resampling.offset)} and space draws by 1 / ${state.count}. Each draw selects a position by cumulative weight.</p>
          <ol>${latest.resampling.draws.map(({ threshold, index }) => `<li>${pct(threshold)} → cell (${index % state.width}, ${Math.floor(index / state.width)})</li>`).join("")}</ol>
        </details>`
            : ""
        }
        <div class="tracking-map-scroll"><div class="tracking-grid" style="--tracking-width:${state.width}" role="group" aria-label="Inspect map cells">${values
          .map((p, i) => {
            const x = i % state.width,
              y = Math.floor(i / state.width);
            return `<button data-cell="${i}" type="button" aria-label="Cell ${x}, ${y}: ${pct(p)}" style="--tracking-mass:${Math.round(100 * p)}%">${dimension === 1 ? x : x + "," + y}<small>${pct(p)}</small></button>`;
          })
          .join("")}</div></div><p id="tracking-cell"></p>`;
      function details() {
        for (const button of result.querySelectorAll("[data-cell]"))
          button.setAttribute(
            "aria-pressed",
            Number(button.dataset.cell) === selected,
          );
        const x = selected % state.width,
          y = Math.floor(selected / state.width);
        result.querySelector("#tracking-cell").textContent = latest
          ? `Cell (${x}, ${y}) · predicted ${pct(latest.prediction[selected])} × likelihood ${pct(latest.likelihoods[selected])} = weight ${pct(latest.weighted[selected])} · ${latest.posterior ? "posterior " + pct(latest.posterior[selected]) : "posterior undefined"} · ${latest.frequencies[selected]} of ${state.count} particles.`
          : `Cell (${x}, ${y}) · prior mass ${pct(values[selected])}.`;
      }
      result.querySelectorAll("[data-cell]").forEach(
        (button) =>
          (button.onclick = () => {
            selected = Number(button.dataset.cell);
            details();
          }),
      );
      details();
      previous.disabled = !latest || phase === 0;
      next.disabled = !latest || phase === 3;
      play.disabled = undo.disabled = !latest;
      if (next.disabled) pause();
      body.querySelector("#tracking-history").replaceChildren(
        ...history.map(({ settings }) => {
          const item = document.createElement("li");
          item.textContent = `Move (${settings.dx}, ${settings.dy}) · report (${settings.x}, ${settings.y}) · accuracy ${pct(settings.accuracy)}`;
          return item;
        }),
      );
    }
    reset.onsubmit = (event) => {
      event.preventDefault();
      try {
        state = startTrack(
          dimension,
          reset.elements.count.valueAsNumber,
          reset.elements.seed.valueAsNumber,
        );
        history = [];
        phase = 0;
        pause();
        error.textContent = "";
        render();
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    reading.onsubmit = (event) => {
      event.preventDefault();
      try {
        if (history.length === 40)
          throw Error("Export the history and reset after 40 readings.");
        const { dx, dy, x, y, accuracy } = reading.elements;
        const settings = {
          dx: dx.valueAsNumber,
          dy: dy?.valueAsNumber ?? 0,
          x: x.valueAsNumber,
          y: y?.valueAsNumber ?? 0,
          accuracy: accuracy.valueAsNumber / 100,
        };
        const updated = moveTrack(state, settings);
        history.push({ settings, before: state, result: updated });
        state = updated.next;
        phase = 0;
        pause();
        error.textContent = "";
        render();
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    previous.onclick = () => {
      pause();
      phase--;
      render();
    };
    next.onclick = () => {
      phase++;
      render();
    };
    play.onclick = () => {
      if (timer) return pause();
      if (phase === 3) phase = 0;
      play.textContent = "Pause phases";
      timer = setInterval(next.onclick, 1400);
      render();
    };
    undo.onclick = () => {
      pause();
      state = history.pop().before;
      phase = 0;
      error.textContent = "";
      render();
    };
    body.querySelector("#tracking-export").onclick = () =>
      download(
        {
          version: 1,
          dimension,
          seed: state.seed,
          particleCount: state.count,
          readings: history.map(({ settings, result }) => ({
            settings,
            ...result,
          })),
        },
        "odds-tracking",
      );
    render();
    buttons([
      ["Back to lesson", lesson],
      ...(dimension === 1
        ? [["Continue to the tracking map", () => experiment(2)]]
        : [["Return to the tracking rail", () => experiment(1)]]),
    ]);
  }
  lesson();
}
