import { comparePolicies } from "./rescue-model.js";
self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: comparePolicies(data.settings, data.trials) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
