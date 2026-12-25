# Four passes
1. Count the equally likely slots that would satisfy a request.
2. One face on a six-sided die shows six. One out of six is about 16.67 percent.
3. P(A) means the chance that event A occurs. For equally likely slots, P(A) = matching slots / all slots. The slash means division. Multiply the share by 100 for percent.
4. In Python, `probability = 1 / 6` stores a float. Display about 0.1667 while retaining the computed value.

Use a labelled meter. Change the count from none to all. Duplicate labels count by slot. Unequal weights break this shortcut. A zero denominator is undefined. An observed proportion is a measurement of trials, not the assumed probability.

## Comparing shares
Label the fair-coin model as theoretical and the measured fraction as empirical. Use prefixes of one continuous simulation at 1, 10, 100, 1,000, 10,000 and 100,000 flips. Compare both shares at each checkpoint. Seed 42 gives 50 Heads after 100 flips and 513 Heads after 1,000 flips. The second estimate is farther from 50%. Use this to distinguish the long-run law of large numbers for independent identically distributed trials from a promise of steady improvement. A simulated sequence illustrates the distinction.
