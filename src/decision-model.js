export const missionDefaults = Object.freeze({
  storm: 25,
  clearFuel: 2,
  stormFuel: 10,
  steadyFuel: 5,
  fuelLimit: 6,
  riskLimit: 25,
});

export function evaluateMission(settings) {
  const { storm, clearFuel, stormFuel, steadyFuel, fuelLimit, riskLimit } =
    settings;
  if (
    ![storm, clearFuel, stormFuel, steadyFuel, fuelLimit, riskLimit].every(
      (value) => Number.isInteger(value) && value >= 0 && value <= 100,
    )
  )
    throw new RangeError("Use whole numbers between 0 and 100.");

  function route(name, outcomes) {
    const expectedHundredths = outcomes.reduce(
      (sum, { chance, cost }) => sum + chance * cost,
      0,
    );
    const risk = outcomes.reduce(
      (sum, { chance, cost }) => sum + (cost > fuelLimit ? chance : 0),
      0,
    );
    return {
      name,
      outcomes,
      expectedHundredths,
      risk,
      eligible: risk <= riskLimit,
    };
  }

  const routes = [
    route("Direct route", [
      { label: "Clear", chance: 100 - storm, cost: clearFuel },
      { label: "Storm", chance: storm, cost: stormFuel },
    ]),
    route("Sheltered route", [
      { label: "Any weather", chance: 100, cost: steadyFuel },
    ]),
  ];
  const eligible = routes.filter((choice) => choice.eligible);
  const minimum = Math.min(
    ...eligible.map((choice) => choice.expectedHundredths),
  );
  return {
    routes,
    preferred: eligible
      .filter((choice) => choice.expectedHundredths === minimum)
      .map((choice) => choice.name),
  };
}
