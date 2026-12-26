export const confidenceLessons = [
  {
    title: "Check what a confident score means",
    topic: "Confidence calibration",
    story:
      "A probe classifier gives ten comparable cases an 80% fault score. The later inspections confirm four faults.",
    maths:
      "The observed share is 4/10 = 40%. The model is overconfident about faults in these cases. If it gave 20% for the same cases, it would underestimate the chance. Ten inspections give a noisy estimate.",
    code: "forecast = 0.8\nfaults = 4\ncases = 10\nobserved = faults / cases\nprint(forecast > observed)",
    notes: [
      "Store the model's forecast as a decimal share.",
      "Count the actual faults after inspection.",
      "Store the number of cases that got the forecast.",
      "Divide by the number of cases to get the observed share.",
      "Compare the forecast with the observation. True means the forecast is higher for this group.",
    ],
  },
  {
    title: "Read a reliability diagram",
    topic: "Reliability diagrams",
    story:
      "Real model scores differ from case to case. Put nearby scores into ranges and compare the two averages inside each range.",
    maths:
      "Scores of 0.7 and 0.9 average to 0.8. If one of the two cases has a fault, its observed share is 0.5. Plot (0.8, 0.5). The diagonal means the forecast and observed share agree. A point below it overestimates the fault share. Always show the number of cases.",
    code: "scores = [0.7, 0.9]\nlabels = [1, 0]\nmean_score = sum(scores) / len(scores)\nobserved = sum(labels) / len(labels)\nprint(round(mean_score, 2), observed)",
    notes: [
      "Store the two forecasts in an illustrative group.",
      "Use one for a fault and zero for a healthy case, in matching order.",
      "sum adds all forecasts and len counts them. Divide to get their mean.",
      "Sum the positive labels and divide by the count.",
      "Display the rounded coordinate and observed share. The actual diagram can contain multiple bins.",
    ],
  },
  {
    title: "Measure squared probability error",
    topic: "Brier score",
    story:
      "A sensor model gave 75% for a real fault and 25% for a healthy engine. Give both forecasts a score.",
    maths:
      "The Brier score for this binary event is the mean of (p − y)². With outcomes 1 and 0, both squared errors are 0.0625. Their mean is 0.0625. A correct endpoint gives zero error, and a wrong endpoint gives one.",
    code: "first = (0.75 - 1) ** 2\nsecond = (0.25 - 0) ** 2\nbrier = (first + second) / 2\nprint(brier)",
    notes: [
      "Subtract the known outcome, then square the difference with ** 2.",
      "Repeat for a healthy engine with outcome zero.",
      "Use parentheses to add both errors before dividing by two.",
      "Display 0.0625. Lower Brier scores mean smaller squared probability errors on these examples.",
    ],
  },
  {
    title: "Penalize being certain and wrong",
    topic: "Log loss",
    story:
      "A model saying a fault has zero chance is badly wrong if the engine does have a fault. Log loss makes this visible.",
    maths:
      "Take the negative natural log of the probability assigned to the outcome that actually occurred. If the event occurred, use p. Otherwise use 1 − p. A correct endpoint costs zero. An exact zero assigned to the actual outcome costs infinity in this lab.",
    code: "from math import log\np = 0.8\nactual = 0\nactual_chance = p if actual == 1 else 1 - p\nprint(-log(actual_chance))",
    notes: [
      "Import the natural logarithm from Python's math library.",
      "Store the forecast for the event Fault.",
      "Zero means this engine was healthy.",
      "This expression chooses p for a true event and its complement otherwise. Here use 0.2.",
      "Negate the natural logarithm to get a positive penalty. In real code check zero before calling log.",
    ],
  },
  {
    title: "Give calibration its own examples",
    topic: "Calibration methods",
    story:
      "Fit a fault model on one set. Use its scores on new calibration records to learn an adjustment. Then evaluate once on a third set.",
    maths:
      "A sigmoid adjustment learns a smooth curve from model scores. Isotonic calibration learns a monotone curve that can make flat steps. Both use only calibration labels. A small calibration group can yield unreliable extreme probabilities.",
    code: 'training_ids = ["T01", "T02"]\ncalibration_ids = ["C01", "C02"]\nfinal_ids = ["F01", "F02"]\nall_ids = training_ids + calibration_ids + final_ids\nprint(len(all_ids) == len(set(all_ids)))',
    notes: [
      "Store IDs for the base model fit.",
      "Use different IDs for the probability adjustment.",
      "Keep final examples apart from the first two sets.",
      "Concatenate the three lists with +.",
      "A set keeps each ID once. Equal counts show that no ID was repeated in this example.",
    ],
  },
  {
    title: "Compare on unseen data",
    topic: "Final calibration evaluation",
    story:
      "Two adjustments can each improve some errors and worsen others. Look at the final diagram and at both metrics.",
    maths:
      "Do not use the final results to pick a method and then claim those same results are independent test evidence. Compare all predeclared methods once on the same held-out cases. A low Brier score and low log loss are both useful, but they penalize errors differently.",
    code: "actual = 1\nbase = 0.6\ncalibrated = 0.8\nbase_error = (base - actual) ** 2\nnew_error = (calibrated - actual) ** 2\nprint(new_error < base_error)",
    notes: [
      "Use a separate, known inspection result.",
      "Store the original model probability.",
      "Store an adjusted estimate for the same case.",
      "Calculate the original squared error.",
      "Calculate the adjusted squared error.",
      "True means an improvement on this one case. A different case can reverse the result.",
    ],
  },
];
