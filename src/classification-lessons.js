export const classificationLessons = [
  {
    title: "Features and labels",
    topic: "Features and labels",
    story:
      "A maintenance robot records whether an engine vibrates or heats up. Later, an inspection establishes whether it has a fault.",
    maths:
      "Encode High as 1 and Normal as 0. In [1, 0], position zero is vibration and position one is heat. The label is the inspection result, which is what we want to predict.",
    code: 'features = [1, 0]\nlabel = "Fault"\nvibration = features[0]\nprint(vibration, label)',
    notes: [
      "Store the two inputs in a fixed order.",
      "Store the known outcome as a separate string.",
      "Index zero means the first feature, vibration.",
      "Display the feature and label. A new prediction would begin without an inspection label.",
    ],
  },
  {
    title: "Keep validation apart",
    topic: "Training and validation",
    story:
      "Give the model practice engines and hold back a different group for checking work.",
    maths:
      "The fit uses training features and labels. Validation features get predictions first. Validation labels are used afterwards to count errors. Using inspection results or validation IDs as inputs would leak information.",
    code: 'x_train = [[1, 1], [0, 0]]\ny_train = ["Fault", "Healthy"]\nx_validation = [[0, 1]]\nprint(x_train[0], y_train[0])',
    notes: [
      "Use a list of rows, each with features in the same order.",
      "The labels follow the same row order as the training inputs.",
      "Keep a list for unseen records. Similar readings can appear in both groups while the records stay distinct.",
      "Display the matching first training row and label.",
    ],
  },
  {
    title: "Count a Naive Bayes prediction",
    topic: "Bernoulli Naive Bayes",
    story:
      "Ask which group makes a high-vibration, high-heat engine more plausible. Use eight labelled training records.",
    maths:
      "Four training engines have faults. Three of those vibrate and two run hot. Of the four healthy engines, one vibrates and one runs hot. Add one occurrence to both binary states before dividing, giving Fault likelihoods 4/6 and 3/6 and Healthy likelihoods 2/6 and 2/6. Compare the products after also multiplying by each class prior of 1/2.",
    code: "fault = 0.5 * (4 / 6) * (3 / 6)\nhealthy = 0.5 * (2 / 6) * (2 / 6)\nevidence = fault + healthy\nprint(fault / evidence)",
    notes: [
      "Multiply the class prior by both smoothed likelihoods. Bernoulli means each feature has two states.",
      "Repeat for the Healthy class. Naive Bayes assumes the features are independent within each class.",
      "Add both class weights to normalize the scores.",
      "The manual model gives 0.75. Smoothing keeps an unseen feature value from forcing a whole class to zero.",
    ],
  },
  {
    title: "Turn a weighted score into a probability",
    topic: "Logistic regression",
    story:
      "Suppose vibration and heat have different weights in a fault score. A positive or negative score needs a rule to become a probability estimate.",
    maths:
      "Logistic regression fits weights and an intercept using labelled examples. For a hand calculation, start with illustrative weights 0.8 and 0.2 and intercept −0.5. If both features are high, the score is 0.5. The sigmoid 1 / (1 + e⁻ˢ) maps it to about 0.622.",
    code: "from math import exp\nscore = -0.5 + 0.8 * 1 + 0.2 * 1\nprobability = 1 / (1 + exp(-score))\nprint(probability)",
    notes: [
      "Import the exponential function. exp raises e to the supplied value.",
      "Add the starting intercept and the weighted feature values. These example weights are supplied by the lesson.",
      "Negate the score inside exp, add one and take the reciprocal. This makes a larger score give a larger probability.",
      "Print the probability estimate. Training the actual model will give different weights.",
    ],
  },
  {
    title: "Read a prediction row",
    topic: "Classifier probability rows",
    story:
      "The model returns two numbers for an engine. The accompanying class order tells you which number belongs to each label.",
    maths:
      "The illustrative row [0.75, 0.25] corresponds to [Fault, Healthy] and sums to one. In scikit-learn, read classes_ to find the order after fit. predict_proba returns one row per engine and one column per class.",
    code: 'classes = ["Fault", "Healthy"]\nprobabilities = [0.75, 0.25]\ncolumn = classes.index("Fault")\nfault_score = probabilities[column]\nprint(fault_score)',
    notes: [
      "Store the label names in the order used by the model.",
      "Store the probability row in the same order.",
      "Use the list method index to return the position of Fault.",
      "Look up the number using that position. Reversing class order would change which column is used.",
      "Display 0.75 for the Fault class.",
    ],
  },
  {
    title: "Set a threshold and examine errors",
    topic: "Classification thresholds",
    story:
      "A maintenance system must decide when to flag a probe. Thresholds trade missed faults against unnecessary inspections.",
    maths:
      "With a 0.75 score, a 0.75 threshold flags the case because equality qualifies. Raising the threshold to 0.80 keeps the same model estimate but changes the decision. Compare false alarms and missed faults on validation records separate from training.",
    code: "fault_score = 0.75\nthreshold = 0.75\nflag = fault_score >= threshold\nprint(flag)",
    notes: [
      "Start with the model's probability estimate for Fault.",
      "Set the minimum score that triggers an inspection.",
      "Check whether the score is greater than or equal to that minimum.",
      "Display True. A flag is a model-based decision. It does not establish a fault.",
    ],
  },
];
