import { simulation } from "./condition-model.js";

self.onmessage = ({ data }) => {
  try {
    const result = simulation(
      data.red,
      data.blue,
      data.replace,
      data.seed,
      data.size,
    );
    self.postMessage({ result }, [result.outcomes.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
