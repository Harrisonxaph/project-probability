export const distributionLessons = [
  {
    title: "Lists",
    intro:
      "A robot recorded four travel times in seconds. Keep them in arrival order so a repeated time stays in the record.",
    maths:
      "The positions start at zero. The value at position 0 in [1, 1, 2, 4] is 1.",
    code: "times = [1, 1, 2, 4]\nfirst = times[0]\nprint(first)",
    lines: [
      "Square brackets form the list. Commas separate the values. = gives the list its name.",
      "The square brackets after times look up one position. Change 0 to 3 to read the fourth time.",
      "print displays the stored value. It does not change the list.",
    ],
  },
  {
    title: "Dictionaries",
    intro:
      "A tally sheet connects each travel time to its count. A Python dictionary stores those connections.",
    maths:
      "Time 1 is a key. Its count 2 is the value. A key names an entry independently of the entry’s position.",
    code: "counts = {1: 2, 2: 1, 4: 1}\none_second = counts[1]\nprint(one_second)",
    lines: [
      "Curly brackets form the dictionary. Each colon joins a key to its value. Commas separate entries.",
      "Square brackets look up key 1. Here 1 is the time, rather than a position.",
      "This prints the count 2. A lookup for an absent key would raise KeyError.",
    ],
  },
  {
    title: "Frequency tables",
    intro:
      "Sort a pile of times by their labels, then count each pile. The frequency is the number of records with a given value.",
    maths:
      "For [1, 1, 2, 4], the counts are 2, 1 and 1. Their sum is 4, the length of the list.",
    code: "times = [1, 1, 2, 4]\ncounts = {}\nfor time in times:\n    counts[time] = counts.get(time, 0) + 1\nprint(counts)",
    lines: [
      "Store the four observations, including both ones.",
      "Start with an empty dictionary. There are no counts yet.",
      "Visit one list entry at a time. The indented line repeats.",
      "The dot finds the get method on counts. It receives a key and a default of zero. Add one to the returned count, then store it at that key.",
      "Print once after the loop. Indenting this line would display partial tables.",
    ],
  },
  {
    title: "Histograms",
    intro:
      "Group times into adjacent ranges so you can see where a collection of measurements piles up.",
    maths:
      "A bin labelled [0, 2) includes values from 0 up to 2. It excludes 2, which starts the next bin. Bins of equal width use bar height to show counts.",
    code: "times = [1, 1, 2, 4]\nin_first_bin = 0\nfor time in times:\n    if 0 <= time < 2:\n        in_first_bin += 1\nprint(in_first_bin)",
    lines: [
      "Store the four travel times.",
      "Start the bin count at zero.",
      "Visit every time in the list.",
      "Check both edges. <= includes the left edge. < excludes the right edge so a boundary never counts twice.",
      "Only increase the count inside the bin.",
      "Outside the loop, print the final count of 2.",
    ],
  },
  {
    title: "Mean",
    intro:
      "Share all the recorded seconds evenly among the four runs. How many seconds would each run get?",
    maths:
      "The mean, written x̄, is the sum divided by the number of observations. (1 + 1 + 2 + 4) / 4 = 2 seconds.",
    code: "times = [1, 1, 2, 4]\ntotal = sum(times)\nsize = len(times)\nmean = total / size\nprint(mean)",
    lines: [
      "Store the measurements.",
      "sum adds the list’s values and returns 8.",
      "len counts the list entries and returns 4.",
      "Divide the total by the count. Division by zero would fail for an empty list.",
      "Display the resulting float, 2.0.",
    ],
  },
  {
    title: "Median",
    intro:
      "Arrange four finishing times from quickest to slowest. Find the point between the two middle times.",
    maths:
      "The middle values are 1 and 2. The median is (1 + 2) / 2 = 1.5. An odd number of values has one middle entry.",
    code: "times = [4, 1, 2, 1]\nordered = sorted(times)\nmedian = (ordered[1] + ordered[2]) / 2\nprint(median)",
    lines: [
      "This time the list is out of order.",
      "sorted returns a new list in ascending order. times keeps its original order.",
      "Indices 1 and 2 fetch the middle entries of this four-item list. Parentheses make the addition happen first.",
      "Print 1.5. A longer list needs its middle indices calculated from its length.",
    ],
  },
  {
    title: "Mode",
    intro:
      "Which travel time appears most often? Several values can share the same highest frequency.",
    maths:
      "From [1, 1, 2, 4], 1 occurs twice, so its mode is 1. The lab reports every value tied for the top count, including all distinct values if each occurs once.",
    code: "from statistics import multimode\ntimes = [1, 1, 2, 4]\nmodes = multimode(times)\nprint(modes)",
    lines: [
      "Import the multimode function from Python’s built-in statistics module.",
      "Provide the observed times.",
      "The function compares frequencies and returns a list of values tied for first. A frequency table can do the same job by hand.",
      "The printed brackets show a list even though it has just one entry.",
    ],
  },
  {
    title: "Variance",
    intro:
      "Two robots can have the same average travel time even when one is much less consistent. Look at how far each run is from its average.",
    maths:
      "Subtract mean 2 from the four times, then square each difference. The squared differences are 1, 1, 0 and 4. Population variance σ² = 6 / 4 = 1.5 seconds². For a sample used to estimate population variance, divide by n − 1 = 3 to get 2 seconds².",
    code: "times = [1, 1, 2, 4]\nmean = sum(times) / len(times)\nsquares = 0\nfor time in times:\n    squares += (time - mean) ** 2\nvariance = squares / len(times)\nprint(variance)",
    lines: [
      "Store four observations.",
      "Add all times and divide by their count to get 2.",
      "Start a tally for squared differences.",
      "Visit each time.",
      "Subtract the mean first. ** 2 squares the difference so negative and positive differences do not cancel.",
      "Divide by the number of values for population variance. Use n − 1 for sample variance, which requires at least two values.",
      "Print 1.5. The units are squared seconds.",
    ],
  },
  {
    title: "Standard deviation",
    intro:
      "Convert the spread back to seconds so it can be compared with the times on the stopwatch.",
    maths:
      "Population standard deviation σ = √1.5 ≈ 1.225 seconds. The square root asks which nonnegative number squared gives the variance. Use the same population or sample convention as the variance.",
    code: "from math import sqrt\nvariance = 1.5\ndeviation = sqrt(variance)\nprint(deviation)",
    lines: [
      "Import the square-root function from Python’s built-in math module.",
      "Start from the population variance worked out in the previous lesson.",
      "sqrt takes the nonnegative variance and returns its square root. Raising it to the power 0.5 gives the same quantity.",
      "Print the result in seconds. Keep the unrounded value for later calculations.",
    ],
  },
  {
    title: "Uniform distribution",
    intro:
      "On a fair four-sided die, every face gets the same chance. Draw one equal-height column per face.",
    maths:
      "For n equally likely faces, P(X = k) = 1 / n. X represents the roll and k a particular face. Four times 1/4 gives total probability 1.",
    code: "sides = 4\nmass = 1 / sides\nprobabilities = [mass, mass, mass, mass]\nprint(probabilities)",
    lines: [
      "Set the number of faces.",
      "Divide one whole probability by the number of equal outcomes.",
      "Store the probability for each of four faces. If sides changes, the list would also need the corresponding number of entries.",
      "Display all four probability masses.",
    ],
  },
  {
    title: "Binomial distribution",
    intro:
      "Flip a fair coin twice. Count Heads. One Head can arrive as Heads–Tails or Tails–Heads.",
    maths:
      "The probabilities for 0, 1 and 2 Heads are 1/4, 2/4 and 1/4. In general multiply the number of arrangements by pᵏ(1 − p)ⁿ⁻ᵏ. Here n is the number of independent trials, k the number of successes and p the constant chance per trial.",
    code: "p = 0.5\none_head = p * (1 - p) + (1 - p) * p\nprint(one_head)",
    lines: [
      "p is the chance of Heads on each flip.",
      "1 − p is the chance of Tails. Multiply each independent sequence’s chances, then add the two separate sequences.",
      "Print the probability 0.5 for exactly one Head.",
    ],
  },
  {
    title: "Normal distribution",
    intro:
      "Imagine measurement noise centred on zero. A bell-shaped model can describe some such measurements when a continuous approximation is appropriate.",
    maths:
      "The height f(x) is density. The shaded area over a range is probability. For a normal model about 68.27% lies between one standard deviation below and above its mean. Each exact point has zero area. The full area across the real line is 1.",
    code: "from math import exp, pi, sqrt\nx = 0\nheight = exp(-0.5 * x ** 2) / sqrt(2 * pi)\nprint(height)",
    lines: [
      "Bring in the exponential and square-root functions, and the constant pi.",
      "Choose a point, measured in standard deviations from the mean. Here z = 0 at the centre.",
      "For the standard normal model this formula evaluates density at x. exp returns e raised to its argument. The denominator scales the curve so its area is 1.",
      "The output, about 0.399, is a density height. Use an area calculation to answer a probability question.",
    ],
  },
];
