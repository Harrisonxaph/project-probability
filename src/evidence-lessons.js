export const evidenceLessons = [
  {
    title: "Start with the base rate",
    topic: "Prior probability",
    story:
      "Before a fictional engine’s sensor reports anything, ask how common a fault is in comparable engines.",
    maths:
      "One faulty engine out of 100 means a 1% starting chance. That starting chance is the prior. It describes the group you are using as the starting point.",
    code: "engines = 10000\nfault_rate = 0.01\nfaulty = engines * fault_rate\nhealthy = engines - faulty\nprint(faulty, healthy)",
    notes: [
      "Work with a cohort of 10,000 engines.",
      "Write one percent as the decimal 0.01.",
      "Multiply by the cohort size to get 100 expected faulty engines.",
      "Subtract the faulty group to get 9,900 healthy engines.",
      "print accepts two arguments and displays them separated by a space.",
    ],
  },
  {
    title: "Read a sensor’s likelihoods",
    topic: "Sensor likelihoods",
    story:
      "A sensor can warn about a genuine fault, miss a fault or warn when an engine is healthy.",
    maths:
      "Of the 100 faulty engines, 95% warn and 5% are missed. Of the 9,900 healthy engines, 5% warn and the rest are quiet. Sensitivity means P(warning | fault). False positive rate means P(warning | healthy).",
    code: "faulty = 100\nhealthy = 9900\ntrue_warnings = faulty * 0.95\nfalse_warnings = healthy * 0.05\nmissed = faulty - true_warnings\nprint(true_warnings, false_warnings, missed)",
    notes: [
      "Start with the faulty group.",
      "Start with the healthy group separately.",
      "95% of the faulty group gives 95 true warnings.",
      "5% of the healthy group gives 495 false warnings.",
      "The other five faulty engines are missed. No warning cannot guarantee health.",
      "Display the three counts in order.",
    ],
  },
  {
    title: "Put both sources of warnings together",
    topic: "Evidence normalization",
    story:
      "A warning does not tell you which group the engine came from. Count warnings from both groups.",
    maths:
      "95 true warnings + 495 false warnings = 590 warnings. The evidence probability P(warning) is 590/10,000 = 5.9%. Dividing each warning count by 590 gives its share among warnings, and the shares add to one.",
    code: "true_warnings = 95\nfalse_warnings = 495\nall_warnings = true_warnings + false_warnings\nevidence_probability = all_warnings / 10000\nprint(evidence_probability)",
    notes: [
      "These warnings came from faulty engines.",
      "These warnings came from healthy engines.",
      "Add both sources to get the warning group’s size.",
      "Divide by the whole cohort for the chance of any warning.",
      "Print 0.059 as a decimal share.",
    ],
  },
  {
    title: "Update after a warning",
    topic: "Posterior probability",
    story:
      "You hear a warning from an engine drawn from this group. How likely is a real fault now?",
    maths:
      "Bayes’ theorem gives P(fault | warning) = P(warning | fault) × P(fault) / P(warning). The numerator is the overlap. In counts it is 95. The denominator counts all 590 warnings. The posterior is 95/590 ≈ 16.10%. A 95% sensitive sensor can still produce mostly false warnings when faults are rare.",
    code: 'true_warnings = 95\nall_warnings = 590\nif all_warnings == 0:\n    print("No update")\nelse:\n    posterior = true_warnings / all_warnings\n    print(posterior)',
    notes: [
      "Keep the count that belongs to both groups.",
      "Use the given group's total, including false warnings.",
      "Check for zero before division. With zero evidence, the model cannot explain the report.",
      "If a warning is impossible, report that there is no update.",
      "Otherwise run the indented calculation.",
      "Divide by the total chance of the evidence. This renormalizes the two surviving groups.",
      "Print the updated fault probability as a decimal.",
    ],
  },
  {
    title: "Learn from a quiet report",
    topic: "Posterior probability",
    story:
      "The sensor stays quiet. A quiet reading can be more common for healthy engines, but some faulty ones are missed.",
    maths:
      "Use the no-warning groups. There are five missed faults and 9,405 true negatives. The share of faults among the 9,410 quiet engines is about 0.05%. The case is still possible.",
    code: "missed_faults = 5\nquiet_healthy = 9405\nquiet = missed_faults + quiet_healthy\nprint(missed_faults / quiet)",
    notes: [
      "Count faults that did not produce a warning.",
      "Count healthy engines without a warning.",
      "Add both kinds of quiet engine.",
      "Divide only within that quiet group. The answer is a probability, with units of share.",
    ],
  },
  {
    title: "Check what a second report adds",
    topic: "Sequential evidence",
    story:
      "A second sensor checks the same engine before its condition changes. A screen can also show the first report twice. Those are different kinds of evidence.",
    maths:
      "Reuse the posterior as the next prior only with likelihoods that account for the previous evidence. Here separate reports assume independent sensor errors given either fault or health. Starting from 95 faulty and 495 healthy warning cases, another independent warning weights them by 0.95 and 0.05. Its posterior is about 78.48%. A copied report adds no information.",
    code: "fault_weight = 95 * 0.95\nhealthy_weight = 495 * 0.05\nevidence_weight = fault_weight + healthy_weight\nprint(fault_weight / evidence_weight)",
    notes: [
      "Weight the remaining faulty cases by the second sensor's sensitivity.",
      "Weight the remaining healthy cases by its false positive rate.",
      "Add both weighted branches before normalizing.",
      "Divide by their sum. Shared faults or noise would require different likelihoods.",
    ],
  },
];
