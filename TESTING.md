# Local checks
Run npm ci, npx playwright install chromium webkit, then npm test. Set WEBKIT=1 for both engines. Linux uses /usr/bin/chromium when available. WEBKIT_PATH optionally selects a compatible launcher. Browser system libraries are required. Keep port 8051 free. The suite refreshes docs screenshots.

- Python replays 2048 seeded programs and verifies stdout, types, both boundaries and fixture equality. No frequency-equality test.
- Node checks invalid counts, undefined ratios, empty lists, evidence caps, format validation and trace length.
- Playwright checks overflow at 375, 390, 430, 768, 820, 1024, 1440 and landscape 844×390. Exercise keyboard flip, reduced motion, fixed replay, stepping, variable types, reset, die, custom draw, lessons, Python diagnostics, coding, cache, persistence and JSON restore.
- Inspect docs images for wrapping and hierarchy. On physical hardware additionally test screen readers, focus return, rotation, keyboard overlap, cold startup and storage eviction. These remain manual release checks.

Test locally. No mandatory hosted workflow. Never claim viewport emulation establishes physical-device compatibility.

## M2 repeated experiments
`python3 repetition_reference.py --test` compares the full debugger trace with CPython and verifies 0–9, string and integer state, and all-Heads and all-Tails runs. The browser suite checks deterministic 100,000-trial batches, invalid parameters, one-trial comparison, fast-forward, offline loop replay, resume and genuine local Python. Tally exercises run on five inputs, including empty, all-match, no-match and mixed cases. The suite captures the mobile batch view.

## M3 probability calculator
The Node checks cover exact conversion, display rounding, endpoints, decimal precision limits, zero totals, invalid ranges and deterministic sample prefixes. The browser suite verifies all four edit paths, preservation of a repeating fraction, invalid-input feedback, a temporary increase in error, the calculation exercise and local Python checks while offline. Chromium captures the mobile calculator and comparison.

## M4 Distribution Laboratory
`python3 distribution_reference.py --test` compares actual CPython line events and stdout for twelve lesson examples. Node verifies ties, empty inputs, bin edges, sample versus population variance, degenerate binomial cases, normalization, and standard normal interval area. The Chromium and WebKit suite opens the lab offline, steps through a trace, edits measurements, checks sample variance and invalid data, changes shape controls using the keyboard, runs frequency repair and transfer code locally, and restores lesson progress after reload. Chromium captures the measurement and normal views.

## M5 Conditional Probability
The Python reference check verifies six complete recordings, the Boolean type, and the skipped inner branch when the first ball is Blue. Node verifies normalization and both replacement modes, both conditional directions, exact independence, absent events, invalid input and reproducible 100,000-trial draws. Playwright exercises the tree, observed table, export and replay, Python repair and transfer, and lesson resume offline. Chromium captures the tree and sensor table at phone width.

## M6 Decision Laboratory
The Python reference check verifies five recordings, including function argument state and the returned weighted mean. Node checks integer expected fuel, the inclusive threshold, exact fuel fits, ties, zero and full storm chance, impossible routes and invalid inputs. Browser checks inspect CPython calls, compare a saved baseline, export scenario history, check arithmetic, run return-value repair and transfer offline, and resume the lesson. Chromium captures the planner and route comparison.

## M7 Monte Carlo Laboratory
The Python reference check verifies four plain CPython recordings. Model checks cover exact benchmark probabilities, boundaries, valid intervals and reproducibility at 100,000 journeys. Browser tests run both local timed kernels on identical input, compare the measured counts with a separate Python RNG stream, rerun cached NumPy offline, inspect an array trace, repair a strict comparison, transfer the estimator to robot delays, export a batch and resume the last lesson. Chromium captures the journey results and NumPy comparison.

## M8 Bayesian Evidence Laboratory
`python3 evidence_reference.py --test` verifies six reference recordings, including the zero-warning guard. Model tests cover the canonical fleet, likelihood endpoints, warning and quiet posteriors, repeated independent reports and undefined evidence. Browser tests change the prevalence, reject invalid rates, inspect a Python trace, compare a duplicated report with a fresh report, recover from impossible evidence, export history, and run repair and transfer in local Python. Chromium captures the cohort and sequential update at phone width.

## M9 Bayesian Networks
`python3 network_reference.py --test` verifies six recorded lessons and the independent Fraction world benchmark. Node checks all 25 acyclic three-node graphs with normalized binary tables, every combination of three observations or unknowns, and every query node. It compares exact enumeration with elimination and checks invalid rows, cycles and impossible evidence. Browser tests inspect a CPython trace, observe two sensors, open the eight worlds, edit arrows and rows, export a result, run both Python exercises offline and resume the lesson. Chromium captures the equipment graph and conditional rows.

## M10 Probabilistic Machine Learning
`python3 classification_reference.py --test` verifies six plain CPython teaching recordings. Node checks binary inputs, disjoint IDs, both labels, manual smoothed Bayes, normalized probability rows and threshold equality for reversed class order. Browser checks train both actual local models, compare the hand result, change the validation threshold without changing scores, swap models, export results, refit from cached assets offline and complete Python repair and transfer. Chromium captures the probe predictions and the validation table.

## M11 AI Confidence Laboratory
`python3 confidence_reference.py --test` verifies six plain CPython teaching recordings. Node checks split IDs, binary inputs, Brier and log loss, zero and one predictions, empty data, and reliability boundary counts. Browser checks illustrate overestimation and underestimation, fit both calibrators in the cached local runtime, enforce a separate final reveal, switch reliability methods, export the comparison, and repair and transfer Brier calculations in Python. Chromium captures the final results and reliability diagram.

## M12 Neural Network Probabilities
The default test suite checks the lesson source fingerprints, re-executes the plain Python examples and verifies the stored PyTorch benchmarks with ordinary scalar arithmetic. For full reference reproduction, install CPU PyTorch 2.9.1 into a local Python 3.12 environment and run `python3 neural_reference.py --verify-torch`. The app and default tests do not install PyTorch. Node compares browser functions with the actual stored tensor results, checks logit offsets, temperature, equality, numerical extremes and seeded sampling. Browser checks cover offline replay, target loss, export, repair, transfer and resume. Chromium captures probability and sampling views.

## M13 Tracking Under Uncertainty
`python3 tracking_reference.py --test` verifies six plain CPython teaching recordings. Model tests compare a rail update with hand-calculated weights, check motion and sensor boundaries, verify normalized map mass and bounded particle coordinates, check repeatability, and exercise both zero-weight cases. Browser tests inspect all phases, switch to a 35-cell map, export history, and complete local Python repair and transfer offline. Chromium captures the rail and the two-dimensional map.

## M14 Spacecraft Search and Rescue
The CPython fixture check verifies four authored lesson recordings. Model tests cover predicted mass, a negative scan, zero evidence, stationarity after fuel exhaustion, invalid settings, deterministic matched comparisons, bounded histories and perfect signals. In the perfect-signal test the probability-guided policy succeeds on every mission. Browser checks play a successful mission and an exhausted one, inspect map layers and replay, export the mission, compare policies and complete the three qualification checks offline. Chromium captures the mission and matched-results views. See [release readiness](RELEASE_READINESS.md) for the final assessment.

## Release review
Run `node release-test.js` after the build to check keyboard focus through a dialog transition and back to the opener. The test serves the app at a nested path, caches one optional runtime asset, installs a content-only update, and verifies that the asset and another application scope's cache survive. It also checks offline navigation with query parameters. `WEBKIT=1` runs the same checks in WebKit. The full suite includes these checks.
