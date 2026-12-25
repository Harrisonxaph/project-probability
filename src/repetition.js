import { coin } from "./art.js";

const explanations = [
  "Import the random toolbox before asking it for a draw.",
  "Start the generator at seed 42 so you can replay these same flips.",
  "Start the tally at zero. No flips have happened. A different starting number would shift the final tally.",
  "range(10) gives the ten integers 0 through 9. Each time, i takes the next number. Counting indices from zero gives ten positions before 10. The colon begins the loop and the indented lines belong to it.",
  "choice returns one string. = replaces the old result with this flip. Four spaces place the draw inside the loop.",
  "== asks whether both values are equal. It returns True or False (a bool). A single = assigns a value instead. The colon starts the conditional block.",
  "The extra indentation makes this line run only for Heads. += 1 reads heads, adds one and stores the new total.",
  "With zero indentation, print runs once after the loop. Move it inside the loop to see a running tally after every flip.",
];
let batchHistory = [];
const reference = () =>
  fetch("repetition-reference.json").then((response) => response.json());

export function repetition({
  show,
  body,
  buttons,
  log,
  download,
  work,
  onCleanup,
  resume,
  remember,
}) {
  let stage = resume;
  const lessons = [
    [
      "Repeat an instruction",
      "Imagine flipping a coin three times. Instead of writing flip three times, tell Python how many turns to take.",
      "for i in range(3):\n    print(i)",
      "range(3) gives 0, 1, 2. i stores each number in order. The colon starts the block and the spaces tell Python which instruction to repeat.",
    ],
    [
      "Keep a tally",
      "At a football match, start the scoreboard at zero and add one when a team scores.",
      "heads = 0\nheads += 1\nprint(heads)",
      "The first line stores zero. += 1 adds one to the old tally and stores it again. Here print displays 1. Without the first line Python has no value to add to.",
    ],
    [
      "Count only a match",
      "Suppose you flip Tails, Heads, Heads. Count only the two Heads. Two matches are their frequency in this set of three flips.",
      'if result == "Heads":\n    heads += 1',
      "== compares the result to Heads. The indented tally runs when the comparison is True. For Tails it is False and the tally stays the same. A test engineer can count fault warnings in the same way.",
    ],
  ];
  function teach() {
    const [title, example, code, note] = lessons[stage];
    show(
      title,
      `<p>${example}</p><pre><code>${code}</code></pre><p>${note}</p>`,
    );
    remember(stage);
    log("Loops and counters", "Viewed");
    buttons([
      ...(stage
        ? [
            [
              "Previous lesson",
              () => {
                stage--;
                teach();
              },
            ],
          ]
        : []),
      ...(stage < 2
        ? [
            [
              "Next lesson",
              () => {
                stage++;
                teach();
              },
            ],
          ]
        : []),
      ...(stage === 2 ? [["Predict a tally", predict]] : []),
      ["Inspect ten flips", inspect],
      ["Open batch experiment", batch],
      ["Practise Python", () => work(4)],
    ]);
  }

  function predict() {
    show(
      "Predict the tally",
      "<p>Record Heads, Tails, Heads. What does the program print once the loop ends?</p>",
    );
    buttons(
      [0, 2, 3].map((answer) => [
        String(answer),
        () => {
          log("Loops and counters", "Multiple choice", answer === 2);
          show(
            "Check the tally",
            answer === 2
              ? "The counter goes 0 → 1 → 1 → 2. Only Heads changes it."
              : "Start at zero. Add one for the first Heads, keep the tally at one for Tails, then add one for the last Heads. The total is two.",
          );
          buttons([
            ["Try again", predict],
            ["Back to lesson", teach],
            ["Inspect ten flips", inspect],
          ]);
        },
      ]),
    );
  }

  function inspect() {
    show(
      "Ten flips · CPython replay",
      "<p>Predict which flips will change the tally. Check your rule as you step.</p><div id='repeat-trace'>Loading recorded Python events…</div>",
    );
    const panel = body.querySelector("#repeat-trace");
    let timer;
    onCleanup(() => clearInterval(timer));
    reference()
      .then(({ source, events }) => {
        if (!panel.isConnected) return;
        panel.innerHTML =
          '<div class="repeat-face"></div><pre class="repeat-code"></pre><p class="repeat-note" aria-live="polite"></p><p class="repeat-state"></p><div class="repeat-controls"><button>Restart</button><button>Previous</button><button>Play</button><button>Next</button><button>Skip to result</button><select aria-label="Replay speed"><option value="1100">1×</option><option value="550">2×</option><option value="2200">0.5×</option></select></div><details><summary>Execution history</summary><ol></ol></details>';
        const [restart, previous, play, next, skip, speed] =
          panel.querySelector(".repeat-controls").children;
        let step = 0;
        let recorded = false;
        function pause() {
          clearInterval(timer);
          timer = null;
          play.textContent = "Play";
        }
        function draw() {
          const { line, state, output } = events[step];
          const before = events[step - 1]?.state ?? {};
          const completedDraw = state.result && line !== 5;
          panel.querySelector(".repeat-face").innerHTML = completedDraw
            ? coin(state.result === "Tails")
            : "";
          panel.querySelector(".repeat-code").replaceChildren(
            ...source.map((code, index) => {
              const row = document.createElement("code");
              row.textContent = `${index + 1}  ${code}`;
              if (line === index + 1) row.setAttribute("aria-current", "step");
              return row;
            }),
          );
          panel.querySelector(".repeat-note").textContent =
            (line
              ? explanations[line - 1]
              : "The loop has ended. Python printed the final tally.") +
            (line === 6
              ? ` Condition → ${state.result === "Heads" ? "True" : "False"}.`
              : "");
          panel.querySelector(".repeat-state").textContent =
            `Step ${step + 1} of ${events.length} · ${state.i === undefined ? "Before loop" : "Index " + state.i + " (flip " + (state.i + 1) + ")"}\n` +
            Object.entries(state)
              .map(
                ([key, value]) =>
                  `${key} (${typeof value === "number" ? "int" : "str"}) · ${before[key] ?? "undefined"} → ${value}`,
              )
              .join("\n") +
            `\nPrinted output · ${output.trim() || "empty"}`;
          panel.querySelector("ol").replaceChildren(
            ...events.slice(0, step + 1).map((event) => {
              const item = document.createElement("li");
              item.textContent =
                event.line === null
                  ? "Program ended"
                  : `Before line ${event.line} · heads ${event.state.heads ?? "undefined"}`;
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
          if (next.disabled && !recorded) {
            recorded = true;
            log("Loops and counters", "Worked example");
          }
        };
        skip.onclick = () => {
          step = events.length - 1;
          draw();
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
          ["Back to lesson", teach],
          ["Open batch experiment", batch],
          ["Practise Python", () => work(4)],
        ]);
      })
      .catch(() => {
        panel.textContent = "Recording unavailable. Reload and try again.";
      });
  }

  function batch() {
    show(
      "Repeated trials · live browser",
      `<p>Run a batch instantly and replay as many flips as you need. Compare counts at different sizes or starting seeds.</p>
      <form id="batch-form">
        <div class="batch-inputs"><label>Trials<input type="number" name="size" required min="1" max="100000" value="10"></label>
        <label>Seed<input type="number" name="seed" required min="0" max="4294967295" value="42"></label></div>
        <button type="submit">Run batch</button><button type="button" id="batch-cancel" disabled>Cancel batch</button>
      </form><p id="batch-status" role="status"></p><div id="batch-results"></div>
      <details><summary>Generator and assumptions</summary><p>A 32-bit linear congruential generator advances one state per flip. Its high bit maps to Heads or Tails. The sequence is reproducible and can have correlations. Python random uses a different algorithm. These are simulated trials. Counts describe what happened in each run.</p></details>`,
    );
    const form = body.querySelector("form");
    const status = body.querySelector("#batch-status");
    const results = body.querySelector("#batch-results");
    const cancel = body.querySelector("#batch-cancel");
    let worker, replay;
    let drawn = 0;
    function stopReplay() {
      clearInterval(replay);
      replay = null;
    }
    function stopWorker() {
      worker?.terminate();
      worker = null;
      cancel.disabled = true;
    }
    onCleanup(() => {
      stopWorker();
      stopReplay();
    });
    cancel.onclick = () => {
      stopWorker();
      status.textContent = "Batch cancelled.";
    };
    function render() {
      const current = batchHistory.at(-1);
      results.innerHTML =
        '<div class="batch-comparison"></div><h3>Replay latest batch</h3><p class="batch-position"></p><div class="repeat-controls"><button>Replay from start</button><button>Replay</button><button>Next flip</button><button>Fast-forward</button></div><details><summary>Batch history</summary><ol></ol></details><button id="batch-export">Export trial records</button>';
      const [restart, play, next, end] =
        results.querySelector(".repeat-controls").children;
      for (const run of batchHistory.slice(-2)) {
        const count = document.createElement("p");
        count.textContent = `${run === current ? "Latest" : "Previous"} · ${run.size.toLocaleString()} ${run.size === 1 ? "trial" : "trials"} · seed ${run.seed}\nHeads ${run.heads.toLocaleString()} · Tails ${run.tails.toLocaleString()}`;
        results.querySelector(".batch-comparison").append(count);
      }
      for (const run of batchHistory.slice().reverse()) {
        const item = document.createElement("li");
        item.textContent = `Seed ${run.seed} · ${run.size} trials · ${run.heads} Heads`;
        results.querySelector("ol").append(item);
      }
      let tally = 0;
      drawn = 0;
      function update() {
        results.querySelector(".batch-position").textContent =
          `${drawn} / ${current.size} · ${drawn ? (current.outcomes[drawn - 1] ? "Heads" : "Tails") : "Ready"} · Heads tally ${tally}`;
        next.disabled = end.disabled = drawn === current.size;
        play.textContent = replay ? "Pause" : drawn ? "Resume" : "Replay";
      }
      restart.onclick = () => {
        stopReplay();
        drawn = tally = 0;
        update();
      };
      next.onclick = () => {
        tally += current.outcomes[drawn++];
        if (drawn === current.size) stopReplay();
        update();
      };
      play.onclick = () => {
        if (replay) stopReplay();
        else {
          if (drawn === current.size) restart.onclick();
          replay = setInterval(next.onclick, 500);
        }
        update();
      };
      end.onclick = () => {
        stopReplay();
        drawn = current.size;
        tally = current.heads;
        update();
      };
      results.querySelector("#batch-export").onclick = () =>
        download(
          {
            version: 1,
            generator: "LCG32 high bit · 1 = Heads, 0 = Tails",
            trials: batchHistory.map((run) => ({
              ...run,
              outcomes: Array.from(run.outcomes),
            })),
          },
          "odds-batches",
        );
      update();
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      stopWorker();
      stopReplay();
      const pending = (worker = new Worker("batch-worker.js", {
        type: "module",
      }));
      status.textContent = "Calculating…";
      cancel.disabled = false;
      pending.onerror = () => {
        if (pending === worker) {
          stopWorker();
          status.textContent =
            "Batch worker unavailable. Reload and try again.";
        }
      };
      pending.onmessage = ({ data }) => {
        if (pending !== worker) return;
        stopWorker();
        status.textContent = data.error ?? "Batch ready.";
        if (data.trial) {
          batchHistory = [...batchHistory.slice(-19), data.trial];
          render();
        }
      };
      pending.postMessage({
        size: form.elements.size.valueAsNumber,
        seed: form.elements.seed.valueAsNumber,
      });
    };
    if (batchHistory.length) render();
    buttons([
      ["Back to lesson", teach],
      ["Inspect ten flips", inspect],
    ]);
  }
  teach();
}
