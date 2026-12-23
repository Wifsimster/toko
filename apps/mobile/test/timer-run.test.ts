import { describe, expect, it } from "vitest";
import {
  finishRun,
  isLastStep,
  isRunning,
  pauseRun,
  restoreRun,
  resumeRun,
  runEndAt,
  runLeftSec,
  startFreeRun,
  startStepRun,
  type TimerSequence,
} from "../src/lib/timer-run";

const MIN = 60_000;
const sequence: TimerSequence = {
  routineId: "r1",
  childId: "c1",
  name: "Le soir",
  steps: [
    { label: "Pyjama", durationSec: 300, routineStepId: "s1" },
    { label: "Dents", durationSec: 120, routineStepId: "s2" },
  ],
};

describe("minuteur : le temps vient de l'horloge", () => {
  it("rattrape le temps passé hors de l'écran", () => {
    const run = startFreeRun(600, "c1", 0);
    expect(runLeftSec(run, 0)).toBe(600);
    expect(runLeftSec(run, 7 * MIN)).toBe(180);
    expect(runLeftSec(run, 30 * MIN)).toBe(0);
    expect(runEndAt(run)).toBe(10 * MIN);
  });

  it("arrondit à la seconde supérieure", () => {
    const run = startFreeRun(120, "c1", 0);
    expect(runLeftSec(run, 1)).toBe(120);
    expect(runLeftSec(run, 119_001)).toBe(1);
  });

  it("ne compte pas la pause et repousse la fin", () => {
    let run = startFreeRun(600, "c1", 0);
    run = pauseRun(run, 4 * MIN);
    expect(isRunning(run)).toBe(false);
    expect(runEndAt(run)).toBeNull();
    expect(runLeftSec(run, 60 * MIN)).toBe(360);
    run = resumeRun(run, 60 * MIN);
    expect(isRunning(run)).toBe(true);
    expect(runEndAt(run)).toBe(66 * MIN);
  });

  it("n'a plus de fin prévue une fois terminé", () => {
    const run = finishRun(startFreeRun(60, "c1", 0), "fox", MIN);
    expect(run.done).toBe(true);
    expect(runLeftSec(run, MIN)).toBe(0);
    expect(runEndAt(run)).toBeNull();
  });

  it("suit les étapes d'une routine", () => {
    const first = startStepRun(sequence, 0, 0);
    expect(first.durationSec).toBe(300);
    expect(isLastStep(first)).toBe(false);
    const last = startStepRun(sequence, 1, 0);
    expect(last.durationSec).toBe(120);
    expect(isLastStep(last)).toBe(true);
    expect(isLastStep(startFreeRun(60, "c1", 0))).toBe(true);
  });
});

describe("minuteur : reprise après fermeture de l'app", () => {
  it("retrouve une routine en cours", () => {
    const run = startStepRun(sequence, 1, 0);
    expect(restoreRun(JSON.stringify(run), MIN)).toEqual(run);
  });

  it("retrouve un minuteur terminé pendant l'absence", () => {
    const run = startFreeRun(600, "c1", 0);
    const restored = restoreRun(JSON.stringify(run), 20 * MIN);
    expect(restored && runLeftSec(restored, 20 * MIN)).toBe(0);
  });

  it("oublie un minuteur d'un autre moment de la journée", () => {
    const run = startFreeRun(600, "c1", 0);
    expect(restoreRun(JSON.stringify(run), 131 * MIN)).toBeNull();
    const paused = pauseRun(run, MIN);
    expect(restoreRun(JSON.stringify(paused), 60 * MIN)).toEqual(paused);
    expect(restoreRun(JSON.stringify(paused), 122 * MIN)).toBeNull();
  });

  it("ignore un contenu illisible", () => {
    expect(restoreRun(null, 0)).toBeNull();
    expect(restoreRun("{", 0)).toBeNull();
    expect(restoreRun(JSON.stringify({ durationSec: 60 }), 0)).toBeNull();
    expect(restoreRun(JSON.stringify({ ...startStepRun(sequence, 1, 0), stepIndex: 5 }), 0)).toBeNull();
  });
});
