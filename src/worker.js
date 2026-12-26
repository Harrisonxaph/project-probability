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
import ast, random, io, contextlib, json, types, math
def check_function(tree):
    name, parameters = {
        13: ('expected_fuel',['storm_chance','clear','storm']),
        14: ('expected_time',['blocked_chance','clear','blocked']),
        17: ('posterior',['prior','sensitivity','false_positive']),
        18: ('obstacle_posterior',['prior','signal_if_blocked','signal_if_clear']),
        27: ('measurement_weight',['predicted','likelihood']),
        28: ('cell_probability',['weight','total']),
        30: ('remaining_share',['weight','searched']),
    }[task]
    bayes=task in (17,18)
    tracking=task in (27,28,30)
    hint=f"Define {name}({', '.join(parameters)}) and return the calculated number."
    if len(tree.body)!=1 or not isinstance(tree.body[0],ast.FunctionDef):
        raise ValueError(hint)
    function=tree.body[0]
    arguments=function.args
    if (function.name!=name or [arg.arg for arg in arguments.args]!=parameters
        or arguments.defaults or arguments.posonlyargs or arguments.kwonlyargs
        or arguments.vararg or arguments.kwarg or function.decorator_list
        or function.returns or any(arg.annotation for arg in arguments.args)
        or len(function.body)>10):
        raise ValueError(hint)
    allowed=(ast.Module,ast.FunctionDef,ast.arguments,ast.arg,ast.Assign,ast.Name,
             ast.Load,ast.Store,ast.BinOp,ast.Add,ast.Sub,ast.Mult,ast.Div,ast.Constant,
             ast.Return,ast.Call,ast.Expr)
    if bayes or tracking:
        allowed+=(ast.If,ast.Compare,ast.Eq)
    for node in ast.walk(tree):
        if not isinstance(node,allowed) or isinstance(node,ast.FunctionDef) and node is not function:
            raise ValueError("Use a short function with numeric assignments and return.")
        if isinstance(node,ast.Name) and node.id.startswith('_'):
            raise ValueError("Use a plain variable name.")
        if (bayes or tracking) and isinstance(node,ast.Constant) and node.value is None:
            continue
        if isinstance(node,ast.Constant) and (type(node.value) not in (int,float) or abs(node.value)>10000):
            raise ValueError("Use small numeric values.")
        if isinstance(node,ast.Call) and not (isinstance(node.func,ast.Name) and node.func.id=='print' and len(node.args)<=1):
            raise ValueError("Use arithmetic in the function. The checker calls it for you.")
        if isinstance(node,ast.Assign) and any(not isinstance(t,ast.Name) or t.id=='print' for t in node.targets):
            raise ValueError("Assign values to ordinary variable names.")
    state={'__builtins__':{'print':print}}
    exec(compile(tree,'workshop','exec'),state)
    first_result=''
    cases=[(0.01,0.95,0.05),(0.5,0.4,0.6),(0,1,0),(1,0.4,1),(0.5,0,0)] if bayes else [
        (0.25,2,10),(0,7,13),(1,4,15),(0.6,9,3),(0.1,0,5)]
    if tracking:
        cases=[(0.5,0.75,0),(0,0,0),(0.125,0.5,0),(0.8,1,0),(0.25,0.25,0)]
    if task==30:
        cases=[(0.5,0.3,0),(0,1,0),(0.2,0.8,0),(0.8,0,0),(0.25,0.5,0)]
    for index,(p,second,third) in enumerate(cases):
        with contextlib.redirect_stdout(io.StringIO()) as output:
            try:
                result=state[name](p,second) if tracking else state[name](p,second,third)
            except ZeroDivisionError:
                return [first_result,False,"Check the evidence denominator before dividing. Return None if it is zero.",[]]
        if tracking:
            if task==30:
                expected=p/(1-second) if second<1 else None
            else:
                expected=p*second if task==27 else (p/second if second else None)
        elif bayes:
            weight=p*second
            evidence=weight+(1-p)*third
            expected=weight/evidence if evidence else None
        else:
            expected=(1-p)*second+p*third
        if not index:
            first_result=repr(result)
        correct=result is None if expected is None else (
            type(result) in (int,float) and math.isclose(result,expected,rel_tol=1e-12,abs_tol=1e-12))
        if not correct:
            message=(f"For inputs {p}, {second} and {third}, return {expected}. Normalize using both evidence branches."
                if bayes else f"For chance {p}, clear cost {second} and other cost {third}, return {expected}. A print statement sends text to the screen.")
            if tracking:
                message=f"For inputs {p} and {second}, return {expected}. Check weighting and normalization."
            return [first_result,False,message,[]]
        if output.getvalue():
            return [first_result,False,"Return the number without printing inside the function.",[]]
    return [first_result,True,'',[]]

def check_network(tree):
    allowed=(ast.Module,ast.Assign,ast.Name,ast.Load,ast.Store,ast.BinOp,ast.Mult,
             ast.Constant,ast.Subscript,ast.Expr,ast.Call)
    for node in ast.walk(tree):
        if not isinstance(node,allowed):
            raise ValueError("Use simple assignments, dictionary lookups, multiplication and print.")
        if isinstance(node,ast.Name) and (node.id.startswith('_') or isinstance(node.ctx,ast.Store)
            and node.id in ('print','table','cpt','parent','blocked','signal','prior')):
            raise ValueError("Keep the supplied inputs unchanged and name any intermediate value yourself.")
        if isinstance(node,ast.Call) and not (isinstance(node.func,ast.Name) and node.func.id=='print' and len(node.args)==1):
            raise ValueError("Call print with the joint probability.")
        if isinstance(node,ast.Constant) and (type(node.value) not in (int,float,bool) or abs(node.value)>10000):
            raise ValueError("Use small numeric values or the supplied lookup keys.")
        if isinstance(node,ast.Assign) and any(not isinstance(target,ast.Name) for target in node.targets):
            raise ValueError("Assign the result to a variable name.")
    if len(tree.body)>10:
        raise ValueError("Keep the lookup and product short.")
    cases=[(True,False,0.2),(False,True,0.9),(True,True,0.4),(False,False,0.05)]
    outputs=[]
    for parent,signal,prior in cases:
        table={False:{False:0.6,True:0.4},True:{False:0.25,True:0.75}}
        expected=prior*table[parent][signal]
        state={'__builtins__':{'print':print},'signal':signal,'prior':prior}
        state.update({'table':table,'parent':parent} if task==19 else {'cpt':table,'blocked':parent})
        output=io.StringIO()
        with contextlib.redirect_stdout(output):
            exec(compile(tree,'workshop','exec'),state)
        printed=output.getvalue()
        outputs.append(printed)
        lines=printed.splitlines()
        try:
            correct=len(lines)==1 and math.isclose(float(lines[0]),expected,rel_tol=1e-12,abs_tol=1e-12)
        except ValueError:
            correct=False
        if not correct:
            return [outputs[0],False,f"For parent {parent}, signal {signal} and prior {prior}, print {expected}. Choose the parent row first.",[]]
    return [outputs[0],True,'',[]]

def check_classifier(tree):
    allowed=(ast.Module,ast.Assign,ast.Name,ast.Load,ast.Store,ast.Constant,ast.Subscript,
             ast.Expr,ast.Call,ast.Attribute,ast.Compare,ast.GtE,ast.Gt,ast.Eq,ast.IfExp)
    for node in ast.walk(tree):
        if not isinstance(node,allowed):
            raise ValueError("Use simple assignments, a class lookup, a comparison and print.")
        if isinstance(node,ast.Name) and (node.id.startswith('_') or isinstance(node.ctx,ast.Store)
            and node.id in ('print','classes','probabilities','threshold')):
            raise ValueError("Keep the supplied inputs unchanged.")
        if isinstance(node,ast.Constant) and (type(node.value) not in (int,float,bool,str) or
            isinstance(node.value,str) and len(node.value)>20):
            raise ValueError("Use the supplied values and short label strings.")
        if isinstance(node,ast.Attribute) and not (isinstance(node.value,ast.Name) and node.attr=='index'):
            raise ValueError("Use index to look up a class label.")
        if isinstance(node,ast.Call) and not (len(node.args)==1 and (
            isinstance(node.func,ast.Attribute) or isinstance(node.func,ast.Name) and node.func.id=='print')):
            raise ValueError("Use index or a single-argument print.")
        if isinstance(node,ast.Assign) and any(not isinstance(target,ast.Name) for target in node.targets):
            raise ValueError("Assign the result to a variable name.")
    if len(tree.body)>10:
        raise ValueError("Keep the lookup and decision short.")
    positive,negative=('Fault','Healthy') if task==21 else ('Late','On time')
    cases=[([positive,negative],[0.8,0.2],0.5),([negative,positive],[0.8,0.2],0.5),
           ([negative,positive],[0.25,0.75],0.75),([positive,negative],[0.25,0.75],0.3)]
    outputs=[]
    for labels,scores,cutoff in cases:
        state={'__builtins__':{'print':print},'classes':labels[:],'probabilities':scores[:],'threshold':cutoff}
        expected=scores[labels.index(positive)]>=cutoff
        output=io.StringIO()
        with contextlib.redirect_stdout(output):
            exec(compile(tree,'workshop','exec'),state)
        printed=output.getvalue()
        outputs.append(printed)
        if printed!=str(expected)+chr(10):
            return [outputs[0],False,f"For classes {labels}, scores {scores} and threshold {cutoff}, print {expected}. Find {positive} by name.",[]]
    return [outputs[0],True,'',[]]

def check_brier(tree):
    name,parameters=('squared_error',['p','y']) if task==23 else (
        'two_trial_brier',['p_first','y_first','p_second','y_second'])
    hint=f"Define {name}({', '.join(parameters)}) and return the squared-error result."
    if len(tree.body)!=1 or not isinstance(tree.body[0],ast.FunctionDef):
        raise ValueError(hint)
    function=tree.body[0]
    arguments=function.args
    if (function.name!=name or [arg.arg for arg in arguments.args]!=parameters or arguments.defaults
        or arguments.posonlyargs or arguments.kwonlyargs or arguments.vararg or arguments.kwarg
        or function.decorator_list or function.returns or any(arg.annotation for arg in arguments.args)
        or len(function.body)>8):
        raise ValueError(hint)
    allowed=(ast.Module,ast.FunctionDef,ast.arguments,ast.arg,ast.Assign,ast.Name,
             ast.Load,ast.Store,ast.BinOp,ast.Add,ast.Sub,ast.Mult,ast.Div,ast.Pow,ast.Constant,ast.Return)
    for node in ast.walk(tree):
        if not isinstance(node,allowed) or isinstance(node,ast.FunctionDef) and node is not function:
            raise ValueError("Use simple arithmetic and return in the function.")
        if isinstance(node,ast.Name) and node.id.startswith('_'):
            raise ValueError("Use ordinary variable names.")
        if isinstance(node,ast.Constant) and (type(node.value) not in (int,float) or abs(node.value)>100):
            raise ValueError("Use small numeric values.")
        if isinstance(node,ast.BinOp) and isinstance(node.op,ast.Pow) and not (
            isinstance(node.right,ast.Constant) and node.right.value==2
        ):
            raise ValueError("Use ** 2 to square an error.")
        if isinstance(node,ast.Assign) and any(not isinstance(target,ast.Name) for target in node.targets):
            raise ValueError("Store intermediate values under ordinary names.")
    state={'__builtins__':{}}
    exec(compile(tree,'workshop','exec'),state)
    samples=[(0.75,1,0.25,0),(0,0,1,1),(0,1,1,0),(0.5,1,0.9,0),(1,0,0.1,0)]
    first=''
    for i,values in enumerate(samples):
        args=values[:2] if task==23 else values
        expected=(values[0]-values[1])**2
        if task==24:
            expected=(expected+(values[2]-values[3])**2)/2
        actual=state[name](*args)
        if i==0:
            first=repr(actual)
        if type(actual) not in (int,float) or not math.isclose(actual,expected,rel_tol=1e-12,abs_tol=1e-12):
            return [first,False,f"For {args}, return {expected}. Square the probability difference before averaging.",[]]
    return [first,True,'',[]]

def check_softmax(tree):
    name,parameters=('first_probability',['first','second']) if task==25 else (
        'action_probability',['first','second','temperature'])
    hint=f"Define {name}({', '.join(parameters)}) and return the first action's probability."
    if len(tree.body)!=1 or not isinstance(tree.body[0],ast.FunctionDef):
        raise ValueError(hint)
    function=tree.body[0]
    arguments=function.args
    if (function.name!=name or [arg.arg for arg in arguments.args]!=parameters or arguments.defaults
        or arguments.posonlyargs or arguments.kwonlyargs or arguments.vararg or arguments.kwarg
        or function.decorator_list or function.returns or any(arg.annotation for arg in arguments.args)
        or len(function.body)>10):
        raise ValueError(hint)
    allowed=(ast.Module,ast.FunctionDef,ast.arguments,ast.arg,ast.Assign,ast.Name,
             ast.Load,ast.Store,ast.BinOp,ast.Add,ast.Sub,ast.Div,ast.Mult,ast.Constant,ast.Return,ast.Call)
    for node in ast.walk(tree):
        if not isinstance(node,allowed) or isinstance(node,ast.FunctionDef) and node is not function:
            raise ValueError("Use simple arithmetic, exp, max and return.")
        if isinstance(node,ast.Name) and node.id.startswith('_'):
            raise ValueError("Use ordinary variable names.")
        if isinstance(node,ast.Constant) and (type(node.value) not in (int,float) or abs(node.value)>10000):
            raise ValueError("Use small numeric values.")
        if isinstance(node,ast.Call) and not (isinstance(node.func,ast.Name) and
            ((node.func.id=='exp' and len(node.args)==1) or (node.func.id=='max' and len(node.args)==2))):
            raise ValueError("Use exp with one number or max with two numbers.")
        if isinstance(node,ast.Assign) and any(not isinstance(target,ast.Name) or target.id in ('exp','max') for target in node.targets):
            raise ValueError("Keep exp and max available for the calculation.")
    state={'__builtins__':{'exp':math.exp,'max':max}}
    exec(compile(tree,'workshop','exec'),state)
    samples=[(2,1,1),(1000,999,0.5),(-1000,-1000,1.5),(-1000,1000,0.1),(8,4,5)]
    first=''
    for i,(left,right,temperature) in enumerate(samples):
        args=(left,right) if task==25 else (left,right,temperature)
        t=1 if task==25 else temperature
        offset=max(left/t,right/t)
        expected=math.exp(left/t-offset)/(math.exp(left/t-offset)+math.exp(right/t-offset))
        try:
            actual=state[name](*args)
        except (OverflowError,ZeroDivisionError):
            return [first,False,f"For {args}, subtract the largest scaled score before exponentiating.",[]]
        if i==0:
            first=repr(actual)
        if type(actual) not in (int,float) or not math.isclose(actual,expected,rel_tol=1e-12,abs_tol=1e-12):
            return [first,False,f"For {args}, return {expected:.8g}. Check scaling, shifting and normalization.",[]]
    return [first,True,'',[]]

def check_selector(tree):
    hint="Define choose_sector(weights) and return the first index with the largest weight, or None for an empty list."
    if len(tree.body)!=1 or not isinstance(tree.body[0],ast.FunctionDef):
        raise ValueError(hint)
    function=tree.body[0]
    args=function.args
    if (function.name!="choose_sector" or [arg.arg for arg in args.args]!=['weights']
        or args.defaults or args.posonlyargs or args.kwonlyargs or args.vararg or args.kwarg
        or function.decorator_list or function.returns or any(arg.annotation for arg in args.args)):
        raise ValueError(hint)
    allowed=(ast.Module,ast.FunctionDef,ast.arguments,ast.arg,ast.Assign,ast.Name,
        ast.Load,ast.Store,ast.Constant,ast.Return,ast.If,ast.Compare,ast.Gt,ast.Eq,ast.Not,
        ast.UnaryOp,ast.Subscript,ast.For,ast.Call,ast.Attribute)
    def named_call(node,name):
        return isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id==name
    for node in ast.walk(tree):
        if not isinstance(node,allowed) or isinstance(node,ast.FunctionDef) and node is not function:
            raise ValueError("Use simple assignments, comparisons and a loop or index lookup.")
        if isinstance(node,ast.Name) and (node.id.startswith('_') or isinstance(node.ctx,ast.Store) and
            node.id in ('weights','range','len','max')):
            raise ValueError("Keep the supplied weights unchanged.")
        if isinstance(node,ast.Assign) and any(not isinstance(target,ast.Name) for target in node.targets):
            raise ValueError("Assign to an ordinary variable.")
        if isinstance(node,ast.Attribute) and not (isinstance(node.value,ast.Name) and
            node.value.id=='weights' and node.attr=='index'):
            raise ValueError("Only weights.index is available here.")
        if isinstance(node,ast.Call) and (len(node.args)!=1 or
            not (isinstance(node.func,ast.Attribute) or isinstance(node.func,ast.Name) and node.func.id in ('max','len','range'))):
            raise ValueError("Use max, len, range or weights.index with one input.")
        if isinstance(node,ast.For) and (node not in function.body or not isinstance(node.target,ast.Name)
            or not named_call(node.iter,'range') or len(node.iter.args)!=1
            or not named_call(node.iter.args[0],'len') or len(node.iter.args[0].args)!=1
            or not isinstance(node.iter.args[0].args[0],ast.Name) or node.iter.args[0].args[0].id!='weights' or node.orelse):
            raise ValueError("Use a single loop over range(len(weights)).")
    state={'__builtins__':{'max':max,'len':len,'range':range}}
    exec(compile(tree,'workshop','exec'),state)
    first=''
    for i,weights in enumerate([[0.2,0.6,0.2],[0.3,0.3,0.1],[0.1,0,0.3,0.6],[0],[]]):
        expected=weights.index(max(weights)) if weights else None
        actual=state['choose_sector'](weights[:])
        if i==0:
            first=repr(actual)
        if (actual is not None if expected is None else type(actual) is not int or actual!=expected):
            return [first,False,f"For {weights}, return {expected}. Use the earliest winning index.",[]]
    return [first,True,'',[]]

def evaluate():
    if len(source)>800:
        raise ValueError("Keep the example under 800 characters.")
    tree=ast.parse(source)
    if task==29:
        return check_selector(tree)
    if task in (25,26):
        return check_softmax(tree)
    if task in (23,24):
        return check_brier(tree)
    if task in (21,22):
        return check_classifier(tree)
    if task in (19,20):
        return check_network(tree)
    if task in (13,14,17,18,27,28,30):
        return check_function(tree)
    extra=(ast.For,ast.If,ast.Compare,ast.Eq,ast.AugAssign,ast.Add)
    boolean_nodes=(ast.BoolOp,ast.And,ast.Or,ast.UnaryOp,ast.Not)
    estimate_nodes=(ast.Gt,ast.GtE)
    dictionary_nodes=(ast.Dict,ast.Subscript)
    for node in ast.walk(tree):
        if not isinstance(node,(ast.Module,ast.Import,ast.alias,ast.Name,ast.Load,ast.Store,ast.Assign,ast.Call,ast.Expr,ast.List,ast.BinOp,ast.Div,ast.Constant,ast.Attribute)+(extra if task>=3 else ())+(dictionary_nodes if 9<=task<=10 else ())+(boolean_nodes if task>=11 else ())+(estimate_nodes if task>=15 else ())):
            raise ValueError("Use simple assignments, lists, imports and calls in this workshop.")
        if isinstance(node,ast.AugAssign) and not (
            isinstance(node.target,ast.Name) and isinstance(node.value,ast.Constant)
            and type(node.value.value) is int and node.value.value==1
        ):
            raise ValueError("Use a named counter followed by += 1.")
        if isinstance(node,ast.For):
            valid_list = isinstance(node.iter,ast.Name) and node.iter.id in (('costs','delays') if task>=15 else ('times','goals') if task>=9 else ('flips','readings'))
            valid_range = (isinstance(node.iter,ast.Call) and isinstance(node.iter.func,ast.Name)
                and node.iter.func.id=='range' and len(node.iter.args)==1
                and isinstance(node.iter.args[0],ast.Constant)
                and type(node.iter.args[0].value) is int and 0<=node.iter.args[0].value<=20)
            if (node not in tree.body or not isinstance(node.target,ast.Name)
                or node.orelse or not (valid_list or valid_range)):
                raise ValueError("Use one-level loops over flips, readings or range(0 to 20).")
        if isinstance(node,ast.List) and not all(isinstance(x,ast.Constant) for x in node.elts):
            raise ValueError("Use literal values inside your list here.")
        if isinstance(node,ast.alias) and (node.name!='random' or node.asname):
            raise ValueError("Only import random here.")
        if isinstance(node,ast.Name) and (node.id.startswith('_') or isinstance(node.ctx,ast.Store) and (node.id in ('print','random','range','flips','readings','times','goals') or task>=7 and node.id in ('matches','total','completed','attempted') or task>=11 and node.id in ('first','second','warning','fault') or task>=15 and node.id in ('costs','delays','budget','limit','len'))):
            raise ValueError("Choose a plain variable name such as result.")
        if isinstance(node,ast.Assign) and any(not isinstance(t,(ast.Name,ast.Subscript) if task>=9 else ast.Name) for t in node.targets):
            raise ValueError("Assign to a variable name.")
        if task!=3 and isinstance(node,ast.Attribute) and node.attr=="seed":
            raise ValueError("Leave the seed to the checker so it can test different draws.")
        if task>=9 and isinstance(node,ast.Attribute) and node.attr=='get' and isinstance(node.value,ast.Name):
            continue
        if isinstance(node,ast.Attribute) and (not isinstance(node.value,ast.Name) or node.value.id!='random' or node.attr not in ('seed','choice','randint')):
            raise ValueError("Try random.choice, random.randint or random.seed.")
        if isinstance(node,ast.Call) and not (isinstance(node.func,ast.Attribute) or isinstance(node.func,ast.Name) and (node.func.id in ('print','range') or task>=15 and node.func.id=='len')):
            raise ValueError("Call print or a function inside random.")
    if not tree.body:
        raise ValueError("Write an instruction first.")
    frames=[]
    def snapshot():
        return {k:('module' if k=='random' else type(v).__name__+' · '+repr(v)[:120]) for k,v in state.items() if not k.startswith('_')}
    target, other = ('WARN','OK') if task==6 else ('Heads','Tails')
    cases = [[other,target,target],[],[other]*3,[target]*4,[target,other]]
    ratio_cases = [(1,2),(2,3),(0,4),(5,5)]
    frequency_cases = [[1,1,2,4],[],[3,3,3],[0,3,1,0,3,0]]
    if (4<=task<=6 or 9<=task<=10 or task>=15) and not any(isinstance(n,ast.For) for n in tree.body):
        raise ValueError("Use a for loop to visit each entry.")
    branch_cases=[(True,True),(True,False),(False,True),(False,False)]
    estimate_cases=[([6,9,12,9],9),([],8),([4,4],4),([8,2,7],6),([2,3],0)]
    for seed in range(len(estimate_cases) if task>=15 else len(branch_cases) if task>=11 else len(frequency_cases) if task>=9 else len(ratio_cases) if task>=7 else len(cases) if task>=4 else 12):
        rng=random.Random(seed)
        calls=[]
        def choose(values):
            answer=rng.choice(values)
            calls.append((values,answer))
            return answer
        module=types.SimpleNamespace(choice=choose,randint=rng.randint,seed=rng.seed)
        output=io.StringIO()
        def small_range(n):
            if type(n) is not int or not 0<=n<=20:
                raise ValueError("Use a whole number from 0 to 20 for range.")
            return range(n)
        state={'__builtins__':{'print':print,'range':small_range,'__import__':lambda *args:module}}
        if task>=15:
            values,limit=estimate_cases[seed]
            names=('costs','budget') if task==15 else ('delays','limit')
            state.update(zip(names,(list(values),limit)))
            state['__builtins__']['len']=len
        elif task>=11:
            left,right=branch_cases[seed]
            if task==11:
                state.update(first='Red' if left else 'Blue', second='Red' if right else 'Blue')
            else:
                state.update(warning=left,fault=right)
        elif task>=9:
            observations=frequency_cases[seed]
            state['times' if task==9 else 'goals']=list(observations)
        elif task>=7:
            numerator, denominator = ratio_cases[seed]
            names = ('completed','attempted') if task==8 else ('matches','total')
            state.update(zip(names,(numerator,denominator)))
        elif task>=4:
            state['readings' if task==6 else 'flips']=cases[seed]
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
        if task>=15:
            display=output.getvalue().splitlines()
            if not values:
                expected="No trials"
                correct=display==[expected]
            else:
                expected=sum(value>limit for value in values)/len(values)
                try:
                    correct=len(display)==1 and math.isclose(float(display[0]),expected,rel_tol=1e-12,abs_tol=1e-12)
                except ValueError:
                    correct=False
            if not correct:
                return [first,False,f"For values {values} and limit {limit}, print {expected} once.",frames]
            continue
        if task>=11:
            expected=('Two red','First red only','First blue','First blue') if task==11 else ('True warning','False alarm','Missed fault','Clear')
            if output.getvalue()!=expected[seed]+chr(10):
                inputs=f"first={state['first']}, second={state['second']}" if task==11 else f"warning={left}, fault={right}"
                return [first,False,f"For {inputs}, print {expected[seed]} once.",frames]
            continue
        if task>=9:
            expected={value: observations.count(value) for value in observations}
            try:
                answer=ast.literal_eval(output.getvalue().strip())
                correct=type(answer) is dict and answer==expected and all(
                    type(key) is int and type(count) is int for key,count in answer.items())
            except (ValueError,SyntaxError):
                correct=False
            if not correct:
                return [first,False,f"For {observations}, print the frequency table {expected} once.",frames]
            continue
        if task>=7:
            lines=output.getvalue().splitlines()
            try:
                correct=len(lines)==1 and math.isclose(float(lines[0]),numerator/denominator,rel_tol=1e-12,abs_tol=0)
            except ValueError:
                correct=False
            if not correct:
                return [first,False,f"For {numerator} out of {denominator}, divide the matching count by the total and print the share once.",frames]
            continue
        if task>=4:
            expected_count=cases[seed].count(target)
            if output.getvalue()!=str(expected_count)+chr(10):
                return [first,False,f"For {cases[seed]}, print {expected_count} once after the loop.",frames]
            continue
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
