"""Generate and verify M13's authored Python examples."""
import ast
import json
from pathlib import Path
import re
import sys
from distribution_reference import record

root = Path(__file__).parent
source = (root / "src/tracking-lessons.js").read_text()
strings = [ast.literal_eval(code) for code in re.findall(r'"(?:[^"\\]|\\.)*"', source)]
codes = [value for value in strings if "\n" in value]
assert len(codes) == 6
events = [record(code) for code in codes]
path = root / "src/tracking-reference.json"
if "--test" in sys.argv:
    assert json.loads(path.read_text())["recordings"] == events
    assert [entry[-1][-1] for entry in events] == [
        "3 0.5\n", "[3, 4, 5]\n", "0.375\n", "[0.25, 0.75]\n",
        "[True, False, False, False]\n", "0.5625\n",
    ]
    print("Six Tracking Under Uncertainty CPython recordings verified")
else:
    path.write_text(json.dumps({"version": sys.version.split()[0], "recordings": events}, indent=2) + "\n")
