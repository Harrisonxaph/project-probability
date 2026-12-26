import { neuralLessons } from "./neural-lessons.js";
import {
  crossEntropy,
  neuralDefaults,
  sigmoid,
  softmax,
  vocabulary,
} from "./neural-model.js";

let settings = { ...neuralDefaults };
const history = [];
const percent = (value) => (value * 100).toFixed(2) + "%";
const number = (value) => String(Number(value.toFixed(5)));

export function neuralLab({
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
    const item = neuralLessons[stage];
    remember(stage);
    log(item.topic, "Viewed");
    show(
      "Neural Network Probabilities",
      `<label>Choose a lesson<select id="neural-lesson">${neuralLessons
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
      ["Explore binary sigmoid", binary],
      ["Open the next-token lab", experiment],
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
      ...(stage < neuralLessons.length - 1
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
            ["Check your reasoning", predict],
            ["Repair an unstable softmax", () => work(25)],
          ]
        : []),
    ]);
  }

  async function inspect() {
    const item = neuralLessons[stage];
    const index = stage;
    show(
      item.title +
        (item.runtime === "torch" ? " · PyTorch replay" : " · CPython replay"),
      '<div id="neural-trace">Loading recording…</div>',
    );
    const panel = body.querySelector("#neural-trace");
    let timer;
    onCleanup(() => clearInterval(timer));
    try {
      const response = await fetch("neural-reference.json");
      if (!response.ok) throw new Error("Recording unavailable");
      const { recordings, python, torch } = await response.json();
      if (!panel.isConnected) return;
      const events = recordings[index];
      panel.innerHTML = `<p>Recorded in CPython ${python}${item.runtime === "torch" ? " with CPU PyTorch " + torch : ""}. Values appear before the highlighted line runs.</p>
        <pre class="repeat-code"></pre><p id="neural-step" aria-live="polite"></p><p id="neural-state"></p>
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
        panel.querySelector("#neural-step").textContent =
          `Step ${step + 1} of ${events.length} · ${line ? item.notes[line - 1] : "The program ended."}`;
        panel.querySelector("#neural-state").textContent = [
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
      buttons([
        ["Back to lesson", lesson],
        ["Open the next-token lab", experiment],
      ]);
    } catch {
      panel.textContent = "The recording could not load. Reload and retry.";
    }
  }

  function binary() {
    show(
      "Convert one raw score with sigmoid",
      `<p>A single logit describes the event Fault. Use sigmoid to give that event a probability and subtract it from one for Healthy.</p>
      <form id="sigmoid-form"><label>Fault logit<input name="score" type="number" min="-1000" max="1000" step="any" value="0" required></label><button>Apply score</button></form>
      <p id="sigmoid-result" role="status"></p><p id="sigmoid-error" role="alert"></p>
      <p>These are model estimates from a supplied score. The Confidence Laboratory compares estimates with observed outcomes.</p>`,
    );
    const form = body.querySelector("form");
    const error = body.querySelector("#sigmoid-error");
    function render() {
      try {
        const p = sigmoid(form.elements.score.valueAsNumber);
        body.querySelector("#sigmoid-result").textContent =
          `Fault ${percent(p)} · Healthy ${percent(1 - p)}. Display rounded.`;
        error.textContent = "";
      } catch (problem) {
        error.textContent = problem.message;
      }
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      render();
    };
    buttons([
      [
        "Try a very negative score",
        () => {
          form.elements.score.value = "-1000";
          render();
        },
      ],
      [
        "Try a very positive score",
        () => {
          form.elements.score.value = "1000";
          render();
        },
      ],
      ["Back to lesson", lesson],
      ["Open the next-token lab", experiment],
    ]);
    render();
  }

  function experiment() {
    show(
      "Sample a probe’s next token",
      `
      <p>Complete <b>The probe will</b> with one token from this toy vocabulary. You supply the logits. The lab converts them into sampling probabilities and compares them with observed sample counts. Each run restarts at its seed.</p>
      <form id="neural-distribution"><div class="neural-fields">${vocabulary.map((token, i) => `<label>${token} logit<input name="logit${i}" type="number" min="-1000" max="1000" step="any" required value="${settings.logits[i]}"></label>`).join("")}
        <label>Temperature<input name="temperature" type="number" min="0.1" max="5" step="any" required value="${settings.temperature}"></label>
        <label>Known target token<select name="target">${vocabulary.map((token, i) => `<option value="${i}" ${i === settings.target ? "selected" : ""}>${token}</option>`).join("")}</select></label>
      </div><button>Update probabilities</button></form>
      <p id="neural-error" role="alert"></p><div id="neural-distribution-results"></div>
      <form id="neural-sampling"><div class="neural-fields">
        <label>Samples<input name="size" type="number" min="1" max="100000" required value="${settings.size}"></label>
        <label>Seed<input name="seed" type="number" min="0" max="4294967295" required value="${settings.seed}"></label>
      </div><button name="batch" value="one">Sample one token</button><button name="batch" value="many">Run token batch</button><button type="button" id="neural-stop" disabled>Stop run</button></form>
      <p id="neural-sampling-status" role="status"></p><div id="neural-samples"></div>
      <details><summary>What the sampler represents</summary><p>The browser uses a seeded 32-bit linear congruential generator. Every draw selects from the same distribution. The toy scores do not come from a trained model and do not demonstrate real-world calibration. The PyTorch lessons use separately recorded runs.</p></details>`,
    );
    const form = body.querySelector("#neural-distribution");
    const sampling = body.querySelector("#neural-sampling");
    const result = body.querySelector("#neural-distribution-results");
    const samples = body.querySelector("#neural-samples");
    const error = body.querySelector("#neural-error");
    const status = body.querySelector("#neural-sampling-status");
    const stopButton = body.querySelector("#neural-stop");
    let worker, timer;
    function stopWorker() {
      worker?.terminate();
      worker = undefined;
      stopButton.disabled = true;
    }
    function pause() {
      clearInterval(timer);
      timer = undefined;
    }
    onCleanup(() => {
      stopWorker();
      pause();
    });
    function read() {
      const logits = vocabulary.map(
        (_, i) => form.elements["logit" + i].valueAsNumber,
      );
      const temperature = form.elements.temperature.valueAsNumber;
      const target = Number(form.elements.target.value);
      softmax(logits, temperature);
      return { logits, temperature, target };
    }
    function renderDistribution() {
      const { logits, temperature, target } = settings;
      const { scaled, shifted, masses, total, probabilities } = softmax(
        logits,
        temperature,
      );
      result.innerHTML = `<table class="prob-table"><caption>Next-token probabilities · T = ${temperature}</caption><thead><tr><th scope="col">Token</th><th scope="col">Logit</th><th scope="col">Probability</th></tr></thead>
        <tbody>${vocabulary.map((token, i) => `<tr><th scope="row">${token}</th><td>${logits[i]}</td><td><span>${percent(probabilities[i])}</span><div class="neural-bar" aria-hidden="true"><span style="width:${100 * probabilities[i]}%"></span></div></td></tr>`).join("")}</tbody></table>
        <p id="neural-loss" role="status">Known target · <b>${vocabulary[target]}</b> · cross-entropy ${number(crossEntropy(logits, target, temperature))} nats</p>
        <details><summary>Inspect the stable calculation</summary>
          <p>Divide by temperature · ${scaled.map(number).join(", ")}.</p><p>Subtract the largest scaled score · ${shifted.map(number).join(", ")}.</p>
          <p>Exponentiate · ${masses.map(number).join(", ")}. Divide each weight by the sum ${number(total)}.</p>
          <p>The sum before display rounding is one. The loss is ln of that weight sum minus the target’s shifted score. A nat is the loss unit for natural logarithms.</p></details>`;
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      try {
        settings = { ...settings, ...read() };
        error.textContent = "";
        renderDistribution();
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    form.elements.target.onchange = () => {
      settings = { ...settings, target: Number(form.elements.target.value) };
      renderDistribution();
    };
    stopButton.onclick = () => {
      stopWorker();
      status.textContent = "Sampling stopped.";
    };
    sampling.onsubmit = (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      try {
        settings = {
          ...settings,
          ...read(),
          seed: sampling.elements.seed.valueAsNumber,
          size: sampling.elements.size.valueAsNumber,
        };
        const size = event.submitter?.value === "one" ? 1 : settings.size;
        renderDistribution();
        error.textContent = "";
        stopWorker();
        pause();
        const pending = (worker = new Worker("neural-worker.js", {
          type: "module",
        }));
        stopButton.disabled = false;
        status.textContent = "Sampling…";
        pending.onerror = () => {
          if (pending === worker) {
            stopWorker();
            status.textContent = "The sampler could not start.";
          }
        };
        pending.onmessage = ({ data }) => {
          if (pending !== worker) return;
          stopWorker();
          status.textContent = data.error ?? "Sample complete.";
          if (!data.result) return;
          history.push(data.result);
          if (history.length > 10) history.shift();
          renderSample(data.result);
        };
        pending.postMessage({ ...settings, size });
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    function renderSample(run) {
      pause();
      const last = history.at(-2);
      samples.innerHTML = `<h3>Latest sample · ${run.size.toLocaleString("en")} ${run.size === 1 ? "draw" : "draws"}</h3>
        <p>Seed ${run.seed} · T ${run.temperature} · logits ${run.logits.join(", ")}.</p>
        <table class="prob-table"><thead><tr><th scope="col">Token</th><th scope="col">Model share</th><th scope="col">Sample count</th><th scope="col">Sample share</th></tr></thead>
        <tbody>${vocabulary.map((token, i) => `<tr><th scope="row">${token}</th><td>${percent(run.probabilities[i])}</td><td>${run.counts[i].toLocaleString("en")}</td><td>${percent(run.counts[i] / run.size)}</td></tr>`).join("")}</tbody></table>
        ${last ? `<p>Previous batch · ${last.size.toLocaleString("en")} ${last.size === 1 ? "draw" : "draws"} · seed ${last.seed}, T ${last.temperature}, logits ${last.logits.join(", ")}. Counts in token order · ${last.counts.join(", ")}.</p>` : ""}
        <p id="neural-replay" aria-live="polite"></p>
        <div class="repeat-controls"><button>Restart replay</button><button>Replay</button><button>Next token</button><button>Fast-forward</button></div>
        <button id="neural-export">Export samples</button>`;
      const [restart, play, next, end] =
        samples.querySelector(".repeat-controls").children;
      let cursor = run.size === 1 ? 1 : 0;
      function update() {
        const index = cursor ? run.sampled[cursor - 1] : null;
        const unit = run.firstDraws[cursor - 1];
        const interval =
          unit === undefined
            ? ""
            : ` Draw ${number(unit)} is in the token’s interval [${number(
                run.probabilities
                  .slice(0, index)
                  .reduce((sum, probability) => sum + probability, 0),
              )}, ${number(
                run.probabilities
                  .slice(0, index + 1)
                  .reduce((sum, probability) => sum + probability, 0),
              )}). Values rounded.`;
        samples.querySelector("#neural-replay").textContent =
          index === null
            ? `0 / ${run.size} · Ready to replay.`
            : `${cursor} / ${run.size} · The probe will ${vocabulary[index]}.${interval}`;
        next.disabled = end.disabled = cursor === run.size;
        play.textContent = timer
          ? "Pause"
          : cursor && cursor < run.size
            ? "Resume"
            : "Replay";
      }
      restart.onclick = () => {
        pause();
        cursor = 0;
        update();
      };
      next.onclick = () => {
        cursor++;
        if (cursor === run.size) pause();
        update();
      };
      end.onclick = () => {
        pause();
        cursor = run.size;
        update();
      };
      play.onclick = () => {
        if (timer) pause();
        else {
          if (cursor === run.size) cursor = 0;
          timer = setInterval(next.onclick, 500);
        }
        update();
      };
      samples.querySelector("#neural-export").onclick = () =>
        download(
          {
            version: 1,
            generator: "32-bit LCG",
            vocabulary,
            batches: history.map((batch) => ({
              ...batch,
              sampled: Array.from(batch.sampled),
            })),
          },
          "odds-next-token",
        );
      update();
    }
    renderDistribution();
    if (history.length) renderSample(history.at(-1));
    buttons([
      ["Back to lesson", lesson],
      ["Explore binary sigmoid", binary],
    ]);
  }

  function predict() {
    show(
      "Predict what temperature changes",
      "<p>Two unequal logits are 3 and 1. What happens after raising the temperature from one to two, before sampling?</p>",
    );
    buttons(
      [
        "The probabilities get closer",
        "The larger score becomes less likely than the smaller one",
        "Both probabilities stay fixed",
      ].map((answer, index) => [
        answer,
        () => {
          log("Sampling temperature", "Multiple choice", index === 0);
          show(
            "Check the score gaps",
            "<p>The scaled scores are 1.5 and 0.5. Their gap falls from two to one, so the probabilities get closer. The larger score remains larger.</p>",
          );
          buttons([
            ["Try again", predict],
            ["Open the next-token lab", experiment],
            ["Transfer to Python", () => work(26)],
          ]);
        },
      ]),
    );
  }
  lesson();
}
