// This worker receives only authored examples and bounded numeric settings.
importScripts("python/pyodide.js");
let runtime;

async function loadRuntime() {
  const py = await loadPyodide({
    indexURL: new URL("python/", location.href).href,
  });
  await py.loadPackage("numpy");
  return py;
}

onmessage = async ({ data }) => {
  try {
    const py = await (runtime ??= loadRuntime());
    py.globals.set("settings", JSON.stringify(data.settings ?? {}));
    py.globals.set("example", data.example ?? "");
    const result = await py.runPythonAsync(`
import contextlib, io, json, math, random, statistics, sys, time
import numpy as np

def inspect_example(example):
    state = {}
    events = []
    output = io.StringIO()
    with contextlib.redirect_stdout(output):
        for index, line in enumerate(example.splitlines()):
            snapshot = {name: [str(value.dtype), repr(value)] if isinstance(value, np.ndarray)
                        else [type(value).__name__, repr(value)]
                        for name,value in state.items() if not name.startswith("_")}
            events.append([index+1, snapshot, output.getvalue()])
            exec(line, state)
    events.append([None,{name: [str(value.dtype), repr(value)] if isinstance(value,np.ndarray)
                         else [type(value).__name__, repr(value)]
                         for name,value in state.items() if not name.startswith("_")},output.getvalue()])
    return {"events":events,"version":sys.version.split()[0]}

def compare(config):
    legs,base,extra,chance,budget,size,seed = (config[key] for key in
        ("legs","base","extra","chance","budget","size","seed"))
    probability = chance / 100
    # Both timed kernels start with the same PCG64 detour events.
    draws = np.random.default_rng(seed).random((size,legs)) < probability
    lists = draws.tolist()
    def plain():
        hits = 0
        for trip in lists:
            if legs * base + sum(trip) * extra > budget:
                hits += 1
        return hits
    def vector():
        return int(np.count_nonzero(legs * base + draws.sum(axis=1) * extra > budget))
    def measure(fn):
        samples=[]
        for _ in range(5):
            start=time.perf_counter()
            hits=fn()
            samples.append((time.perf_counter()-start)*1000)
        return hits,samples
    loop,loop_times=measure(plain)
    vector_hits,numpy_times=measure(vector)
    assert loop == vector_hits
    rng=random.Random(seed)
    own_hits=0
    for _ in range(size):
        detours=sum(rng.random()<probability for _ in range(legs))
        own_hits+=int(legs * base + detours * extra > budget)
    return {"loop":loop,"vector":vector_hits,"stdlib":own_hits,"loopMs":statistics.median(loop_times),
        "vectorMs":statistics.median(numpy_times),"loopTimes":loop_times,"vectorTimes":numpy_times,
        "version":sys.version.split()[0],"numpy":np.__version__}
report = inspect_example(example) if example else compare(json.loads(settings))
json.dumps(report)
`);
    postMessage({ result: JSON.parse(result) });
  } catch (error) {
    postMessage({
      error:
        "Python or NumPy could not run. " + String(error.message).slice(0, 160),
    });
  }
};
