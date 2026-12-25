# Sampling
CPython 3.12 random uses Mersenne Twister. For each seed 0 through 1023, seed separately before choice on two labels and before randint on inclusive endpoints 1 and 6. reference.py executes the displayed source and checks stdout. Regenerate with python3 reference.py > src/records.json and review changes.

A browser Math.random draw chooses a recording index unless fixed. This samples a finite bank, not an ideal continuous source. Its empirical label mix can differ from ideal slot shares. Replaying a seed resets the generator. Equal outcomes need not imply identical seeds. Custom lists use floor(Math.random() times length) with browser-defined pseudorandomness and cannot be reseeded. Replay retains the label. Do not use either source for security. Workshop uses independent Python Random instances. Never promise agreement across runtimes.

No live observations, batch estimates or trained predictions in M1. Use full precision until formatting. Reject empty labels and invalid counts. M2 adds trial batches.
