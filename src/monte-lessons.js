export const monteLessons = [
  {
    title: "Build one journey",
    topic: "Monte Carlo trials",
    story:
      "Imagine a probe flying three legs. Each leg uses two fuel units. A detour adds three units on that leg.",
    maths:
      "One detour makes total fuel 2 + 5 + 2 = 9. With a budget of nine, the journey fits. The event is cost strictly greater than nine.",
    code: "legs = [2, 5, 2]\nfuel = 0\nfor cost in legs:\n    fuel = fuel + cost\nprint(fuel > 9)",
    notes: [
      "The list stores one cost for each leg.",
      "Start the running total at zero.",
      "Visit each list item from left to right.",
      "Add the current leg cost to the old total and store the sum.",
      "Compare total fuel with the budget and display False. Equality fits.",
    ],
  },
  {
    title: "Use a random draw for a detour",
    topic: "Random sampling",
    story:
      "A quarter of comparable legs in a fictional forecast could need a detour. Turn that assumption into a draw.",
    maths:
      "A uniform draw from zero up to one has a quarter of its range below 0.25. Use that region for a detour. The lab assumes the same chance on each leg and independence in the mathematical model.",
    code: "import random\nrandom.seed(42)\ndraw = random.random()\ndetour = draw < 0.25\nprint(detour)",
    notes: [
      "Import Python’s random module.",
      "Reset the pseudorandom generator for this example.",
      "random.random() returns a float from zero up to one. One itself is excluded.",
      "Compare the draw with the cutoff. The result is a Boolean.",
      "Print the result for this draw. A different seed can change it.",
    ],
  },
  {
    title: "Repeat and estimate",
    topic: "Monte Carlo estimates",
    story:
      "Pretend we logged four simulated journeys using 6, 9, 12 and 9 fuel units.",
    maths:
      "With a budget of nine, one journey is over. The estimate is 1 / 4 = 25%. A Monte Carlo estimate uses many random trials. This tiny list illustrates the counting step.",
    code: "costs = [6, 9, 12, 9]\nover = 0\nfor fuel in costs:\n    if fuel > 9:\n        over += 1\nestimate = over / 4\nprint(estimate)",
    notes: [
      "These are fixed example totals so you can count by hand.",
      "Start the counter at zero.",
      "Visit each journey total.",
      "Check whether the total exceeds nine fuel units.",
      "Only add one when that comparison is True.",
      "Divide the over-budget count by four journeys. A real batch uses its actual size.",
      "Display 0.25, the observed proportion in these four examples.",
    ],
  },
  {
    title: "Allow for sampling variation",
    topic: "Estimation uncertainty",
    story:
      "Another four journeys could contain no over-budget trips, even if the modeled risk is positive.",
    maths:
      "Zero out of four estimates zero. It leaves a wide range of plausible risks. The lab shows a 95% Wilson interval for the binomial proportion as a measure of sampling variation. Under repeated independent samples at the same fixed size, this method aims to cover the model probability about 95% of the time. The interval says nothing about how accurate the mission assumptions are.",
    code: "over_budget = 0\njourneys = 4\nestimate = over_budget / journeys\nprint(estimate)",
    notes: [
      "Use the observed count in this batch.",
      "Keep the sample size with that count.",
      "Divide to produce the estimate. This calculation alone gives no uncertainty range.",
      "Output shows a point estimate of zero.",
    ],
  },
  {
    title: "Put the trial costs in an array",
    topic: "NumPy arrays",
    story:
      "A list works well for four trips. A NumPy array stores numbers in a form that supports the same operation across the whole array.",
    maths:
      "Use the four totals 6, 9, 12 and 9. The test costs > 9 produces one Boolean per total. That Boolean array is called a mask.",
    code: "import numpy as np\ncosts = np.array([6, 9, 12, 9])\nover = costs > 9\nprint(over)",
    notes: [
      "Import NumPy and give it the short name np.",
      "Pass an ordinary list to np.array. It returns an array with one numeric data type.",
      "Compare each element with nine. NumPy returns an array of Boolean results.",
      "Print the mask. Only the third value is True.",
    ],
    numpy: true,
  },
  {
    title: "Compare a loop and vectorized NumPy",
    topic: "Vectorization",
    story:
      "A simulation engineer can count True values with a Python loop or ask NumPy to sum an entire Boolean array.",
    maths:
      "In a sum, True contributes one and False contributes zero. The same four journeys return one hit by either method. Vectorization runs the operations over arrays, typically in compiled code. Small arrays still pay setup costs, so measure performance.",
    code: "import numpy as np\ndetours = np.array([0, 1, 2, 1])\ncosts = 6 + 3 * detours\nhits = (costs > 9).sum()\nprint(hits / len(costs))",
    notes: [
      "Import NumPy using its conventional alias.",
      "Store the detour count for each journey in one array.",
      "Multiply each count by three and add the same six-unit base cost to every journey.",
      "First build the mask, then sum its True values.",
      "Divide by the number of array elements. Python prints 0.25.",
    ],
    numpy: true,
  },
];
