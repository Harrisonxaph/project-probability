"""Generate and verify recorded CPython examples and an independent M9 benchmark."""
import ast
from fractions import Fraction
from itertools import product
import json
from pathlib import Path
import math
import re
import sys

from distribution_reference import record

root = Path(__file__).parent
path = root / "src" / "network-reference.json"
source = (root / "src" / "network-lessons.js").read_text()
codes = [ast.literal_eval(code) for code in re.findall(r"""\bcode:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')""", source)]
assert len(codes) == 6
events = [record(code) for code in codes]
worlds = []
for fault, warning, heat in product((False, True), repeat=3):
    fault_chance = Fraction(1, 10)
    warning_chance = Fraction(8 if fault else 1, 10)
    heat_chance = Fraction(7 if fault else 2, 10)
    weight = ((fault_chance if fault else 1 - fault_chance)
              * (warning_chance if warning else 1 - warning_chance)
              * (heat_chance if heat else 1 - heat_chance))
    worlds.append([int(fault), int(warning), int(heat), str(weight)])
assert sum(Fraction(world[3]) for world in worlds) == 1
weighted = [sum(Fraction(row[3]) for row in worlds if row[:3] == [state, 1, 1]) for state in (0, 1)]
assert weighted[1] / sum(weighted) == Fraction(28, 37)
data = dict(version=sys.version.split()[0], recordings=events, worlds=worlds)
if "--test" in sys.argv:
    stored = json.loads(path.read_text())
    assert stored["recordings"] == events and stored["worlds"] == worlds
    expected = [0.8, None, 1, 0.056, 80 / 170, 0.08]
    assert events[1][-1][-1].strip() == "['fault']"
    assert all(value is None or math.isclose(float(trace[-1][-1]), value)
               for trace, value in zip(events, expected))
    print("Six Bayesian Networks CPython recordings and exact Fraction benchmark verified")
else:
    path.write_text(json.dumps(data, indent=2) + "\n")
