// Fixed authored classifier and calibrators. This worker accepts numeric datasets only.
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
    py.globals.set("odds_input", JSON.stringify(data));
    const result = await py.runPythonAsync(`
import json
import sys
import sklearn
from sklearn.linear_model import LogisticRegression
from sklearn.isotonic import IsotonicRegression

def matrix(rows):
    return [[row["load"]] for row in rows]

def known_ids(rows, prefix, fields):
    assert all(set(row) == fields and row["id"].startswith(prefix) for row in rows)
    assert all(type(row["load"]) is int and 1 <= row["load"] <= 6 for row in rows)
    ids = {row["id"] for row in rows}
    assert ids and len(ids) == len(rows)
    return ids

def prepare(data):
    global base, sigmoid, isotonic, fit_ids, final_revealed
    assert set(data) == {"action","training","calibration"}
    train, calibration = data["training"], data["calibration"]
    fit_ids = known_ids(train,"T",{"id","load","outcome"}) | known_ids(calibration,"C",{"id","load","outcome"})
    assert len(fit_ids) == len(train) + len(calibration)
    assert all({row["outcome"] for row in rows} == {0, 1} for rows in (train, calibration))
    base = LogisticRegression(solver="liblinear",random_state=0)
    base.fit(matrix(train), [row["outcome"] for row in train])
    scores = base.predict_proba(matrix(calibration))[:, list(base.classes_).index(1)]
    logits = base.decision_function(matrix(calibration)).reshape(-1,1)
    actual = [row["outcome"] for row in calibration]
    sigmoid = LogisticRegression(solver="liblinear",random_state=0).fit(logits, actual)
    isotonic = IsotonicRegression(out_of_bounds="clip").fit(scores, actual)
    final_revealed = False
    return {"training":len(train),"calibration":len(calibration),"python":sys.version.split()[0],"sklearn":sklearn.__version__}

def evaluate(data):
    global final_revealed
    assert set(data) == {"action", "final"}
    assert not final_revealed
    rows = data["final"]
    assert known_ids(rows,"F",{"id","load"}).isdisjoint(fit_ids)
    x = matrix(rows)
    raw = base.predict_proba(x)[:,list(base.classes_).index(1)]
    adjusted = sigmoid.predict_proba(base.decision_function(x).reshape(-1,1))[:,list(sigmoid.classes_).index(1)]
    monotone = isotonic.predict(raw)
    final_revealed = True
    return {"ids":[row["id"] for row in rows],"scores":{"raw":raw.tolist(),"sigmoid":adjusted.tolist(),"isotonic":monotone.tolist()}}

message = json.loads(odds_input)
assert message["action"] in ("prepare","evaluate")
json.dumps(prepare(message) if message["action"] == "prepare" else evaluate(message))
`);
    postMessage({ action: data.action, result: JSON.parse(result) });
  } catch (error) {
    postMessage({
      action: data.action,
      error:
        "Local evaluation could not run. " +
        String(error.message).slice(0, 160),
    });
  }
};
