export const neuralLessons = [
  {
    title: "Store raw scores in a tensor",
    topic: "PyTorch tensors",
    runtime: "torch",
    story:
      "A probe controller ranks three candidate words. It gives scan a score of 2, orbit a score of 1 and wait a score of −1.",
    maths:
      "These raw scores are logits. They can be negative and do not have to add up to one. A tensor stores numeric values with a shape and a data type. This example has shape [3], a one-dimensional vector of three values.",
    code: "import torch\nlogits = torch.tensor([2.0, 1.0, -1.0], dtype=torch.float64)\nprint(logits.shape)\nprint(logits.dtype)",
    notes: [
      "Import the PyTorch library, which performs tensor operations.",
      "Make a one-dimensional tensor from a list. dtype selects 64-bit floats.",
      "Read shape to find the length of each dimension.",
      "Read dtype to see the kind of numbers the tensor stores.",
    ],
  },
  {
    title: "Use sigmoid for one binary event",
    topic: "Sigmoid probability",
    runtime: "python",
    story: "A separate sensor asks one question. Does the engine have a fault?",
    maths:
      "Sigmoid maps a raw score s to 1 / (1 + e⁻ˢ). A score of zero gives 0.5. Its complement gives the probability for the other outcome. Evaluating several independent sigmoid scores does not make them add to one.",
    code: "from math import exp\nscore = -2.0\nif score >= 0:\n    probability = 1 / (1 + exp(-score))\nelse:\n    small = exp(score)\n    probability = small / (1 + small)\nprint(probability)",
    notes: [
      "Import the exponential function.",
      "Choose a negative raw score.",
      "Use the nonnegative branch only when the score is at least zero.",
      "Negating a nonnegative score makes the exponential safe to evaluate.",
      "Use the equivalent expression below for negative scores.",
      "The exponential of this negative score is small.",
      "Divide by one plus that exponential. This avoids exponentiating a huge positive value.",
      "Display about 0.1192 for a score of −2.",
    ],
  },
  {
    title: "Share probability among alternatives",
    topic: "Stable softmax",
    runtime: "python",
    story:
      "The next position can contain exactly one word. All its candidates must share one total probability.",
    maths:
      "Subtract the largest score, calculate each exponential, then divide by the sum. For [2, 1, 0], shifting gives [0, −1, −2]. Adding or removing a common offset leaves softmax unchanged. Shifting keeps every exponential at most one.",
    code: "from math import exp\nlogits = [2, 1, 0]\nhigh = max(logits)\nweights = [exp(score - high) for score in logits]\ntotal = sum(weights)\nprobabilities = [weight / total for weight in weights]\nprint(probabilities)",
    notes: [
      "Import the exponential function.",
      "Keep one score per candidate in a list.",
      "max returns the largest score.",
      "The list comprehension builds one weight per score. It subtracts high before exponentiating.",
      "Add all weights once.",
      "Build one normalized value per weight. The sum is one apart from rounding.",
      "Display about 0.665, 0.245 and 0.090.",
    ],
  },
  {
    title: "Apply sigmoid and softmax in PyTorch",
    topic: "Tensor probability operations",
    runtime: "torch",
    story: "Use the same raw scores and compare two tensor operations on them.",
    maths:
      "Sigmoid works on each element alone. Softmax normalizes across a chosen dimension. Here dim=0 is the only dimension of the candidate vector, so its outputs sum to one.",
    code: "import torch\nlogits = torch.tensor([2.0, 1.0, 0.0], dtype=torch.float64)\nbinary = torch.sigmoid(logits)\nchoice = torch.softmax(logits, dim=0)\nprint(binary)\nprint(choice)",
    notes: [
      "Import PyTorch.",
      "Store the same candidate scores in a float tensor.",
      "Apply sigmoid separately to each score.",
      "Normalize over dimension zero, which contains all alternatives.",
      "The elementwise results are binary-event estimates.",
      "The three softmax results describe one choice from three candidates.",
    ],
  },
  {
    title: "Score the chosen target",
    topic: "Cross-entropy",
    runtime: "torch",
    story:
      "The correct next word was orbit. The predicted distribution assigns it a smaller probability than scan.",
    maths:
      "For one known target, cross-entropy is −ln of its predicted probability. Larger target probability gives smaller loss. Compute it from logits using a stable log-sum-exp operation. A display can round a tiny softmax probability to zero even when the logit-based loss is still finite.",
    code: "import torch\nlogits = torch.tensor([[2.0, 1.0, 0.0]], dtype=torch.float64)\ntarget = torch.tensor([1])\nloss = torch.nn.functional.cross_entropy(logits, target)\nprint(loss.item())",
    notes: [
      "Import PyTorch.",
      "An outer list gives one example row and three candidate columns.",
      "Index 1 identifies the second candidate, orbit. A target tensor holds integer indices.",
      "cross_entropy receives raw logits and target indices. Do not pass an already normalized probability vector.",
      "item returns the scalar number contained in the loss tensor.",
    ],
  },
  {
    title: "Change the sampling temperature",
    topic: "Sampling temperature",
    runtime: "torch",
    story:
      "A controller can make likely choices more dominant or spread weight across alternatives.",
    maths:
      "Divide every logit by a positive temperature T before softmax. T = 1 keeps the original scores. T below one sharpens unequal scores. T above one flattens them. A positive temperature preserves ranking and breaks no ties.",
    code: "import torch\nlogits = torch.tensor([2.0, 1.0, 0.0], dtype=torch.float64)\ntemperature = 2.0\nscaled = logits / temperature\nprint(torch.softmax(scaled, dim=0))",
    notes: [
      "Import PyTorch.",
      "Build the raw score vector.",
      "Choose a warmer temperature of two.",
      "Divide the tensor element by element by that number.",
      "Normalize the smaller score gaps. This changes the distribution, rather than training a model.",
    ],
  },
  {
    title: "Sample one next token",
    topic: "Next-token sampling",
    runtime: "torch",
    story:
      "After ‘The probe will’, the simulator chooses one following token. Sampling can choose an alternative other than the highest-ranked word.",
    maths:
      "Lay the candidate probabilities out as adjacent intervals from zero to one. A uniform draw selects the interval it lands in. A seed makes a sequence repeat within the same generator and implementation.",
    code: "import torch\nweights = torch.tensor([0.6, 0.3, 0.1], dtype=torch.float64)\ngenerator = torch.Generator().manual_seed(42)\nindex = torch.multinomial(weights, 1, generator=generator)\nprint(index.item())",
    notes: [
      "Import PyTorch.",
      "Supply one probability per candidate.",
      "Create and seed a dedicated generator.",
      "multinomial samples one index using those weights.",
      "Print the selected index. Browser replay uses a different generator, so an identical seed need not reproduce this index.",
    ],
  },
];
