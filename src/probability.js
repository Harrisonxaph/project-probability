import {
  checkpoints,
  displayShare,
  fraction,
  fromShare,
} from "./probability-model.js";

export function probabilityCalculator({
  show,
  body,
  buttons,
  log,
  work,
  onCleanup,
  initial,
  context,
}) {
  let ratio = initial;
  const open = () => {
    show(
      "Probability Calculator",
      `
      <p>Count the equally likely slots that give you the result you want. Divide by the number of slots.</p>
      <p class="prob-context"></p>
      <p>On a fair die, one of the six faces shows six, so the chance of rolling a six is <b>1 / 6</b>. A loaded die needs a model of how often each face lands.</p>
      <details><summary>Read the notation</summary><p>P(A) means the probability of event A. An event is a result or group of results, such as rolling a six. The top number counts matches. The bottom number counts all possible slots. The slash means divide.</p></details>
      <form id="fraction-form">
        <div class="prob-fields">
          <label>Matching slots<input name="matchingSlots" inputmode="numeric" maxlength="11"></label>
          <label>Total slots<input name="total" inputmode="numeric" maxlength="11"></label>
        </div><button>Apply fraction</button>
      </form>
      <div class="prob-fields">
        <form id="decimal-form"><label>Decimal<input name="share" inputmode="decimal" maxlength="12"></label><button>Apply decimal</button></form>
        <form id="percent-form"><label>Percentage (%)<input name="share" inputmode="decimal" maxlength="12"></label><button>Apply percentage</button></form>
      </div>
      <label>Adjust visual share<input id="share-slider" type="range" min="0"></label>
      <meter id="share-meter" aria-label="Matching share" min="0" max="1"></meter>
      <p id="prob-value" aria-live="polite"></p>
      <p id="prob-error" role="alert"></p>
      <details><summary>Read the Python</summary>
        <pre id="prob-code"></pre>
        <p>Each = gives the value on the right a name. Python reads matches and total, divides them with /, and stores the result as a float. print displays that value. Multiply the share by 100 for a percentage. Without division you have counts. A zero total makes division undefined.</p>
        <button id="practice-ratio">Run this example in Python</button>
      </details>`,
    );
    body.querySelector(".prob-context").textContent = context;
    const counts = body.querySelector("#fraction-form");
    const decimal = body.querySelector("#decimal-form");
    const percent = body.querySelector("#percent-form");
    const slider = body.querySelector("#share-slider");
    const error = body.querySelector("#prob-error");
    const source = () =>
      `matches = ${ratio.numerator}\ntotal = ${ratio.denominator}\nprobability = matches / total\nprint(probability)`;
    function render() {
      const { numerator, denominator } = ratio;
      const share = numerator / denominator;
      const dec = displayShare(ratio);
      const pct = displayShare(ratio, true);
      counts.elements.matchingSlots.value = numerator;
      counts.elements.total.value = denominator;
      decimal.elements.share.value = dec.text;
      percent.elements.share.value = pct.text;
      slider.max = Math.min(denominator, 1000);
      slider.value = Math.round(share * Number(slider.max));
      slider.setAttribute("aria-valuetext", `${pct.text} percent`);
      body.querySelector("#share-meter").value = share;
      body.querySelector("#prob-code").textContent = source();
      body.querySelector("#prob-value").textContent =
        `P(A) = ${numerator} / ${denominator} ${dec.approximate ? "≈" : "="} ${dec.text} · ${pct.approximate ? "≈ " : ""}${pct.text}%\n` +
        (numerator === 0
          ? "Impossible under this model."
          : numerator === denominator
            ? "Certain under this model."
            : "A chance between impossible and certain.") +
        (dec.approximate || pct.approximate
          ? " The fraction keeps its original precision."
          : "") +
        (denominator > 1000
          ? " The slider moves in coarse steps. Use the count fields for exact edits."
          : "");
    }
    function apply(form, read) {
      form.onsubmit = (event) => {
        event.preventDefault();
        try {
          ratio = read();
          error.textContent = "";
          render();
        } catch (problem) {
          error.textContent = problem.message;
        }
      };
    }
    apply(counts, () =>
      fraction(counts.elements.matchingSlots.value, counts.elements.total.value),
    );
    apply(decimal, () =>
      decimal.elements.share.value === displayShare(ratio).text
        ? ratio
        : fromShare(decimal.elements.share.value),
    );
    apply(percent, () =>
      percent.elements.share.value === displayShare(ratio, true).text
        ? ratio
        : fromShare(percent.elements.share.value, true),
    );
    slider.oninput = () => {
      ratio = {
        ...ratio,
        numerator: Math.round(
          (Number(slider.value) * ratio.denominator) / Number(slider.max),
        ),
      };
      error.textContent = "";
      render();
    };
    body.querySelector("#practice-ratio").onclick = () => work(3, source());
    render();
    buttons([
      ["Compare with sampled flips", compare],
      ["Check your calculation", practice],
      ["Repair a Python ratio", () => work(7)],
    ]);
  };

  function practice() {
    show(
      "Calculate a share",
      '<p>A robot ran four test routes and completed three. Enter the percentage of routes completed.</p><form id="ratio-check"><label>Completion percentage<input name="answer" inputmode="decimal" maxlength="12"></label><button>Check answer</button></form><p role="status"></p>',
    );
    const form = body.querySelector("form");
    form.onsubmit = (event) => {
      event.preventDefault();
      try {
        const { numerator, denominator } = fromShare(
          form.elements.answer.value,
          true,
        );
        const correct = 4 * numerator === 3 * denominator;
        log("Observed proportions", "Calculation", correct);
        body.querySelector("[role=status]").textContent = correct
          ? "3 ÷ 4 = 0.75. Multiply by 100 to get 75%. This measures these four routes."
          : "Start with completed routes over all routes: 3 / 4. As a smaller example, 1 out of 2 is 0.5 or 50%. Try again.";
      } catch (error) {
        body.querySelector("[role=status]").textContent = error.message;
      }
    };
    buttons([
      [
        "Hint",
        () => {
          body.querySelector("[role=status]").textContent =
            "Divide three by four, then multiply by 100.";
        },
      ],
      ["Back to calculator", open],
      ["Transfer to Python", () => work(8)],
    ]);
  }

  function compare() {
    show(
      "Expected chance and observed share",
      `
      <p>A fair coin model gives Heads one of two equally likely slots, so its theoretical probability is 50%. The observed share is Heads counted ÷ flips actually run.</p>
      <p>Predict whether every larger sample will be closer to 50%. Then grow one seeded sample and compare each checkpoint.</p>
      <form id="prob-sample">
        <div class="prob-fields"><label>Seed<input type="number" min="0" max="4294967295" value="42" name="seed" required></label>
        <label>Largest sample<select name="last">${checkpoints.map((n) => `<option value="${n}" ${n === 100000 ? "selected" : ""}>${n.toLocaleString()}</option>`).join("")}</select></label></div>
        <button>Compare samples</button>
      </form><p id="sample-status" role="status"></p><div id="sample-results"></div>
      <details><summary>What the law of large numbers says</summary><p>For independent flips with the same probability, the sample share gets close to that probability in the long run. It can move farther away at the next checkpoint. A streak of Tails leaves the next fair flip at 50% Heads. This browser demonstration uses the M2 seeded pseudorandom generator. It illustrates the behaviour and does not prove the theorem or establish independence.</p></details>
      <p>An engineer can use observed success rates to monitor a robot on test routes. To generalise to new routes, check whether those tests represent what the robot will face.</p>`,
    );
    const form = body.querySelector("#prob-sample");
    const status = body.querySelector("#sample-status");
    const results = body.querySelector("#sample-results");
    let worker;
    const stop = () => {
      worker?.terminate();
      worker = undefined;
    };
    onCleanup(stop);
    form.onsubmit = (event) => {
      event.preventDefault();
      stop();
      results.replaceChildren();
      status.textContent = "Sampling…";
      const pending = (worker = new Worker("probability-worker.js", {
        type: "module",
      }));
      pending.onerror = () => {
        if (pending === worker) {
          stop();
          status.textContent = "Sampling unavailable. Reload and retry.";
        }
      };
      pending.onmessage = ({ data }) => {
        if (pending !== worker) return;
        stop();
        if (data.error) {
          status.textContent = data.error;
          return;
        }
        const worse = data.samples.find((row) => row.worse);
        status.textContent = worse
          ? `At ${worse.total.toLocaleString()} flips, the share moved farther from 50% than at the previous checkpoint.`
          : "Try seed 42 with at least 1,000 flips to see the share temporarily move farther away.";
        results.innerHTML = `<table class="prob-table"><caption>One growing sample · fair coin simulation</caption>
          <thead><tr><th scope="col">Flips</th><th scope="col">Expected</th><th scope="col">Observed</th></tr></thead><tbody>
          ${data.samples.map(({ heads, total, worse }) => `<tr><th scope="row">${total.toLocaleString()}</th><td>50%</td><td>${((100 * heads) / total).toFixed(2)}%<small>${heads.toLocaleString()} / ${total.toLocaleString()}${worse ? " · farther away" : ""}</small></td></tr>`).join("")}</tbody></table>`;
      };
      pending.postMessage({
        seed: form.elements.seed.valueAsNumber,
        last: Number(form.elements.last.value),
      });
    };
    buttons([["Back to calculator", open]]);
  }

  open();
}
