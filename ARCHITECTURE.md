# Static architecture
build.js copies src and pinned interpreter assets to dist. No secrets or backend. The shell fetches records.json before enabling controls. A content-keyed service worker precaches core assets. Runtime requests cache on first use. Keep the worker scope on a dedicated origin. Bump the cache when changing runtime assets.

- index.html and style.css own structure, focus, 44px controls, reduced motion and stacking below 951px. art.js draws inline SVG, with text equivalents.
- app.js owns session state, dialogs and event wiring. A trial is {experiment, mode, items, seed, value}. A null seed denotes a browser sample. Last 50 session entries are replayable and all export.
- model.js owns validation, evidence scoring and trace construction. Each step is [zero-based source line, title, explanation]. A new draw replaces current playback. Inspector history is derived from the visible prefix.
- reference.py generates rows indexed by seed, with coin string and die integer. Only the result and runtime are recorded. Intermediate explanations are authored, not interpreter instrumentation.
- worker.js loads Pyodide on demand. A fresh dedicated worker checks the Python AST, limits input to 800 characters and simple statements, exposes a scoped Random instance via a restricted import, compiles and executes each statement and snapshots state. The browser terminates it on stop, navigation or timeout (45 seconds). No learner source enters fetch or persistence. No hard browser memory ceiling. This teaching subset is not a security boundary for hostile multi-user hosting.
- localStorage holds one versioned progress document. Export before clearing site data. No cross-device synchronization or concurrent-tab merge.

M2 adds a separate recorded debugger fixture and a module worker for batch sampling. The worker transfers one byte per result. The UI keeps a bounded session history and only renders the current replay position and recent summaries. Workshop loops run over the exercise input or a bounded range with no nested loops.

M3 adds a pure ratio model, an interactive calculator and a worker that aggregates checkpoints from an M2 coin batch. The ratio model stores integer counts and uses integer arithmetic to format rounded displays. The worker returns one summary per checkpoint. Both the calculator and worker load from the core offline cache. The calculator opens with the current arcade experiment's matching-slot counts.

M4 separates lessons, numerical models, CPython reference traces and browser rendering. The descriptive explorer holds up to 100 integer measurements in memory. Equal-width bins include the lower edge and exclude the upper edge. Discrete shape charts render computed probability masses. The normal view samples density for the curve and computes interval areas separately using composite Simpson integration in standard units over ±8 standard deviations.

M5 uses a pure integer draw-tree model, a shared 2×2 contingency summary, and a bounded browser sampler in a separate module worker. Branch and table views consume the same count model. Independence uses BigInt cross-products, and undefined conditional shares carry null. A version 1 progress record can optionally store the last condition lesson. CPython recordings and the restricted local workshop cover Boolean expressions and nested branches.

M6 adds a two-route decision model. Whole-percent input keeps expected fuel in integer hundredths until display and preserves exact risk, equality and tie checks. A distinct CPython trace records assignment, calls, parameter values and returned values. The local workshop checks two bounded function exercises using five input cases per function. A saved baseline and capped scenario history stay in memory and can be exported.
