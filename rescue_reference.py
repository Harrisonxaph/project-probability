"""Generate and verify M14's authored CPython lines."""
import ast
import json
from pathlib import Path
import re
import sys
from distribution_reference import record

root = Path(__file__).parent
source = (root / "src/rescue-lessons.js").read_text()
codes = [value for value in (ast.literal_eval(s) for s in re.findall(r'"(?:[^"\\]|\\.)*"', source)) if "\n" in value]
assert len(codes) == 4
recordings = [record(code) for code in codes]
path = root / "src" / "rescue-reference.json"
if "--test" in sys.argv:
    assert json.loads(path.read_text())["recordings"] == recordings
    assert [trace[-1][-1] for trace in recordings] == ["1.0\n", "0.3\n", "0.7143\n", "0.6 2\n"]
    print("Four Spacecraft Search and Rescue CPython recordings verified")
else:
    path.write_text(json.dumps({"version": sys.version.split()[0], "recordings": recordings}, indent=2) + "\n")
