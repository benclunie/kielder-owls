/* Kielder classroom model. The public API uses unrounded expected owl pairs
   per 100 km² and voles per hectare of accessible grassy hunting habitat. */
(() => {
  "use strict";

  const cycle = [
    { phase: "Low", spring: 48.5, autumn: 78.7 },
    { phase: "Increasing", spring: 125.6, autumn: 154.2 },
    { phase: "Decreasing", spring: 145.5, autumn: 48.6 }
  ];
  const budget = 4;
  const turnCount = 12;
  const refugeBonus = 25;
  const territoryCapacity = 34;
  const goals = Object.freeze({ territories: 33, pairYears: 150 });

  function turnAt(index) {
    if (index === turnCount) return null;
    const year = Math.floor(index / 2) + 1;
    const season = index % 2 === 0 ? "spring" : "autumn";
    const phase = cycle[(year - 1) % cycle.length];
    return { index, year, season, phase: phase.phase, baseVoles: phase[season] };
  }

  function playSeason(turn, before, protect) {
    const voleDensity = turn.baseVoles + (protect ? refugeBonus : 0);
    const after = { ...before, credits: before.credits - Number(protect) };
    const event = {
      ...turn, protected: protect, voleDensity, before, after,
      breedingPairs: null, nextTerritories: null, juvenileSurvival: null
    };
    if (turn.season === "spring") {
      // Published breeding response, evaluated at a winter NAO index of zero.
      const breedingProbability = 1 / (1 + Math.exp(7.777 - 1.983 * Math.log(voleDensity)));
      event.breedingPairs = before.territories * breedingProbability;
      after.breedingPairs = event.breedingPairs;
      after.pairYears += event.breedingPairs;
    } else {
      // Illustrative survival, brood size and recruitment rules from the tutorial.
      event.juvenileSurvival = Math.max(0.08, Math.min(0.30, 0.10 + 0.002 * (voleDensity - 50)));
      const adultSurvivors = 0.83 * before.territories;
      const femaleRecruits = 1.2 * before.breedingPairs * event.juvenileSurvival;
      event.nextTerritories = Math.min(territoryCapacity, adultSurvivors + femaleRecruits);
      after.territories = event.nextTerritories;
    }
    return event;
  }

  /**
   * Replay alternating spring/autumn decisions, starting in spring of year one.
   * A true decision spends a credit and a false decision passes. Changes take
   * effect in order. Autumn's new territory count belongs to the following
   * spring; breedingPairs on a state always refers to the latest resolved spring.
   */
  function simulate(actions = []) {
    if (!Array.isArray(actions)) throw new TypeError("Decisions must be an array.");
    if (actions.length > turnCount) throw new RangeError("The game lasts twelve seasons.");

    const initial = { territories: 30, breedingPairs: null, pairYears: 0, credits: budget };
    const events = [];
    let current = initial;
    for (const protect of actions) {
      if (typeof protect !== "boolean") throw new TypeError("Each decision must be true or false.");
      if (protect && current.credits === 0) throw new RangeError("All four habitat credits have been spent.");
      const event = playSeason(turnAt(events.length), current, protect);
      events.push(event);
      current = event.after;
    }
    const next = turnAt(events.length);
    return { initial, current, next, events, finished: next === null };
  }

  /** Get the unmanaged comparison after exactly the same number of seasons. */
  function baseline(length = turnCount) {
    if (!Number.isInteger(length) || length < 0 || length > turnCount) {
      throw new RangeError("Choose a baseline length between zero and twelve seasons.");
    }
    return simulate(Array(length).fill(false));
  }

  globalThis.OwlModel = Object.freeze({ simulate, baseline, goals, budget, turnCount, refugeBonus });
})();
