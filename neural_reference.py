"""Regenerate and verify M12's authored CPython and CPU PyTorch recordings.

Default tests use only Python's standard library. The extra verification mode
executes each example and benchmark again with the pinned CPU PyTorch runtime.
"""
import ast
from contextlib import redirect_stdout
import hashlib
import io
import json
import math
from pathlib import Path
import re
import sys
from types import ModuleType


def record(source, tensor_type):
    filename = "<neural>"
    code = compile(source, filename, "exec")
    events = []
    output = io.StringIO()

    def trace(frame, event, _argument):
        if frame.f_code is not code:
            return None
        if event in ("line", "return"):
            values = {}
            for name, value in frame.f_locals.items():
                if name.startswith("_"):
                    continue
                if isinstance(value, tensor_type):
                    values[name] = [f"Tensor {value.dtype} · shape {list(value.shape)}", repr(value)]
                elif isinstance(value, ModuleType):
                    values[name] = ["module", value.__name__]
                elif type(value).__name__ == "Generator" and hasattr(value, "initial_seed"):
                    values[name] = ["Generator", f"initial seed {value.initial_seed()}"]
                elif type(value) in (int, float, list, bool):
                    values[name] = [type(value).__name__, repr(value)]
            events.append([frame.f_lineno if event == "line" else None, values, output.getvalue()])
        return trace

    previous = sys.gettrace()
    with redirect_stdout(output):
        sys.settrace(trace)
        try:
            exec(code, {})
        finally:
            sys.settrace(previous)
    return events


root = Path(__file__).parent
path = root / "src" / "neural-reference.json"
source = (root / "src" / "neural-lessons.js").read_text()
codes = [ast.literal_eval(code) for code in re.findall(r"""\bcode:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')""", source)]
assert len(codes) == 7
fingerprints = [hashlib.sha256(code.encode()).hexdigest() for code in codes]
configs = [
    ([2, 1, 0, -1], 1, 0),
    ([2, 1, 0, -1], 0.1, 2),
    ([2, 1, 0, -1], 5, 1),
    ([1000, -1000], 0.1, 1),
    ([-1000, -1000, -1000], 1, 2),
    ([-1000, -999, -998], 1, 1),
]
plain = [1, 2]

if "--test" in sys.argv:
    data = json.loads(path.read_text())
    assert data["fingerprints"] == fingerprints
    assert len(data["recordings"]) == len(codes)
    for index in plain:
        assert data["recordings"][index] == record(codes[index], ())
    assert data["torch"].startswith("2.9.1")
    for item, (logits, temperature, target) in zip(data["cases"], configs, strict=True):
        assert (item["logits"], item["temperature"], item["target"]) == (logits, temperature, target)
        scaled = [score / temperature for score in logits]
        shifted = [score - max(scaled) for score in scaled]
        masses = [math.exp(score) for score in shifted]
        total = sum(masses)
        assert math.isclose(item["loss"], math.log(total) - shifted[target], rel_tol=1e-12)
        for actual, expected in zip(item["softmax"], (mass / total for mass in masses), strict=True):
            assert math.isclose(actual, expected, rel_tol=1e-12, abs_tol=1e-15)
    print("Seven Neural Probability recordings and CPU PyTorch reference cases checked")
else:
    import torch

    torch.set_num_threads(1)
    recordings = [record(code, torch.Tensor) for code in codes]
    cases = []
    for logits, temperature, target in configs:
        tensor = torch.tensor(logits, dtype=torch.float64)
        scaled = tensor / temperature
        cases.append({
            "logits": logits, "temperature": temperature, "target": target,
            "softmax": torch.softmax(scaled, dim=0).tolist(),
            "sigmoid": torch.sigmoid(tensor).tolist(),
            "loss": torch.nn.functional.cross_entropy(scaled.unsqueeze(0), torch.tensor([target])).item(),
        })
    data = {"python": sys.version.split()[0], "torch": torch.__version__, "fingerprints": fingerprints,
            "recordings": recordings, "cases": cases}
    if "--verify-torch" in sys.argv:
        saved = json.loads(path.read_text())
        assert saved == data
        print("Re-executed all examples and extreme-value cases in CPU PyTorch", torch.__version__)
    else:
        path.write_text(json.dumps(data, indent=2) + "\n")
