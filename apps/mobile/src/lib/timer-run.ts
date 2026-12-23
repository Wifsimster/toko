import { z } from "zod";

import { clockElapsed, resumeClock, startClock, stopClock } from "./pause";

const stepSchema = z.object({
  label: z.string(),
  emoji: z.string().optional(),
  durationSec: z.number().positive(),
  routineStepId: z.string(),
});

const sequenceSchema = z.object({
  routineId: z.string(),
  childId: z.string(),
  name: z.string(),
  steps: z.array(stepSchema).min(1),
});

const runSchema = z
  .object({
    durationSec: z.number().positive(),
    clock: z.object({ accumulatedMs: z.number().min(0), startedAt: z.number().nullable() }),
    savedAt: z.number(),
    done: z.boolean(),
    childId: z.string(),
    sequence: sequenceSchema.nullable(),
    stepIndex: z.number().int().min(0),
    critterId: z.string().nullable(),
  })
  .refine((run) => !run.sequence || run.stepIndex < run.sequence.steps.length);

export type TimerSequence = z.infer<typeof sequenceSchema>;
export type TimerRun = z.infer<typeof runSchema>;

const STALE_AFTER_MS = 2 * 60 * 60 * 1000;

export function startFreeRun(durationSec: number, childId: string, now: number): TimerRun {
  return {
    durationSec,
    clock: startClock(now),
    savedAt: now,
    done: false,
    childId,
    sequence: null,
    stepIndex: 0,
    critterId: null,
  };
}

export function startStepRun(sequence: TimerSequence, stepIndex: number, now: number): TimerRun {
  return {
    ...startFreeRun(sequence.steps[stepIndex]!.durationSec, sequence.childId, now),
    sequence,
    stepIndex,
  };
}

export function isRunning(run: TimerRun): boolean {
  return !run.done && run.clock.startedAt !== null;
}

export function isLastStep(run: TimerRun): boolean {
  return !run.sequence || run.stepIndex >= run.sequence.steps.length - 1;
}

export function runLeftMs(run: TimerRun, now: number): number {
  return run.done ? 0 : Math.max(0, run.durationSec * 1000 - clockElapsed(run.clock, now));
}

export function runLeftSec(run: TimerRun, now: number): number {
  return Math.ceil(runLeftMs(run, now) / 1000);
}

export function runEndAt(run: TimerRun): number | null {
  if (run.done || run.clock.startedAt === null) return null;
  return run.clock.startedAt + run.durationSec * 1000 - run.clock.accumulatedMs;
}

export function pauseRun(run: TimerRun, now: number): TimerRun {
  return { ...run, clock: stopClock(run.clock, now), savedAt: now };
}

export function resumeRun(run: TimerRun, now: number): TimerRun {
  return { ...run, clock: resumeClock(run.clock, now), savedAt: now };
}

export function finishRun(run: TimerRun, critterId: string | null, now: number): TimerRun {
  return { ...run, clock: stopClock(run.clock, now), savedAt: now, done: true, critterId };
}

export function restoreRun(raw: string | null, now: number): TimerRun | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const result = runSchema.safeParse(parsed);
  if (!result.success) return null;
  const since = runEndAt(result.data) ?? result.data.savedAt;
  return now - since > STALE_AFTER_MS ? null : result.data;
}
