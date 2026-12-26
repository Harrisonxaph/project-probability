import { networkLessons } from "./network-lessons.js";
import {
  assignments,
  bitKeys,
  chain,
  enumerate,
  equipment,
  labels,
  parsePercent,
  propagate,
  sharedCause,
  validateNetwork,
} from "./network-model.js";
import { percentage } from "./evidence-model.js";

let network = sharedCause();
let evidence = { warning: 1 };
let query = "fault";

const stateLabel = (value) => (value ? "Yes" : "No");
const givenLabel = (parents, bits) =>
  parents.length
    ? parents
        .map((name, i) => `${labels[name]}: ${stateLabel(Number(bits[i]))}`)
        .join(" · ")
    : "No parents · prior";

function graph(net) {
  const order = validateNetwork(net);
  const levels = {};
  for (const name of order)
    levels[name] = net[name].parents.length
      ? 1 + Math.max(...net[name].parents.map((parent) => levels[parent]))
      : 0;
  const height = Math.max(...Object.values(levels)) * 78 + 62;
  const positions = {};
  for (const name of order) {
    const row = order.filter((node) => levels[node] === levels[name]);
    positions[name] = {
      x: (360 * (row.indexOf(name) + 0.5)) / row.length,
      y: 30 + levels[name] * 78,
    };
  }
  const edges = order.flatMap((child) =>
    net[child].parents.map((parent) => [parent, child]),
  );
  return `<figure class="network-map"><figcaption>Direct dependencies</figcaption>
    <svg viewBox="0 0 360 ${height}" role="img" aria-label="${edges.length ? edges.map(([a, b]) => labels[a] + ` points to ` + labels[b]).join(". ") : "Three nodes with no arrows"}">
      <defs><marker id="network-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#96a9dc"/></marker></defs>
      ${edges
        .map(([a, b]) => {
          const from = positions[a];
          const to = positions[b];
          const path =
            levels[b] - levels[a] > 1
              ? `M${from.x} ${from.y + 19} Q${from.x + 112} ${(from.y + to.y) / 2} ${to.x} ${to.y - 21}`
              : `M${from.x} ${from.y + 19} L${to.x} ${to.y - 21}`;
          return `<path d="${path}" fill="none" stroke="#96a9dc" stroke-width="2" marker-end="url(#network-arrow)"/>`;
        })
        .join("")}
      ${order
        .map(
          (
            name,
          ) => `<g transform="translate(${positions[name].x},${positions[name].y})"><rect x="-53" y="-19" width="106" height="38" rx="8" fill="#242345" stroke="${Object.hasOwn(evidence, name) ? "#63dfeb" : "#8774c4"}"/>
      <text text-anchor="middle" y="5" fill="#f3f5ff" font-size="12">${labels[name]}</text></g>`,
        )
        .join("")}
    </svg>
    <p>${edges.length ? edges.map(([a, b]) => `${labels[a]} → ${labels[b]}`).join(" · ") : "No incoming dependencies. Each node uses its own prior."}</p></figure>`;
}

export function networkLab({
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
    const item = networkLessons[stage];
    remember(stage);
    log(item.topic, "Viewed");
    show(
      "Bayesian Networks",
      `<label>Choose a lesson<select id="network-lesson">${networkLessons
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
      ["Open the equipment network", lab],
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
      ...(stage < networkLessons.length - 1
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
            ["Repair a nested lookup", () => work(19)],
          ]
        : []),
    ]);
  }

  async function inspect() {
    const { code, notes, title, topic } = networkLessons[stage];
    const currentLesson = stage;
    show(
      title + " · CPython replay",
      '<div id="network-trace">Loading recording…</div>',
    );
    const panel = body.querySelector("#network-trace");
    let timer;
    onCleanup(() => clearInterval(timer));
    try {
      const response = await fetch("network-reference.json");
      if (!response.ok) throw new Error("Recording unavailable");
      const { recordings, version } = await response.json();
      if (!panel.isConnected) return;
      const events = recordings[currentLesson];
      panel.innerHTML = `<p>Recorded in CPython ${version}. The inspector shows state before the highlighted line.</p>
        <pre class="repeat-code"></pre><p id="network-step" aria-live="polite"></p><p id="network-vars"></p>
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
          ...code.split("\n").map((source, i) => {
            const el = document.createElement("code");
            el.textContent = `${i + 1}  ${source}`;
            if (line === i + 1) el.setAttribute("aria-current", "step");
            return el;
          }),
        );
        panel.querySelector("#network-step").textContent =
          `Step ${step + 1} of ${events.length} · ${line ? notes[line - 1] : "The program ended."}`;
        panel.querySelector("#network-vars").textContent = [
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
        ["Open the equipment network", lab],
      ]);
    } catch {
      panel.textContent = "The recording could not load. Reload and retry.";
    }
  }

  function lab() {
    show(
      "Inspect an equipment network",
      `
      <p>Set any observations and choose the question to ask. The model updates all connected probabilities, including from an instrument back to a possible cause.</p>
      <form id="network-observations"><div class="network-fields">
        ${equipment
          .map(
            (name) => `<label>${labels[name]} observed<select name="${name}">
          <option value="">Unknown</option><option value="1" ${evidence[name] === 1 ? "selected" : ""}>Yes</option>
          <option value="0" ${evidence[name] === 0 ? "selected" : ""}>No</option></select></label>`,
          )
          .join("")}
        <label>Query probability of Yes<select name="query">${equipment.map((name) => `<option value="${name}" ${query === name ? "selected" : ""}>${labels[name]}</option>`).join("")}</select></label>
      </div><button>Update evidence</button></form>
      <div id="network-graph"></div><div id="network-inference"></div>
      <button id="network-export">Export network and result</button>`,
    );
    const form = body.querySelector("form");
    function render() {
      body.querySelector("#network-graph").innerHTML = graph(network);
      const result = propagate(network, query, evidence);
      const exact = enumerate(network, query, evidence);
      const total = result.weights[0] + result.weights[1];
      const match = result.weights.every(
        (weight, i) => weight === exact.weights[i],
      );
      const evidenceText = equipment
        .filter((name) => Object.hasOwn(evidence, name))
        .map((name) => `${labels[name]}: ${stateLabel(evidence[name])}`)
        .join(" · ");
      body.querySelector("#network-inference").innerHTML = `
        <p id="network-posterior" role="status">${
          !match
            ? "Inference and enumeration disagree."
            : total
              ? `${labels[query]} = Yes · ${percentage(result.weights[1], total)}`
              : "Posterior undefined. No world with positive probability matches these observations."
        }</p>
        <p>Evidence · ${evidenceText || "none"}. Its probability is ${percentage(total, exact.denominator)}.</p>
        <p id="network-agreement">${match ? "Variable elimination and world enumeration agree exactly." : "Check the inference before using this result."}</p>
        <details><summary>Why the factors work</summary><p>Each node contributes its probability given its direct parents. The network assumes a node is independent of its non-descendants once its parents are given. This is how one row per node is enough to compute each joint weight. Evidence can affect connected nodes even when arrows point the other way.</p>
        <p>In the shared-cause model, warning and heat are independent given the fault state. Learning about one can still change beliefs about the other when fault is unknown. A connection is a modeling assumption.</p></details>
        <details><summary>Read the nested Python dictionary</summary><p>Each node has a parent list and a dictionary of rows. A row key follows the parent order, with 0 for No and 1 for Yes. An empty key marks a prior. Each row stores No then Yes in tenths of a percent.</p>
        <pre class="repeat-code">network = ${JSON.stringify(network, null, 2)}</pre></details>
        <details><summary>Inspect variable elimination</summary>
          <p>Retain rows matching the evidence. For each hidden node, multiply the factors that use it, then sum its Yes and No terms. The numbers below are scaled integer weights rather than probabilities. Normalizing at the end cancels the scale.</p>
          ${
            result.steps.length
              ? result.steps
                  .map(
                    ({ variable, inputs, output }) => `
            <h3>Sum out ${labels[variable]}</h3><p>Multiply factors over ${inputs.map((vars) => vars.map((name) => labels[name]).join(" + ")).join(" and ")}.</p>
            <ul>${assignments(output.vars)
              .map(
                (state, i) =>
                  `<li>${givenLabel(output.vars, bitKeys(output.vars.length)[i])} · ${output.values.get(output.vars.map((name) => state[name]).join(""))}</li>`,
              )
              .join("")}</ul>`,
                  )
                  .join("")
              : "<p>All non-query nodes are observed. Multiply the remaining evidence-constrained factors directly.</p>"
          }
          <p>Final weights · Yes ${result.weights[1]}, No ${result.weights[0]}. Divide the Yes weight by their sum when that sum is positive.</p></details>
        <details id="network-worlds"><summary>Inspect all eight worlds</summary>
          <table class="prob-table"><caption>Joint probabilities before evidence</caption><thead><tr>
            ${equipment.map((name) => `<th scope="col">${labels[name]}</th>`).join("")}<th scope="col">Weight</th><th scope="col">Evidence</th></tr></thead>
          <tbody>${exact.worlds
            .map(
              (
                world,
              ) => `<tr>${equipment.map((name) => `<td>${stateLabel(world.state[name])}</td>`).join("")}
            <td>${percentage(world.weight, exact.denominator)}</td><td>${world.matches ? "Keep" : "Skip"}</td></tr>`,
            )
            .join("")}</tbody></table>
          <p>For example, the world with all three states set to Yes multiplies ${exact.worlds
            .at(-1)
            .terms.map((term) => percentage(BigInt(term), 1000n))
            .join(" × ")}.</p>
        </details>`;
      body.querySelector("#network-export").onclick = () =>
        download(
          {
            version: 1,
            scale: 1000,
            network,
            evidence,
            query,
            weights: result.weights.map(String),
            denominator: String(exact.denominator),
          },
          "odds-equipment-network",
        );
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      evidence = Object.fromEntries(
        equipment
          .filter((name) => form.elements[name].value !== "")
          .map((name) => [name, Number(form.elements[name].value)]),
      );
      query = form.elements.query.value;
      render();
    };
    render();
    buttons([
      ["Edit network and tables", editor],
      ["Back to lesson", lesson],
    ]);
  }

  function editor() {
    show(
      "Build the equipment network",
      `<p>Choose the direct parents of each node. A new combination of parents starts with 50% Yes and 50% No in each row. Each row describes the child under one specific parent combination.</p>
      <form id="network-edges"><div class="network-parent-fields">${equipment
        .map(
          (child) =>
            `<fieldset><legend>Parents of ${labels[child]}</legend>${equipment
              .filter((parent) => parent !== child)
              .map(
                (parent) =>
                  `<label><input type="checkbox" name="${child}-${parent}" ${network[child].parents.includes(parent) ? "checked" : ""}> ${labels[parent]}</label>`,
              )
              .join("")}</fieldset>`,
        )
        .join("")}</div><button>Apply arrows</button></form>
      <p id="network-editor-error" role="alert"></p>
      <button id="shared-network">Shared-cause preset</button><button id="chain-network">Chain preset</button>
      <div id="network-editor-map">${graph(network)}</div>
      <form id="network-cpts"><div id="network-rows"></div><button>Apply probabilities</button></form><p id="network-cpt-error" role="alert"></p>`,
    );
    const edges = body.querySelector("#network-edges");
    const cpts = body.querySelector("#network-cpts");
    const error = body.querySelector("#network-editor-error");
    const cptError = body.querySelector("#network-cpt-error");
    function values() {
      body.querySelector("#network-editor-map").innerHTML = graph(network);
      for (const child of equipment)
        for (const parent of equipment.filter((parent) => parent !== child))
          edges.elements[child + "-" + parent].checked =
            network[child].parents.includes(parent);
      body.querySelector("#network-rows").innerHTML = equipment
        .map((name) => {
          const { parents, rows } = network[name];
          const inputs = bitKeys(parents.length).map((bits) => {
            const [no, yes] = rows[bits];
            return `<fieldset><legend>${givenLabel(parents, bits)}</legend><div class="network-fields">
            <label>No (%)<input name="${name}-${bits}-no" inputmode="decimal" maxlength="5" required value="${no / 10}"></label>
            <label>Yes (%)<input name="${name}-${bits}-yes" inputmode="decimal" maxlength="5" required value="${yes / 10}"></label></div></fieldset>`;
          });
          return `<section class="network-cpt"><h3>${labels[name]}</h3>${inputs.join("")}</section>`;
        })
        .join("");
    }
    edges.onsubmit = (event) => {
      event.preventDefault();
      try {
        const next = Object.fromEntries(
          equipment.map((child) => {
            const parents = equipment.filter(
              (parent) =>
                parent !== child &&
                edges.elements[child + "-" + parent].checked,
            );
            const retained =
              JSON.stringify(parents) ===
              JSON.stringify(network[child].parents);
            const rows = retained
              ? network[child].rows
              : Object.fromEntries(
                  bitKeys(parents.length).map((bits) => [bits, [500, 500]]),
                );
            return [child, { parents, rows }];
          }),
        );
        validateNetwork(next);
        network = next;
        error.textContent = cptError.textContent = "";
        values();
      } catch (problem) {
        error.textContent = problem.message;
      }
    };
    cpts.onsubmit = (event) => {
      event.preventDefault();
      try {
        const next = Object.fromEntries(
          equipment.map((name) => {
            const { parents, rows } = network[name];
            return [
              name,
              {
                parents,
                rows: Object.fromEntries(
                  Object.keys(rows).map((bits) => [
                    bits,
                    [
                      parsePercent(cpts.elements[`${name}-${bits}-no`].value),
                      parsePercent(cpts.elements[`${name}-${bits}-yes`].value),
                    ],
                  ]),
                ),
              },
            ];
          }),
        );
        validateNetwork(next);
        network = next;
        cptError.textContent = "Probabilities applied. Each row sums to 100%.";
      } catch (problem) {
        cptError.textContent = problem.message;
      }
    };
    function preset(create) {
      network = create();
      error.textContent = cptError.textContent = "";
      values();
    }
    body.querySelector("#shared-network").onclick = () => preset(sharedCause);
    body.querySelector("#chain-network").onclick = () => preset(chain);
    values();
    buttons([
      ["Back to observations", lab],
      ["Back to lesson", lesson],
    ]);
  }

  function predict() {
    show(
      "Predict the effect of new evidence",
      "<p>In the shared-cause model, a power fault raises both the warning chance and the heat alarm chance. You know only that the warning light is on. A heat alarm now arrives. Which way should the fault probability move?</p>",
    );
    buttons(
      ["Rise", "Fall", "Stay the same"].map((answer, index) => [
        answer,
        () => {
          log("Network evidence", "Multiple choice", index === 0);
          show(
            "Check the prediction",
            "<p>Under the preset, the heat alarm is more likely with a fault than without one. After the warning, it raises the fault estimate from about 47.06% to 75.68%. An alarm does not guarantee a fault.</p>",
          );
          buttons([
            ["Try again", predict],
            ["Open the equipment network", lab],
            ["Transfer to Python", () => work(20)],
          ]);
        },
      ]),
    );
  }

  lesson();
}
