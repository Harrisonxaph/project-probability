import { sampleTokens } from "./neural-model.js";
self.onmessage = ({ data }) => {
  try {
    const result = sampleTokens(data);
    self.postMessage({ result }, [result.sampled.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
