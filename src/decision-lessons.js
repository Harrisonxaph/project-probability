export const decisionLessons = [
  {
    title: "Name a reusable calculation",
    topic: "Function definitions",
    story:
      "A training probe needs three fuel units for every lap. Give the calculation a name so you can ask for one lap or two.",
    maths: "Two laps at three units each use 2 × 3 = 6 units.",
    code: "def fuel(laps):\n    return laps * 3\nused = fuel(2)\nprint(used)",
    notes: [
      "def defines a function called fuel. laps is a parameter, a name for an input. The colon starts the indented body. Defining the function makes it available for later calls.",
      "Multiply the input by three and use return to send the result to the caller. Removing return would leave the caller with None.",
      "Call fuel with the argument 2. Inside this call, laps is 2. Save the returned value under used.",
      "Display the saved number. The calculation can return a value without printing it.",
    ],
  },
  {
    title: "Average outcomes with unequal chances",
    topic: "Expected value",
    story:
      "On four comparable missions, imagine three clear runs at two fuel units and one storm run at ten.",
    maths:
      "The average in that mix is (2 + 2 + 2 + 10) / 4 = 4. Weight each cost by its chance to get the same answer: (3/4 × 2) + (1/4 × 10) = 4. This expected cost is a model average. A particular mission still uses either two or ten units.",
    code: "def expected_fuel(storm_chance, clear, storm):\n    clear_chance = 1 - storm_chance\n    return clear_chance * clear + storm_chance * storm\naverage = expected_fuel(storm_chance=0.25, clear=2, storm=10)\nprint(average)",
    notes: [
      "List the three parameter names in parentheses, separated by commas. The body will run when the function is called.",
      "There are two possible weather states, so the remaining share is the chance of clear weather.",
      "Multiply each cost by its chance, then add both products. Weighting changes the average when the outcomes have unequal chances.",
      "The call names its arguments. Inside the parentheses, name=value supplies an argument to a named parameter. The first equals sign stores the returned value.",
      "Python prints 4.0. That is the expected cost in fuel units.",
    ],
  },
  {
    title: "Count the chance of going over",
    topic: "Decision risk",
    story:
      "The probe has six fuel units available. A direct trip costs two in clear weather and ten in a storm.",
    maths:
      "Only the storm outcome exceeds six, so the chance of going over is the storm chance, 25%. A cost of exactly six fits. If both outcomes exceeded six, their mutually exclusive chances would add to 100%.",
    code: "limit = 6\nstorm_cost = 10\nstorm_chance = 0.25\nrisk = 0\nif storm_cost > limit:\n    risk = storm_chance\nprint(risk)",
    notes: [
      "Store the available fuel for this trip.",
      "Store the fuel needed in the storm outcome.",
      "Store a probability as a share between zero and one.",
      "Begin at zero. This example already knows clear weather fits the limit.",
      "The greater-than sign checks whether the storm uses more than the available fuel.",
      "The storm costs more than six, so store its chance as the over-limit risk in this example.",
      "Print the risk as a decimal share. A full model checks every outcome.",
    ],
  },
  {
    title: "Set a decision threshold",
    topic: "Decision thresholds",
    story:
      "The mission team sets the maximum chance of going over its fuel limit. Which routes qualify under that rule?",
    maths:
      "With a 25% threshold, a route with 25% risk qualifies. At 20%, the same route is excluded. Among qualifiers, prefer the lower expected fuel. Report a tie if eligible averages match, or ask for a different plan if every route exceeds the threshold.",
    code: "def qualifies(risk, maximum):\n    return risk <= maximum\ndirect = qualifies(0.25, 0.20)\nprint(direct)",
    notes: [
      "The function receives the estimated risk and the allowed maximum.",
      "The less-than-or-equal comparison includes equality. Return its Boolean answer.",
      "Give the route risk and maximum to the function. Save the returned answer.",
      "Print False. At a maximum of 0.25, the same route would qualify.",
    ],
  },
  {
    title: "Review the assumptions",
    topic: "Decision under uncertainty",
    story:
      "A planning system has two weather forecasts. One says 25% storm and the other says 50%. Check whether the same route works under both.",
    maths:
      "With costs of 2 or 10, expected direct fuel changes from 4 to 6 units. Its risk of exceeding six changes from 25% to 50%. If the decision changes with the forecast, record that sensitivity before committing resources.",
    code: "clear_cost = 2\nstorm_cost = 10\np = 0.5\naverage = (1 - p) * clear_cost + p * storm_cost\nprint(average)",
    notes: [
      "Store the cost for a clear trip.",
      "Store the cost for a storm trip.",
      "Use the second forecast, a 50% storm chance.",
      "Multiply both fuel costs by their weather chances. The parentheses compute the clear chance first.",
      "Print 6.0. The model needs credible inputs. A rule that uses those inputs does not learn from data by itself.",
    ],
  },
];
