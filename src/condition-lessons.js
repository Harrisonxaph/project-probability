export const conditionLessons = [
  {
    title: "True or False",
    story:
      "A robot sees two marked balls. It needs to ask whether both balls are red.",
    maths:
      "Each comparison answers yes or no. Python writes the Boolean values as True and False. Both comparisons must be true for the combined question to be true.",
    code: 'first = "Red"\nsecond = "Blue"\nboth_red = first == "Red" and second == "Red"\nprint(both_red)',
    notes: [
      "Store the first label as a string.",
      "Store the second label separately.",
      "== compares two values. and joins two tests. If the first is False, Python skips the second. = stores the Boolean result.",
      "Print the Boolean value False. It answers a question about these two draws.",
    ],
  },
  {
    title: "A check inside a check",
    story:
      "Check the first ball. Only examine the second ball for a match when the first ball is red.",
    maths:
      "A nested condition is a question inside another question. The inner branch can run only when execution reaches it through the outer branch.",
    code: 'first = "Red"\nsecond = "Blue"\nif first == "Red":\n    if second == "Red":\n        print("Two red")\n    else:\n        print("First red only")\nelse:\n    print("First blue")',
    notes: [
      "Store the first draw.",
      "Store the second draw.",
      "The outer comparison is True for Red. The colon starts its indented block.",
      "Four spaces put the inner check inside the first branch. Here it is False.",
      "Eight spaces put this output inside both checks. Python skips it for this pair.",
      "This else lines up with the inner if.",
      "Only the first label is Red, so print this message.",
      "This else lines up with the outer if.",
      "If the first label is Blue, print here without reaching the inner check.",
    ],
  },
  {
    title: "With or without replacement",
    story:
      "Put two red balls and one blue ball in a bag. Draw one and imagine holding a red ball. What is left to draw?",
    maths:
      "With replacement, return the first ball and remix. The next draw has 2 red out of 3. Without replacement, hold it aside. The next draw has 1 red out of 2. Without replacement, the first colour can change the next chance.",
    code: "red = 2\ntotal = 3\nred_after = red - 1\ntotal_after = total - 1\nprint(red_after / total_after)",
    notes: [
      "Count two red balls at the start.",
      "Store the total number of balls.",
      "Subtract one red because the first draw was Red and is held aside.",
      "Subtract one from the whole bag too. If you returned the ball, both counts would stay unchanged.",
      "Divide matching balls by remaining balls. Python prints 0.5.",
    ],
  },
  {
    title: "Follow a joint path",
    story:
      "What is the chance of taking one red ball, then another red, when you hold the first ball aside?",
    maths:
      "First Red has chance 2/3. On that branch the next Red has chance 1/2. Multiply along the branch. P(A and B) = P(A) × P(B | A), so the whole path has probability 1/3.",
    code: "first_red = 2 / 3\nsecond_red_given_first = 1 / 2\nboth_red = first_red * second_red_given_first\nprint(both_red)",
    notes: [
      "Two of the original three balls are Red.",
      "Only one of the two remaining balls is Red on this branch.",
      "* multiplies the first chance by the conditional second chance. It yields the joint chance.",
      "Display one third as a float.",
    ],
  },
  {
    title: "Which event is given?",
    story:
      "Four equipment checks show both a real fault and a warning. Five checks have real faults and ten checks have warnings.",
    maths:
      "P(fault | warning) = 4/10. P(warning | fault) = 4/5. The bar | reads ‘given’. It selects the group you count within. A group of size zero makes the conditional probability undefined.",
    code: "both = 4\nwarnings = 10\nfaults = 5\nprint(both / warnings)\nprint(both / faults)",
    notes: [
      "Count the checks in both groups.",
      "Count every warning, including warnings on healthy equipment.",
      "Count every fault, including missed warnings.",
      "Start from the warnings group. The observed share is 0.4.",
      "Start from the faults group. The observed share is 0.8.",
    ],
  },
  {
    title: "Independence",
    story:
      "A fully remixed bag uses the same odds each time. A first draw cannot change the next chance when the bag is reset.",
    maths:
      "If P(A) is positive, check whether P(B | A) equals P(B). The product rule P(A and B) = P(A) × P(B) also handles impossible events. In observed sensor data, matching proportions alone cannot establish a real-world mechanism.",
    code: "first_red = 2 / 3\nsecond_red = 2 / 3\nsecond_red_given_first = 2 / 3\nprint(second_red_given_first == second_red)",
    notes: [
      "Store the first-draw chance of red.",
      "The second draw also has two red out of three.",
      "After a first red, replacement restores the same composition.",
      "These identical fractions compare as True here. The lab checks independence by cross-multiplying exact integer counts.",
    ],
  },
];
