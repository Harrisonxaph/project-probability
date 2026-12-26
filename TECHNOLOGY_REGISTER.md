# Technology register
Only the first group is active. Later tools are curriculum candidates, not dependencies. Each row names a problem, input, operation, output, advantage and boundary.

|Active tool|Job and mechanism|Alternative and AI relevance|
|---|---|---|
|Python 3.12|Interpreter evaluates statements and returns state and output. Clear sequential logic, with overhead per instruction.|Hand trace tiny programs before implementing AI tests.|
|random|A seeded generator converts state to pseudorandom bits and samples a list position or integer. Repeatable within a runtime, unsuitable for secrets.|Draw paper slips for intuition. Reproduce robot test cases.|
|Pyodide|WebAssembly CPython runs allowed source locally and returns snapshots. Portable but a substantial optional download.|Desktop CPython can run the same core examples for AI prototyping.|
|JavaScript and browser APIs|Events update state. Math.random selects indices. Workers isolate computation and caches retain responses. Browser storage may be evicted.|Python can compute samples independently. Browser coordinates interactive AI lessons.|
|SVG and CSS|Coordinates and style rules draw scalable labelled objects without estimating probabilities. Complex dense plots may need Canvas.|Printed tables can communicate the same data during debugging.|

|Later technology|Input, operation and output|Simpler route, strengths and limits for AI|
|---|---|---|
|math|Numbers through functions such as sqrt to scalar results|Powers for simple roots. Accurate scalar distances, no array pipeline.|
|statistics|Records aggregated into descriptive summaries|Sum and divide for mean. Quick data checks, no causal inference.|
|NumPy|Typed arrays through vectorized kernels to numeric arrays|List loops first. Fast simulations with memory costs.|
|SciPy|Parameters and observations through distribution algorithms to probabilities|Enumerate small spaces first. Broad scientific coverage depends on valid assumptions.|
|Pandas|Rows grouped and filtered into tables|Use dictionaries first. Convenient experiment audits, memory overhead.|
|Scikit-learn|Fit features and labels to estimate class scores|Manual small counts first. Standard evaluation tools, no guarantee of calibration.|
|Matplotlib|Series mapped to static scientific plots|Print a frequency table first. Reproducible diagnostics, limited native interaction.|
|Plotly|Series mapped to interactive chart specifications|Simple SVG first. Explore errors by zooming, higher payload.|
|PyTorch|Tensors transformed by model operations into logits and normalized scores|Use scalar arithmetic first. Efficient training, scores can mislead.|
|PyMC|Priors and data through inference to posterior samples|Enumerate a small grid first. Flexible uncertainty models require diagnostics.|

## M4 use
Python's built-in `statistics.multimode` receives the travel-time list, tallies values and returns every value tied for the highest count. A dictionary frequency table provides an ordinary Python alternative. The lesson uses `math.sqrt` to turn variance back into the original units and `math.exp` to evaluate density at a point. These functions return numbers. Browser arithmetic computes the students' edited examples, and HTML and SVG display the results. SciPy, NumPy and plotting libraries are unnecessary for these small examples.

## M7 use
NumPy 2.0.2 converts ordinary lists to typed arrays and produces arrays of random draws with PCG64. Array comparisons return Boolean masks. Summing across columns returns one detour count per journey. Compiled array operations can avoid Python iteration overhead at large sizes, with memory allocation and setup costs. Ordinary Python loops express the same calculation and support small hand checks. Pyodide executes both methods in an optional browser worker. HTML shows the returned measurements. This release requires no scientific dependency for the browser-only journey simulator.

## M10 use
Scikit-learn 1.6.1 receives binary feature rows and class labels. LogisticRegression estimates weights and an intercept and maps its score through the sigmoid. BernoulliNB estimates smoothed feature likelihoods within each class and normalizes their products. The plain Python worked example uses matching row counts to reproduce the tiny Bernoulli prediction. predict_proba returns one column per model class in classes_ order. SciPy and OpenBLAS support the optional fit through the locked Pyodide runtime. Display and threshold decisions use the returned scores. Model scores may be poorly calibrated.

## M11 use
The confidence study reuses the optional scikit-learn runtime. LogisticRegression first fits a base model on training loads and labels. A second logistic regression receives the base model's linear scores and calibration labels and returns a sigmoid adjustment. IsotonicRegression receives base probabilities and calibration labels and fits a monotone mapping. Both methods can change the quality of estimates in either direction. A reliability bin compares mean forecast with observed share. Browser arithmetic computes the Brier score and unclipped log loss for all three fixed methods on the same final cases.

## M12 use
CPU PyTorch 2.9.1 generates the tensor lesson recordings and reference cases. Tensors receive numeric data with a shape and dtype. sigmoid maps each individual score, softmax normalizes across a chosen dimension, cross_entropy compares raw logits with target indices, and multinomial samples indices using relative weights. Ordinary Python can implement the same scalar or small-list mathematics with exp, max and sum. PyTorch is useful for array operations and model training, but its runtime is unnecessary for these browser exercises. Project Odds ships the recorded tensors and Python output. Live JavaScript uses equivalent formulas and a different seeded generator.
