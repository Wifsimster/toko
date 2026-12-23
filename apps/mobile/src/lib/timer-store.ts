import { setTimerAlarm } from "./notifications";
import { readSecure, removeSecure, writeSecure } from "./secure-persister";
import { isLastStep, restoreRun, runEndAt, type TimerRun } from "./timer-run";

const RUN_KEY = "toko.timer.run";

let writes: Promise<void> = Promise.resolve();

export async function loadTimerRun(): Promise<TimerRun | null> {
  return restoreRun(await readSecure(RUN_KEY), Date.now());
}

export function saveTimerRun(run: TimerRun | null): void {
  const over = !run || (run.done && isLastStep(run));
  writes = writes
    .then(() => (!over ? writeSecure(RUN_KEY, JSON.stringify(run)) : removeSecure(RUN_KEY)))
    .catch(() => undefined);
}

export function syncTimerAlarm(run: TimerRun | null): void {
  const endAt = run ? runEndAt(run) : null;
  if (!run || endAt === null) {
    setTimerAlarm(null);
    return;
  }
  setTimerAlarm({ endAt, kind: !run.sequence ? "free" : isLastStep(run) ? "routine" : "step" });
}

export function forgetTimer(): void {
  saveTimerRun(null);
  setTimerAlarm(null);
}
