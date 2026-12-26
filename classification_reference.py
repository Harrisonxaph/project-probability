"""Verify the plain CPython teaching examples for M10."""
import ast
import json
from pathlib import Path
import math
import re
import sys

from distribution_reference import record

root = Path(__file__).parent
path = root / "src" / "classification-reference.json"
source = (root / "src" / "classification-lessons.js").read_text()
codes = [ast.literal_eval(code) for code in re.findall(r"""\bcode:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')""", source)]
assert len(codes) == 6
events = [record(code) for code in codes]
if "--test" in sys.argv:
    assert json.loads(path.read_text())["recordings"] == events
    printed = [example[-1][-1] for example in events]
    assert printed[0:2] == ["1 Fault\n", "[1, 1] Fault\n"]
    assert math.isclose(float(printed[2]), 0.75)
    assert math.isclose(float(printed[3]), 1 / (1 + math.exp(-0.5)))
    assert printed[4:6] == ["0.75\n", "True\n"]
    print("Six Probabilistic Machine Learning CPython recordings verified")
else:
    path.write_text(json.dumps({"version": sys.version.split()[0], "recordings": events}, indent=2) + "\n")
