export const rescueLessons = [
  [
    "Read the mission briefing",
    "Rescue assumptions",
    "A probe stopped responding near sector (1, 2). Remaining fuel suggests it can continue east for a few turns before stopping. It may drift a row up or down.",
    "The starting belief puts half the mass at the last known sector and a quarter on each horizontal neighbor. The motion model carries every candidate forward. At boundaries, proposals collect in the nearest cell.",
    "left = 0.25\nlast_known = 0.5\nright = 0.25\nprint(left + last_known + right)",
    [
      "Store the mass one cell to the left.",
      "Store the mass of the last known sector.",
      "Store the mass one cell to the right.",
      "The total is 1.0; the location can still be uncertain.",
    ],
  ],
  [
    "Use a signal without assuming it is true",
    "Rescue evidence",
    "A bearing report points to a sector. It may be one coordinate off. Radio contact can also fail.",
    "Multiply predicted mass by the likelihood of the report at that cell, then normalize across cells. This model makes contact availability independent of location, so silence alone does not move mass.",
    "predicted = 0.4\nlikelihood = 0.75\nweight = predicted * likelihood\nprint(round(weight, 4))",
    [
      "Use the predicted mass at one location.",
      "Use the likelihood of the report given that location.",
      "Multiply to get a joint weight.",
      "Display 0.3. All other sectors have their own weights.",
    ],
  ],
  [
    "Update after an empty scan",
    "Rescue search updates",
    "A scan spends one search credit and detects the craft if it is in the chosen sector at that turn. An empty scan rules out that sector at that time.",
    "After a miss, set the scanned sector’s mass to zero and divide each remaining cell by the remaining total. Movement can bring probability back into a sector on a future turn.",
    "remaining = [0.2, 0.0, 0.5]\ntotal = sum(remaining)\nposterior = [weight / total for weight in remaining]\nprint(round(posterior[2], 4))",
    [
      "Use the map immediately after an empty scan in the middle sector.",
      "Find the remaining mass of 0.7.",
      "Normalize surviving cells by one common total.",
      "The third sector’s share is 5/7, about 0.7143.",
    ],
  ],
  [
    "Compare policies on matched missions",
    "Search policy evaluation",
    "Compare random scanning, a course-following rule, and a probability-guided rule. A single rescue can favor any of them by chance.",
    "Use the same trajectory, readings and scan limit for all policies on each trial. Compare success rates, uncertainty intervals, failures and disagreements on the same missions. They describe this simulation, with its perfect scans and simplified motion.",
    "successes = 3\nmissions = 5\nfailures = missions - successes\nprint(successes / missions, failures)",
    [
      "Count successful rescues.",
      "Count all matched missions.",
      "Take the difference to count failures.",
      "Show 0.6 success and two failures. Small sets give noisy estimates.",
    ],
  ],
];
