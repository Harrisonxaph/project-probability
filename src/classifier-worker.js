// Fixed authored training only. This worker never accepts an executable source string.
importScripts("python/pyodide.js");
let runtime;
async function loadRuntime() {
  const py = await loadPyodide({
    indexURL: new URL("python/", location.href).href,
  });
  await py.loadPackage("scikit-learn");
  return py;
}
onmessage = async ({ data }) => {
  try {
    const py = await (runtime ??= loadRuntime());
    py.globals.set("dataset", JSON.stringify(data));
    const result = await py.runPythonAsync(`
import json
import math
import sys
import sklearn
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import BernoulliNB

data = json.loads(dataset)
training, validation = data["training"], data["validation"]
train_ids = {row["id"] for row in training}
validation_ids = {row["id"] for row in validation}
assert len(train_ids) == len(training) and len(validation_ids) == len(validation)
assert train_ids.isdisjoint(validation_ids)
assert all(set(row) == {"id","vibration","heat"} for row in validation)
assert {row["label"] for row in training} == {"Fault", "Healthy"}

def features(rows):
    return [[row["vibration"], row["heat"]] for row in rows]

x_train = features(training)
y_train = [row["label"] for row in training]
x_validation = features(validation)
results = {}
for key, model in [
    ("logistic", LogisticRegression(solver="liblinear", random_state=0)),
    ("bayes", BernoulliNB(alpha=1.0, binarize=None)),
]:
    model.fit(x_train, y_train)
    results[key] = {
        "classes": model.classes_.tolist(),
        "validation": model.predict_proba(x_validation).tolist(),
        "probes": model.predict_proba(data["probes"]).tolist(),
        "parameters": (
            {"intercept": float(model.intercept_[0]), "weights": model.coef_[0].tolist()}
            if key == "logistic" else
            {"priors": [math.exp(value) for value in model.class_log_prior_],
             "highLikelihoods": [[math.exp(value) for value in row] for row in model.feature_log_prob_]}
        ),
    }
json.dumps({"python":sys.version.split()[0], "sklearn":sklearn.__version__,
    "fitCount":len(x_train), "validationCount":len(x_validation), "models":results})
`);
    postMessage({ result: JSON.parse(result) });
  } catch (error) {
    postMessage({
      error:
        "Local scikit-learn could not run. " +
        String(error.message).slice(0, 180),
    });
  }
};
