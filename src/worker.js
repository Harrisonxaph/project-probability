// Restrict exercises to the taught grammar before compiling any learner program.
importScripts("python/pyodide.js");
const runtime = loadPyodide({
  indexURL: new URL("python/", location.href).href,
});
onmessage = async ({ data }) => {
  try {
    const py = await runtime;
    py.globals.set("source", data.source);
    py.globals.set("task", data.task);
    postMessage(
      JSON.parse(
        await py.runPythonAsync(`
import ast, random, io, contextlib, json, types
def evaluate():
    if len(source)>800:
        raise ValueError("Keep the example under 800 characters.")
    tree=ast.parse(source)
    for node in ast.walk(tree):
        if not isinstance(node,(ast.Module,ast.Import,ast.alias,ast.Name,ast.Load,ast.Store,ast.Assign,ast.Call,ast.Expr,ast.List,ast.BinOp,ast.Div,ast.Constant,ast.Attribute)):
            raise ValueError("Use simple assignments, lists, imports and calls in this workshop.")
        if isinstance(node,ast.List) and not all(isinstance(x,ast.Constant) for x in node.elts):
            raise ValueError("Use literal values inside your list here.")
        if isinstance(node,ast.alias) and (node.name!='random' or node.asname):
            raise ValueError("Only import random here.")
        if isinstance(node,ast.Name) and (node.id.startswith('_') or isinstance(node.ctx,ast.Store) and node.id in ('print','random')):
            raise ValueError("Choose a plain variable name such as result.")
        if isinstance(node,ast.Assign) and any(not isinstance(t,ast.Name) for t in node.targets):
            raise ValueError("Assign to a variable name.")
        if task!=3 and isinstance(node,ast.Attribute) and node.attr=="seed":
            raise ValueError("Leave the seed to the checker so it can test different draws.")
        if isinstance(node,ast.Attribute) and (not isinstance(node.value,ast.Name) or node.value.id!='random' or node.attr not in ('seed','choice','randint')):
            raise ValueError("Try random.choice, random.randint or random.seed.")
        if isinstance(node,ast.Call) and not (isinstance(node.func,ast.Attribute) or isinstance(node.func,ast.Name) and node.func.id=='print'):
            raise ValueError("Call print or a function inside random.")
    if not tree.body:
        raise ValueError("Write an instruction first.")
    frames=[]
    def snapshot():
        return {k:('module' if k=='random' else type(v).__name__+' · '+repr(v)[:120]) for k,v in state.items() if not k.startswith('_')}
    for seed in range(12):
        rng=random.Random(seed)
        calls=[]
        def choose(values):
            answer=rng.choice(values)
            calls.append((values,answer))
            return answer
        module=types.SimpleNamespace(choice=choose,randint=rng.randint,seed=rng.seed)
        output=io.StringIO()
        state={'__builtins__':{'print':print,'__import__':lambda *args:module}}
        with contextlib.redirect_stdout(output):
            for stmt in tree.body:
                before=snapshot()
                exec(compile(ast.Module(body=[stmt],type_ignores=[]),'workshop','exec'),state)
                if not seed:
                    frames.append([stmt.lineno,ast.get_source_segment(source,stmt),before,snapshot(),output.getvalue()[:500]])
        if not seed:
            first=output.getvalue()
        if task==3:
            break
        expected=['Red','Blue'] if task==0 else ['Heads','Tails'] if task==1 else ['Oak','Ash','Elm']
        error=''
        if len(calls)!=1:
            error='Call choice once. A list alone does not select an item.'
        elif not isinstance(calls[0][0],list) or sorted(calls[0][0])!=sorted(expected):
            error='Check each quoted label and comma. The list needs exactly the requested entries.'
        elif not any(isinstance(n,ast.Assign) and isinstance(n.value,ast.Call) and isinstance(n.value.func,ast.Attribute) and n.value.func.attr=='choice' for n in tree.body):
            error='Store the returned value. Put a name and = before the call.'
        elif output.getvalue()!=str(calls[0][1])+chr(10):
            error='Print only the selected value. A quoted variable name prints its spelling.'
        if error:
            return [first,False,error,frames]
    return [first, True, '',frames]
try:
    report=evaluate()
except Exception as exc:
    report=['',False, type(exc).__name__+' · '+str(exc)]
json.dumps(report)
`),
      ),
    );
  } catch {
    postMessage([
      "",
      false,
      "Runtime unavailable. Connect once to cache Python and retry.",
    ]);
  }
};
