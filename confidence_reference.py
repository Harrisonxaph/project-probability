"""Generate and verify M11's authored CPython examples."""
import ast
import json
import math
from pathlib import Path
import re
import sys

from distribution_reference import record

root = Path(__file__).parent
path = root / "src" / "confidence-reference.json"
source = (root / "src" / "confidence-lessons.js").read_text()
codes = [ast.literal_eval(code) for code in re.findall(r"""\bcode:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')""", source)]
assert len(codes) == 6
events = [record(code) for code in codes]
if "--test" in sys.argv:
    assert json.loads(path.read_text())["recordings"] == events
    printed = [example[-1][-1] for example in events]
    assert printed[:3] == ["True\n", "0.8 0.5\n", "0.0625\n"]
    assert math.isclose(float(printed[3]), -math.log(0.2))
    assert printed[4:] == ["True\n", "True\n"]
    print("Six AI Confidence CPython recordings verified")
else:
    path.write_text(json.dumps({"version": sys.version.split()[0], "recordings": events}, indent=2) + "\n")
