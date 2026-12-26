"""Generate and verify the six CPython condition recordings."""
import ast
import json
from pathlib import Path
import re
import sys

from distribution_reference import record

root = Path(__file__).parent
codes = re.findall(r"""\bcode:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')""", (root / "src/condition-lessons.js").read_text())
recordings = [record(ast.literal_eval(code)) for code in codes]
assert len(recordings) == 6
data = {"version": sys.version.split()[0], "recordings": recordings}
path = root / "src/condition-reference.json"
if "--test" in sys.argv:
    assert json.loads(path.read_text())["recordings"] == recordings
    assert [frames[-1][-1] for frames in recordings] == [
        "False\n", "First red only\n", "0.5\n", "0.3333333333333333\n", "0.4\n0.8\n", "True\n",
    ]
    assert recordings[0][-1][1]["both_red"] == ["bool", "False"]
    assert 5 not in [frame[0] for frame in recordings[1]]
    alternate = ast.literal_eval(codes[1]).replace('first = "Red"', 'first = "Blue"')
    branch = record(alternate)
    assert 4 not in [frame[0] for frame in branch] and branch[-1][-1] == "First blue\n"
    print("Six Conditional Probability CPython recordings verified")
else:
    path.write_text(json.dumps(data, indent=2) + "\n")
