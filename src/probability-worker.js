import { compareCoin } from "./probability-model.js";

self.onmessage = ({ data: { seed, last } }) => {
  try {
    self.postMessage({ samples: compareCoin(seed, last) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
