import { monteLessons } from "./monte-lessons.js";
import {
  journeyDefaults,
  validateJourney,
  exactOverBudget,
  wilsonInterval,
} from "./monte-model.js";

const history = [];
const fmt = (value) => value.toLocaleString("en");
const pct = (value) => (value * 100).toFixed(2) + "%";
const fields = [
  ["legs", "Legs per journey", 1, 12],
  ["chance", "Detour chance per leg (%)", 0, 100],
  ["base", "Fuel per leg", 0, 30],
  ["extra", "Extra fuel per detour", 0, 30],
  ["budget", "Fuel budget", 0, 720],
  ["size", "Journeys", 1, 100000],
  ["seed", "Seed", 0, 4294967295],
];

export function monteLab({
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
  let settings = { ...(history.at(-1)?.settings ?? journeyDefaults) };

  function lesson() {
    const item = monteLessons[stage];
    remember(stage);
    log(item.topic, "Viewed");
    show(
      "Monte Carlo Laboratory",
      `<label>Choose a lesson<select id="monte-lesson">${monteLessons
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
      ["Open the journey simulator", experiment],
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
      ...(stage < monteLessons.length - 1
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
            ["Check your estimate", predict],
            ["Repair an estimator", () => work(15)],
          ]
        : []),
    ]);
  }

  function inspect() {
    const item = monteLessons[stage];
    show(
      item.title + (item.numpy ? " · local NumPy" : " · CPython replay"),
      '<div id="monte-trace"></div>',
    );
    const panel = body.querySelector("#monte-trace");
    let timer, worker, timeout;
    function cancel() {
      clearTimeout(timeout);
      worker?.terminate();
      worker = undefined;
    }
    onCleanup(() => {
      cancel();
      clearInterval(timer);
    });
    function mount(events, description) {
      if (!panel.isConnected) return;
      panel.innerHTML = `<p>${description} Each step shows the state before the highlighted line.</p>
        <pre class="repeat-code"></pre><p id="monte-step" aria-live="polite"></p><p id="monte-state"></p>
        <div class="repeat-controls"><button>Restart</button><button>Previous</button><button>Play</button><button>Next</button>
          <select aria-label="Replay speed"><option value="1100">1×</option><option value="550">2×</option><option value="2200">0.5×</option></select>
        </div><details><summary>Execution history</summary><ol></ol></details>`;
      const [restart, previous, play, next, speed] =
        panel.querySelector(".repeat-controls").children;
      let step = 0;
      let logged = false;
      function pause() {
        clearInterval(timer);
        timer = undefined;
        play.textContent = "Play";
      }
      function render() {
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
        panel.querySelector("#monte-step").textContent =
          `Step ${step + 1} of ${events.length} · ${line ? item.notes[line - 1] : "The program has ended."}`;
        panel.querySelector("#monte-state").textContent = [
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
        previous.disabled = step === 0;
        next.disabled = step === events.length - 1;
        if (next.disabled) pause();
      }
      restart.onclick = () => {
        pause();
        step = 0;
        render();
      };
      previous.onclick = () => {
        pause();
        step--;
        render();
      };
      next.onclick = () => {
        step++;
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
    }
    if (item.numpy) {
      panel.innerHTML =
        '<p>This example runs locally. Python and NumPy download on request (about 17 MB total if neither is cached).</p><button data-run>Run NumPy example</button><button data-cancel disabled>Stop NumPy</button><p role="status"></p>';
      const run = panel.querySelector("[data-run]");
      const stop = panel.querySelector("[data-cancel]");
      const status = panel.querySelector("[role=status]");
      const finish = (error) => {
        cancel();
        run.disabled = false;
        stop.disabled = true;
        status.textContent = error;
      };
      stop.onclick = () => finish("Stopped.");
      run.onclick = () => {
        run.disabled = true;
        stop.disabled = false;
        status.textContent = "Loading local Python and NumPy…";
        worker = new Worker("numpy-worker.js");
        timeout = setTimeout(
          () =>
            finish(
              "Stopped after 90 seconds. Retry when the runtime is available.",
            ),
          90000,
        );
        worker.onerror = () => finish("The local worker could not start.");
        worker.onmessage = ({ data }) => {
          if (data.error) return finish(data.error);
          finish("");
          mount(
            data.result.events,
            `Executed locally in CPython ${data.result.version} with NumPy.`,
          );
        };
        worker.postMessage({ example: item.code });
      };
    } else {
      panel.textContent = "Loading CPython recording…";
      fetch("monte-reference.json")
        .then((response) => {
          if (!response.ok) throw new Error("Recording unavailable");
          return response.json();
        })
        .then(({ recordings, version }) =>
          mount(recordings[stage], `Recorded in CPython ${version}.`),
        )
        .catch(() => {
          panel.textContent =
            "The recording could not load. Reload and try again.";
        });
    }
    buttons([
      ["Back to lesson", lesson],
      ["Open the journey simulator", experiment],
    ]);
  }

  function experiment() {
    show(
      "Simulate probe journeys",
      `<p>The probe flies a fixed number of legs. Each leg may add a detour. Try changing the budget or detour chance and predict how the over-budget estimate will move.</p>
      <form id="monte-form"><div class="monte-fields">${fields
        .map(
          ([key, label, min, max]) =>
            `<label>${label}<input name="${key}" type="number" required min="${min}" max="${max}" value="${settings[key]}"></label>`,
        )
        .join("")}</div>
      <button>Run journeys</button><button type="button" id="monte-stop" disabled>Stop run</button></form>
      <p id="monte-status" role="status"></p><div id="monte-results"></div>
      <details><summary>Model assumptions and uncertainty</summary>
      <p>The exact benchmark enumerates all possible detour counts assuming independent legs with identical probabilities and fixed fuel costs. The browser simulation uses a seeded 32-bit generator, which can have correlations. The 95% Wilson interval approximates binomial sampling uncertainty under independent journeys. It does not measure errors in the forecast or costs. A result of zero hits can still have a positive upper bound.</p></details>`,
    );
    const form = body.querySelector("form");
    const status = body.querySelector("#monte-status");
    const results = body.querySelector("#monte-results");
    const stop = body.querySelector("#monte-stop");
    let worker, replay;
    function clearReplay() {
      clearInterval(replay);
      replay = undefined;
    }
    function stopWorker() {
      worker?.terminate();
      worker = undefined;
      stop.disabled = true;
    }
    onCleanup(() => {
      stopWorker();
      clearReplay();
    });
    stop.onclick = () => {
      stopWorker();
      status.textContent = "Run cancelled.";
    };
    function render(run) {
      clearReplay();
      const { settings: used, over, exact, interval, counts, detours } = run;
      const previous = history.at(-2);
      results.innerHTML = `<table class="prob-table"><caption>Journey results · seed ${used.seed}</caption>
        <thead><tr><th scope="col">Run</th><th scope="col">Over budget</th><th scope="col">Estimate</th><th scope="col">Exact model</th></tr></thead>
        <tbody>${[run, ...(previous ? [previous] : [])]
          .map(
            (item, i) => `<tr><th scope="row">${i ? "Previous" : "Latest"}</th>
          <td>${fmt(item.over)} / ${fmt(item.settings.size)}</td><td>${pct(item.over / item.settings.size)}</td><td>${pct(item.exact)}</td></tr>`,
          )
          .join("")}</tbody></table>
        <p>Latest 95% Wilson interval · ${pct(interval[0])} to ${pct(interval[1])}</p>
        ${previous ? `<p>Previous assumptions · ${previous.settings.legs} legs, ${previous.settings.base} fuel per leg, +${previous.settings.extra} per detour, ${previous.settings.chance}% detour chance, budget ${previous.settings.budget}, seed ${previous.settings.seed}. Wilson interval · ${pct(previous.interval[0])} to ${pct(previous.interval[1])}.</p>` : ""}
        <p>Latest assumptions · ${used.legs} legs, ${used.base} fuel per leg, +${used.extra} per detour, ${used.chance}% detour chance, budget ${used.budget}.</p>
        <details><summary>Fuel frequencies</summary><table class="prob-table"><thead><tr><th scope="col">Detours</th><th scope="col">Fuel</th><th scope="col">Journeys</th></tr></thead><tbody>
          ${counts.map((count, i) => `<tr><th scope="row">${i}</th><td>${used.legs * used.base + i * used.extra}</td><td>${fmt(count)}</td></tr>`).join("")}</tbody></table></details>
        <p id="monte-position"></p><div class="repeat-controls"><button>Restart replay</button><button>Replay</button><button>Next journey</button><button>Fast-forward</button></div>
        <button id="monte-export">Export journey history</button>`;
      const [restart, play, next, end] =
        results.querySelector(".repeat-controls").children;
      let cursor = 0;
      function update() {
        const count = cursor ? detours[cursor - 1] : 0;
        const cost = used.legs * used.base + count * used.extra;
        results.querySelector("#monte-position").textContent =
          `${cursor} / ${used.size}${cursor ? ` · ${count} detours · ${cost} fuel · ${cost > used.budget ? "over budget" : "within budget"}` : " · ready"}`;
        next.disabled = end.disabled = cursor === used.size;
        play.textContent = replay
          ? "Pause"
          : cursor && cursor < used.size
            ? "Resume"
            : "Replay";
      }
      restart.onclick = () => {
        clearReplay();
        cursor = 0;
        update();
      };
      next.onclick = () => {
        cursor++;
        if (cursor === used.size) clearReplay();
        update();
      };
      end.onclick = () => {
        clearReplay();
        cursor = used.size;
        update();
      };
      play.onclick = () => {
        if (replay) clearReplay();
        else {
          if (cursor === used.size) cursor = 0;
          replay = setInterval(next.onclick, 500);
        }
        update();
      };
      results.querySelector("#monte-export").onclick = () =>
        download(
          {
            version: 1,
            generator: "32-bit LCG, high-state cutoff",
            runs: history.map((item) => ({
              ...item,
              detours: Array.from(item.detours),
            })),
          },
          "odds-monte-carlo",
        );
      update();
    }
    function read() {
      const entered = Object.fromEntries(
        fields.map(([key]) => [key, form.elements[key].valueAsNumber]),
      );
      validateJourney(entered);
      return entered;
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      clearReplay();
      stopWorker();
      try {
        settings = read();
      } catch (error) {
        status.textContent = error.message;
        return;
      }
      status.textContent = "Running journeys…";
      const pending = (worker = new Worker("monte-worker.js", {
        type: "module",
      }));
      stop.disabled = false;
      pending.onerror = () => {
        if (pending === worker) {
          stopWorker();
          status.textContent = "The worker could not start.";
        }
      };
      pending.onmessage = ({ data }) => {
        if (pending !== worker) return;
        stopWorker();
        status.textContent = data.error ?? "Run complete.";
        if (data.result) {
          history.push(data.result);
          if (history.length > 10) history.shift();
          render(data.result);
        }
      };
      pending.postMessage(settings);
    };
    if (history.length) render(history.at(-1));
    buttons([
      ["Back to lesson", lesson],
      [
        "Compare Python and NumPy",
        () => {
          if (!form.reportValidity()) return;
          try {
            settings = read();
            comparison();
          } catch (error) {
            status.textContent = error.message;
          }
        },
      ],
    ]);
  }

  function comparison() {
    show(
      "Compare a Python loop with NumPy",
      `<p>${fmt(settings.size)} journeys × ${settings.legs} legs · seed ${settings.seed}. Run the test to measure it on this device.</p>
      <p>Both timed versions count over-budget journeys from the same NumPy PCG64 draws. Input generation and conversion happen before timing. Each result is the median of five timings. The ordinary Python random module also runs its own untimed sample with the same seed and can produce a different estimate.</p>
      <p>Python and NumPy download on request (about 17 MB total if neither is cached).</p>
      <button id="monte-benchmark">Run timed comparison</button><button id="monte-benchmark-stop" disabled>Stop NumPy</button>
      <p id="monte-benchmark-status" role="status"></p><div id="monte-benchmark-results"></div>
      <details><summary>Compare the computational steps</summary>
      <p>The Python loop visits each journey. Here lists contains one list of detour flags per trip. The sum counts the True flags.</p>
      <pre class="repeat-code"><code>hits = 0
for trip in lists:
    cost = legs * base + sum(trip) * extra
    if cost &gt; budget:
        hits += 1</code></pre>
      <p>Draws has one row per journey and one column per leg. With <code>axis=1</code>, sum goes across each row. Multiplication and addition produce one cost per journey. The comparison creates a Boolean mask, and <code>count_nonzero</code> counts its True values.</p>
      <pre class="repeat-code"><code>detours = draws.sum(axis=1)
costs = legs * base + detours * extra
hits = np.count_nonzero(costs &gt; budget)</code></pre></details>`,
    );
    const run = body.querySelector("#monte-benchmark");
    const stop = body.querySelector("#monte-benchmark-stop");
    const status = body.querySelector("#monte-benchmark-status");
    const results = body.querySelector("#monte-benchmark-results");
    let worker, timeout;
    function cleanup() {
      worker?.terminate();
      worker = undefined;
      clearTimeout(timeout);
    }
    onCleanup(cleanup);
    function finish(message) {
      cleanup();
      run.disabled = false;
      stop.disabled = true;
      status.textContent = message;
    }
    stop.onclick = () => finish("Stopped.");
    run.onclick = () => {
      run.disabled = true;
      stop.disabled = false;
      status.textContent = "Loading local Python and NumPy…";
      const pending = (worker = new Worker("numpy-worker.js"));
      timeout = setTimeout(
        () =>
          finish(
            "Stopped after 90 seconds. Try a smaller sample or retry when the runtime is available.",
          ),
        90000,
      );
      pending.onerror = () => finish("The local worker could not start.");
      pending.onmessage = ({ data }) => {
        if (worker !== pending) return;
        if (data.error) return finish(data.error);
        const {
          loop,
          vector,
          stdlib,
          loopMs,
          vectorMs,
          loopTimes,
          vectorTimes,
          version,
          numpy,
        } = data.result;
        finish("Comparison complete.");
        results.innerHTML = `<table class="prob-table"><caption>CPython ${version} · NumPy ${numpy}</caption>
          <thead><tr><th scope="col">Method</th><th scope="col">Over budget</th><th scope="col">Estimate</th><th scope="col">Median time</th></tr></thead>
          <tbody><tr><th scope="row">Python loop</th><td>${fmt(loop)}</td><td>${pct(loop / settings.size)}</td><td>${loopMs.toFixed(3)} ms</td></tr>
          <tr><th scope="row">NumPy</th><td>${fmt(vector)}</td><td>${pct(vector / settings.size)}</td><td>${vectorMs.toFixed(3)} ms</td></tr>
          <tr><th scope="row">Separate Python RNG</th><td>${fmt(stdlib)}</td><td>${pct(stdlib / settings.size)}</td><td>Untimed</td></tr></tbody></table>
          <p>Exact model · ${pct(exactOverBudget(settings))}. Shared-draw 95% Wilson interval · ${wilsonInterval(vector, settings.size).map(pct).join(" to ")}.</p>
          <p>Times vary with hardware, browser load and batch size. A value displayed as zero can be below timer resolution.</p>
          <details><summary>Raw timing measurements</summary><p>Loop · ${loopTimes.map((ms) => ms.toFixed(3)).join(", ")} ms</p>
          <p>NumPy · ${vectorTimes.map((ms) => ms.toFixed(3)).join(", ")} ms</p></details>`;
      };
      pending.postMessage({ settings });
    };
    buttons([
      ["Back to simulator", experiment],
      ["Back to lesson", lesson],
    ]);
  }

  function predict() {
    show(
      "Estimate from four journeys",
      "<p>A simulator produces fuel totals 6, 9, 12 and 9. The budget is nine. What fraction of journeys went over?</p>",
    );
    buttons(
      ["0 / 4", "1 / 4", "3 / 4"].map((answer, index) => [
        answer,
        () => {
          log("Monte Carlo estimates", "Multiple choice", index === 1);
          show(
            "Check your estimate",
            "<p>Only the 12-unit journey exceeds nine. The two journeys at exactly nine fit. One over-budget journey out of four gives 1 / 4 or 25%. Four trips leave substantial sampling uncertainty.</p>",
          );
          buttons([
            ["Try again", predict],
            ["Back to lesson", lesson],
            ["Transfer to Python", () => work(16)],
          ]);
        },
      ]),
    );
  }

  lesson();
}
