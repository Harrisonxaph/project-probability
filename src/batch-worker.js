import { coinBatch } from "./repetition-model.js";

self.onmessage = ({ data: { size, seed } }) => {
  try {
    const trial = coinBatch(size, seed);
    self.postMessage({ trial }, [trial.outcomes.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
