"""Record real CPython calls, local variables and return values for M6."""
import ast
import io
import json
from contextlib import redirect_stdout
from pathlib import Path
import re
import sys


def value_view(value):
    return [type(value).__name__, repr(value)]


def record(source):
    filename = "<decision>"
    program = compile(source, filename, "exec")
    events = []
    stream = io.StringIO()

    def trace(frame, event, argument):
        if frame.f_code.co_filename != filename:
            return None
        scope = frame.f_code.co_name
        if event in ("line", "return", "call") and (event != "call" or scope != "<module>"):
            events.append({
                "event": event,
                "line": frame.f_lineno,
                "scope": scope,
                "state": {
                    name: value_view(value)
                    for name, value in frame.f_locals.items()
                    if not name.startswith("_") and type(value) in (int, float, bool)
                },
                "output": stream.getvalue(),
                "value": value_view(argument) if event == "return" and scope != "<module>" else None,
            })
        return trace

    previous = sys.gettrace()
    with redirect_stdout(stream):
        sys.settrace(trace)
        try:
            exec(program, {})
        finally:
            sys.settrace(previous)
    return events


root = Path(__file__).parent
codes = re.findall(r"""\bcode:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')""", (root / "src/decision-lessons.js").read_text())
recordings = [record(ast.literal_eval(code)) for code in codes]
assert len(recordings) == 5
data = {"version": sys.version.split()[0], "recordings": recordings}
path = root / "src/decision-reference.json"
if "--test" in sys.argv:
    assert json.loads(path.read_text())["recordings"] == recordings
    assert [frames[-1]["output"] for frames in recordings] == ["6\n", "4.0\n", "0.25\n", "False\n", "6.0\n"]
    function = [frame for frame in recordings[1] if frame["scope"] == "expected_fuel"]
    assert function[0]["event"] == "call" and function[0]["state"]["storm_chance"] == ["float", "0.25"]
    assert function[-1]["event"] == "return" and function[-1]["value"] == ["float", "4.0"]
    print("Five Decision Laboratory CPython recordings verified")
else:
    path.write_text(json.dumps(data, indent=2) + "\n")
