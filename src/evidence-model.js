export const engineTotal = 10000;
export const rateScale = 1000;
export const engineDefaults = Object.freeze({
  prevalence: 10,
  sensitivity: 950,
  falsePositive: 50,
});

function checkRate(rate) {
  if (!Number.isInteger(rate) || rate < 0 || rate > rateScale)
    throw new RangeError(
      "Enter each rate from 0 to 100%, with at most one decimal place.",
    );
}

export function parseRate(text) {
  if (!/^\d{1,3}(?:\.\d)?$/.test(text))
    throw new RangeError(
      "Enter each rate from 0 to 100%, with at most one decimal place.",
    );
  const rate = Math.round(Number(text) * 10);
  checkRate(rate);
  return rate;
}

export function engineCohort({ prevalence, sensitivity, falsePositive }) {
  [prevalence, sensitivity, falsePositive].forEach(checkRate);
  // Cohort entries are integer thousandths of an engine until display.
  const fault = engineTotal * prevalence;
  const healthy = engineTotal * (rateScale - prevalence);
  const trueWarnings = (fault * sensitivity) / rateScale;
  const falseWarnings = (healthy * falsePositive) / rateScale;
  const missed = fault - trueWarnings;
  const clear = healthy - falseWarnings;
  return {
    fault,
    healthy,
    trueWarnings,
    falseWarnings,
    missed,
    clear,
    warnings: trueWarnings + falseWarnings,
    quiet: missed + clear,
  };
}

export function initialBelief(prevalence) {
  checkRate(prevalence);
  return { fault: BigInt(prevalence), healthy: BigInt(rateScale - prevalence) };
}

function checkBelief({ fault, healthy }) {
  if (
    typeof fault !== "bigint" ||
    typeof healthy !== "bigint" ||
    fault < 0n ||
    healthy < 0n ||
    fault + healthy === 0n
  )
    throw new RangeError("Start from a valid belief.");
}

export function sensorUpdate(before, { sensitivity, falsePositive }, warning) {
  checkBelief(before);
  [sensitivity, falsePositive].forEach(checkRate);
  if (typeof warning !== "boolean")
    throw new RangeError("Choose a warning or no warning.");
  const faultRate = warning ? sensitivity : rateScale - sensitivity;
  const healthyRate = warning ? falsePositive : rateScale - falsePositive;
  const weighted = {
    fault: before.fault * BigInt(faultRate),
    healthy: before.healthy * BigInt(healthyRate),
  };
  return {
    before,
    faultRate,
    healthyRate,
    weighted,
    evidenceNumerator: weighted.fault + weighted.healthy,
    evidenceDenominator: (before.fault + before.healthy) * BigInt(rateScale),
    posterior: weighted.fault + weighted.healthy === 0n ? null : weighted,
  };
}

export function percentage(numerator, denominator) {
  if (denominator === 0n) return "undefined";
  const places = (numerator * 10000n + denominator / 2n) / denominator;
  const rounded = (numerator * 10000n) % denominator !== 0n;
  return `${rounded ? "≈ " : ""}${places / 100n}.${String(places % 100n).padStart(2, "0")}%`;
}

export function faultShare({ fault, healthy }) {
  return percentage(fault, fault + healthy);
}

// Convert only for bar width. All belief and evidence arithmetic stays integral.
export function barShare(numerator, denominator) {
  return denominator ? Number((numerator * 10000n) / denominator) / 100 : 0;
}
