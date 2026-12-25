"""Build actual CPython recordings for the two fixed experiments."""
import contextlib
import io
import json
import random
import sys

def record(seed, call):
    output = io.StringIO()
    state = {}
    source = f"import random\nrandom.seed({seed})\nresult = random.{call}\nprint(result)"
    with contextlib.redirect_stdout(output):
        exec(source, state)
    assert output.getvalue() == str(state['result']) + '\n'
    return state['result']

calls = ['choice(["Heads", "Tails"])', 'randint(1, 6)']
rows = [[record(i, call) for call in calls] for i in range(1024)]
if '--test' in sys.argv:
    assert rows == json.load(open('dist/records.json'))['rows']
    for col, call in enumerate(calls):
        assert {row[col] for row in rows} == (set(range(1,7)) if col else {'Heads','Tails'})
        assert all(type(row[col]) is (int if col else str) for row in rows)
        assert rows[42][col] == record(42, call)
    print('2048 Python reference runs verified')
else:
    print(json.dumps(dict(rows=rows, version=sys.version.split()[0])))
