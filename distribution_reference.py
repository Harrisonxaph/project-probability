"""Generate and verify local CPython recordings for the M4 lesson examples."""
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import re
import statistics
import sys


def record(source):
    program = compile(source, "<distribution>", "exec")
    stream = io.StringIO()
    events = []

    def trace(frame, event, _argument):
        if frame.f_code is not program:
            return None
        if event in ("line", "return"):
            state = {
                key: [type(value).__name__, repr(value)]
                for key, value in frame.f_locals.items()
                if not key.startswith("_") and type(value) in (bool, int, float, list, dict, str)
            }
            # The pi constant is useful state. Function objects are omitted to
            # avoid unstable addresses in the recording.
            events.append([frame.f_lineno if event == "line" else None, state, stream.getvalue()])
        return trace

    previous = sys.gettrace()
    with redirect_stdout(stream):
        sys.settrace(trace)
        try:
            exec(program, {})
        finally:
            sys.settrace(previous)
    return events


if __name__ == "__main__":
    root = Path(__file__).parent
    lesson_file = root / "src" / "distribution-lessons.js"
    codes = re.findall(r'\bcode:\s*("(?:[^"\\]|\\.)*")', lesson_file.read_text())
    recordings = [record(json.loads(code)) for code in codes]
    assert len(recordings) == 12
    path = root / "src" / "distribution-reference.json"
    if "--test" in sys.argv:
        stored = json.loads(path.read_text())
        assert recordings == stored["recordings"]
        assert [steps[-1][-1].strip() for steps in recordings[:10]] == [
            "1", "2", "{1: 2, 2: 1, 4: 1}", "2", "2.0", "1.5", "[1]", "1.5",
            str(statistics.pstdev([1, 1, 2, 4])), "[0.25, 0.25, 0.25, 0.25]",
        ]
        assert recordings[10][-1][-1] == "0.5\n"
        assert abs(float(recordings[11][-1][-1]) - 0.3989422804014327) < 1e-15
        print("12 Distribution Laboratory CPython recordings verified")
    else:
        path.write_text(json.dumps({
            "version": sys.version.split()[0], "recordings": recordings,
        }, indent=2) + "\n")
