export const networkLessons = [
  {
    title: "Nest a lookup",
    topic: "Nested dictionaries",
    story:
      "A probe has a power fault table inside a warning-light table. First choose the fault state, then choose the light state.",
    maths:
      "If there is a fault, 80 out of 100 comparable checks warn. If there is no fault, 10 out of 100 warn. This is the chance of a warning given a fault state.",
    code: "warning = {False: {False: 0.9, True: 0.1}, True: {False: 0.2, True: 0.8}}\nrow = warning[True]\nchance = row[True]\nprint(chance)",
    notes: [
      "Outer keys describe fault. Each outer value is another dictionary. Inner keys describe the warning light.",
      "Look up the row for a present fault.",
      "Look up the probability of a present warning inside that row. Both brackets use a key.",
      "Print 0.8. The lookup does not perform Bayesian updating.",
    ],
  },
  {
    title: "Draw the arrows",
    topic: "Bayesian network graphs",
    story:
      "A single power fault can affect two instruments. Use a node for the fault and a node for each instrument.",
    maths:
      "An arrow marks a direct probability dependency in this model. Fault → warning and fault → heat are allowed. Following arrows must never lead back to the same node. A Bayesian network is directed and acyclic.",
    code: 'parents = {"fault": [], "warning": ["fault"], "heat": ["fault"]}\nwarning_parents = parents["warning"]\nprint(warning_parents)',
    notes: [
      "Store each node with its parent list. An empty list means no parent and uses a prior row.",
      "Look up the warning node’s incoming dependencies.",
      "The list contains fault. Print shows the structure, while the editor checks the whole graph for cycles.",
    ],
  },
  {
    title: "Check each probability row",
    topic: "Conditional probability tables",
    story:
      "Once the fault state is fixed, the warning light is either on or off. These two alternatives cover everything in the model.",
    maths:
      "For a faulty probe, P(no warning | fault) + P(warning | fault) = 0.2 + 0.8 = 1. Each parent combination needs its own row. Weight from a different row does not belong in this total.",
    code: "row = {False: 0.2, True: 0.8}\nquiet = row[False]\nwarn = row[True]\ntotal = quiet + warn\nprint(total)",
    notes: [
      "Store probabilities for the two possible states. False and True are keys here.",
      "Fetch the probability that the light is quiet.",
      "Fetch the other probability from the same row.",
      "Add both numbers. A valid row adds to one.",
      "Print 1.0. The editor checks integer tenths of a percent to avoid rounding ambiguity.",
    ],
  },
  {
    title: "Multiply the factors for one world",
    topic: "Network factorization",
    story:
      "Imagine a faulty probe with a warning light on and a heat alarm on. A world is one complete assignment of states.",
    maths:
      "The probability of that world is 0.1 × 0.8 × 0.7 = 0.056. The default network assumes warning and heat are independent once fault is known. Across a mixed fleet the instruments can still be related because both depend on fault.",
    code: "fault = 0.1\nwarning_given_fault = 0.8\nheat_given_fault = 0.7\nworld = fault * warning_given_fault * heat_given_fault\nprint(round(world, 6))",
    notes: [
      "Pick the prior for the fault state in this world.",
      "Pick the warning row corresponding to that parent state.",
      "Pick the heat row for the same parent state.",
      "Multiply the probability chosen for each node. The arrows determine which parents select each row.",
      "Round only for display. The lab retains exact integer weights.",
    ],
  },
  {
    title: "Keep worlds that match evidence",
    topic: "Network evidence",
    story:
      "A probe sends a warning. The heat status is still unknown. Keep both possible heat states when you ask whether a power fault exists.",
    maths:
      "In a cohort of 1,000, 80 faulty probes and 90 healthy probes warn. Sum over the unseen heat states. Each heat row sums to one. Normalize by all 170 warnings to get 80/170 ≈ 47.06%. If no world matches, the posterior is undefined.",
    code: 'fault_warning = 80\nhealthy_warning = 90\nevidence = fault_warning + healthy_warning\nif evidence == 0:\n    print("No matching worlds")\nelse:\n    print(fault_warning / evidence)',
    notes: [
      "Keep the joint weight for a fault and warning.",
      "Keep the joint weight for health and warning too.",
      "The sum represents all worlds matching the warning.",
      "Check for zero before dividing.",
      "With zero matching mass the report cannot be explained.",
      "Continue when the evidence has positive weight.",
      "Normalize the fault weight. This gives the posterior being queried.",
    ],
  },
  {
    title: "Combine small factors first",
    topic: "Exact inference",
    story:
      "To count warning cases with heat unobserved, first combine the heat terms that differ only by heat status. This can save listing a larger table.",
    maths:
      "Multiply factors sharing a hidden node, then sum its two states out. This is variable elimination. In the shared-cause model, heat’s two terms add to one for each fault state when heat is unobserved. If heat is observed, keep its likelihood instead. The lab compares elimination with listing all eight worlds.",
    code: "heat_off = 0.3\nheat_on = 0.7\nfault_and_warning = 0.08\ncollapsed = fault_and_warning * (heat_off + heat_on)\nprint(collapsed)",
    notes: [
      "First heat alternative given a fault.",
      "Second heat alternative given the same fault.",
      "This factor is unchanged across the two heat states.",
      "Sum the unknown heat alternatives before multiplying their shared factor.",
      "Display 0.08. If heat on were observed, retain only the 0.7 term instead.",
    ],
  },
];
