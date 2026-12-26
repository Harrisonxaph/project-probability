# Project Odds
The Probability and AI Engineering Laboratory · AI Engineering Academy · Build 05 · Catalogue 25

Can you name both sides of a coin before you know which one will land face up? Choose **Start here**, then flip, inspect, and write a draw from memory. The menu opens Python Workshop and local progress on phones.

![Probability Arcade](docs/1440.png)
[Phone](docs/375.png) · [Tablet](docs/820.png)

## Local use
With Node 24 and Python 3.12 on PATH as python3, run `npm ci` and `npm start`. Open http://127.0.0.1:8050. Windows users can run `npm run build` followed by `py -m http.server 8050 --bind 127.0.0.1 -d dist`. Static hosting serves `dist` after `npm run build`. Use HTTPS on phones. No account, API or server-side execution.

Wait for the offline indicator. Run one workshop example while connected to cache the optional local interpreter. Browser storage can be cleared or evicted, especially in private mode. Export JSON regularly. History is per session.

Read [architecture](ARCHITECTURE.md), [validation](TESTING.md), [scope](PROGRESS.md) and [milestones](ROADMAP.md). M0 through M14.

## GitHub Pages

A repository administrator can enable Pages under **Settings → Pages** by selecting **GitHub Actions** as the source. GitHub requires an eligible plan to publish from a private repository. After enabling Pages, run **Deploy Project Odds to GitHub Pages** from `main` in the **Actions** tab, or push a change to `main`. The workflow builds and publishes `dist`. The `github-pages` deployment shows the site URL.

## Repeated experiments
Open **Repeated experiments** for three loop lessons, a ten-flip CPython recording, seeded browser batches and independent tally exercises. See the [phone batch view](docs/m2-batch.png).

## Probability calculator
Open **Inspect the maths** or **Mathematics Workshop** to convert between fractions, decimals, percentages and visual shares. Compare a fair coin's expected share with observed shares from one growing sample. [Calculator](docs/m3-calculator.png) · [Sample comparison](docs/m3-comparison.png)

## Distribution Laboratory
Open **Distribution Laboratory** for twelve short lessons, editable robot measurements, three probability models and Python frequency exercises. [Measurement explorer](docs/m4-measurements.png) · [Normal distribution](docs/m4-normal.png)

## Conditional Probability
Open **Conditional Probability** to compare coloured draws with and without replacement, explore both directions of a fictional sensor table, and inspect Python branches. [Draw tree](docs/m5-tree.png) · [Sensor table](docs/m5-sensor.png)

## Decision Laboratory
Open **Decision Laboratory** to compare fictional probe routes under uncertain weather. Inspect Python function calls and return values, calculate a weighted cost, and explore how fuel and risk limits change the decision. [Mission planner](docs/m6-planner.png) · [Route comparison](docs/m6-comparison.png)

## Monte Carlo Laboratory
Open **Monte Carlo Laboratory** to simulate up to 100,000 fictional probe journeys, compare estimated risk with an exact model calculation, and inspect uncertainty. The optional local NumPy comparison times an ordinary Python loop and a vectorized calculation on identical inputs. [Journey results](docs/m7-journeys.png) · [NumPy comparison](docs/m7-numpy.png)

## Bayesian Evidence Laboratory
Open **Bayesian Evidence Laboratory** to trace the warning counts in a fictional fleet, update one engine’s probability as new reports arrive, and apply Bayes’ theorem in Python. [Engine cohort](docs/m8-cohort.png) · [Sequential updates](docs/m8-sequence.png)

## Bayesian Networks
Open **Bayesian Networks** to model equipment dependencies, observe instrument readings, and compare variable elimination with explicit world enumeration. [Equipment network](docs/m9-network.png) · [Conditional tables](docs/m9-tables.png)

## Probabilistic Machine Learning
Open **Probabilistic Machine Learning** to fit logistic regression and Bernoulli Naive Bayes locally on fictional engine records. Compare a hand prediction and explore how thresholds change validation decisions. The optional runtime can run offline after its first successful download. [Model predictions](docs/m10-models.png) · [Validation decisions](docs/m10-validation.png)

## AI Confidence Laboratory
Open **AI Confidence Laboratory** to compare forecast scores with observed fault shares, inspect Brier score and log loss, and run a three-way held-out comparison using local scikit-learn. The optional runtime can run offline after its first successful download. [Final results](docs/m11-results.png) · [Reliability diagram](docs/m11-reliability.png)

## Neural Network Probabilities
Open **Neural Network Probabilities** to inspect recorded PyTorch tensors, calculate sigmoid and softmax, and sample the next token in a fictional probe instruction. [Probabilities](docs/m12-probabilities.png) · [Sampling](docs/m12-sampling.png)

## Tracking Under Uncertainty
Open **Tracking Under Uncertainty** to follow a probe’s predicted position through a noisy observation and particle resampling. [Rail tracking](docs/m13-rail.png) · [Two-dimensional map](docs/m13-map.png)

## Spacecraft Search and Rescue
Open **Spacecraft Search and Rescue** for the capstone mission, matched search-policy experiments and the final qualification. [Mission map](docs/m14-mission.png) · [Policy comparison](docs/m14-comparison.png) · [Release readiness](RELEASE_READINESS.md)
