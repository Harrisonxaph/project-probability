"""Create and verify the plain CPython examples used before NumPy."""
import ast
import json
from pathlib import Path
import re
import sys

from distribution_reference import record

root = Path(__file__).parent
path = root / "src" / "monte-reference.json"
source = (root / "src" / "monte-lessons.js").read_text()
codes = [ast.literal_eval(code) for code in re.findall(r"""\bcode:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')""", source)]
assert len(codes) == 6
events = [record(code) for code in codes[:4]]
if "--test" in sys.argv:
    assert json.loads(path.read_text())["recordings"] == events
    assert [trace[-1][-1] for trace in events] == ["False\n", "False\n", "0.25\n", "0.0\n"]
    assert events[1][-1][1]["detour"] == ["bool", "False"]
    print("Four Monte Carlo CPython recordings verified")
else:
    path.write_text(json.dumps({"version": sys.version.split()[0], "recordings": events}, indent=2) + "\n")
