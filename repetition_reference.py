"""Record line events and state for the exact eight-line lesson program."""
import contextlib
import io
import json
from pathlib import Path
import sys

ROOT = Path(__file__).parent
SOURCE = """import random
random.seed(42)
heads = 0
for i in range(10):
    result = random.choice(["Heads", "Tails"])
    if result == "Heads":
        heads += 1
print(heads)"""


def record(source):
    program = compile(source, "<repetition>", "exec")
    events = []
    stream = io.StringIO()

    def trace(frame, event, _argument):
        if frame.f_code is not program:
            return None
        if event in ("line", "return"):
            state = {k: frame.f_locals[k] for k in ("heads", "i", "result") if k in frame.f_locals}
            events.append({"line": frame.f_lineno if event == "line" else None,
                           "state": state, "output": stream.getvalue()})
        return trace

    previous = sys.gettrace()
    with contextlib.redirect_stdout(stream):
        sys.settrace(trace)
        try:
            exec(program, {})
        finally:
            sys.settrace(previous)
    return events


fixture = {"source": SOURCE.splitlines(), "events": record(SOURCE)}
path = ROOT / "src" / "repetition-reference.json"
if "--test" in sys.argv:
    assert json.loads(path.read_text()) == fixture
    events = fixture["events"]
    assert [e["state"]["i"] for e in events if e["line"] == 6] == list(range(10))
    for e in events:
        if e["line"] == 6:
            assert type(e["state"]["heads"]) is int and type(e["state"]["result"]) is str
    assert events[-1]["output"] == "8\n"
    for label, total in (("Heads", 10), ("Tails", 0)):
        source = SOURCE.replace('["Heads", "Tails"]', f'["{label}"]')
        assert record(source)[-1]["output"] == f"{total}\n"
    print("Repeated experiment CPython trace and both extreme counts verified")
else:
    path.write_text(json.dumps(fixture, indent=2) + "\n")
