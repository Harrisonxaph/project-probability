import { simulateJourneys } from "./monte-model.js";

self.onmessage = ({ data }) => {
  try {
    const result = simulateJourneys(data);
    self.postMessage({ result }, [result.detours.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
