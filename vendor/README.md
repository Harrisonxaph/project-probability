# Optional browser NumPy package

The NumPy 2.0.2 WebAssembly wheel is the official Pyodide 0.27.7 build. It is served from the app origin and loaded only when the learner requests a NumPy calculation. The wheel contains NumPy and bundled-component license notices. The build verifies its SHA-256 against the pinned Pyodide package lock. [Upstream wheel](https://cdn.jsdelivr.net/pyodide/v0.27.7/full/numpy-2.0.2-cp312-cp312-pyodide_2024_0_wasm32.whl)

M10 also packages the official scikit-learn 1.6.1, SciPy, Joblib, Threadpoolctl and OpenBLAS assets for that same Pyodide release. The build checks each asset against the package lock and the app loads the classifier dependencies only after a learner requests a fit. The wheels contain their license notices. The OpenBLAS license is distributed alongside its zip.

- [Pyodide release files](https://cdn.jsdelivr.net/pyodide/v0.27.7/full/)
- [OpenBLAS 0.3.26 license](https://github.com/OpenMathLib/OpenBLAS/blob/v0.3.26/LICENSE)
