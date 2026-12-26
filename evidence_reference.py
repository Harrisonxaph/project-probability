"""Generate and verify recorded CPython examples for M8."""
import ast
import json
from pathlib import Path
import math
import re
import sys

from distribution_reference import record

root = Path(__file__).parent
path = root / "src" / "evidence-reference.json"
source = (root / "src" / "evidence-lessons.js").read_text()
codes = [ast.literal_eval(code) for code in re.findall(r"""\bcode:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')""", source)]
assert len(codes) == 6
events = [record(code) for code in codes]
if "--test" in sys.argv:
    assert json.loads(path.read_text())["recordings"] == events
    printed = [entry[-1][-1] for entry in events]
    assert printed[:3] == ["100.0 9900.0\n", "95.0 495.0 5.0\n", "0.059\n"]
    assert math.isclose(float(printed[3]), 95 / 590)
    assert math.isclose(float(printed[4]), 5 / 9410)
    assert math.isclose(float(printed[5]), 90.25 / 115)
    impossible = codes[3].replace("all_warnings = 590", "all_warnings = 0")
    assert record(impossible)[-1][-1] == "No update\n"
    print("Six Bayesian Evidence CPython recordings verified")
else:
    path.write_text(json.dumps({"version": sys.version.split()[0], "recordings": events}, indent=2) + "\n")
