import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState, Vibration } from "react-native";

import { useRecordCompanion } from "../hooks/use-companions";
import { useCompleteStep } from "../hooks/use-routines";
import { pickCritter } from "./critters";
import { todayISO } from "./date";
import {
  TIMER_VIBRATION,
  didTimerAlarmRingLate,
  isTimerAlarmArmed,
  isTimerOnScreen,
  setTimerAlarm,
} from "./notifications";
import {
  finishRun,
  isLastStep,
  isRunning,
  pauseRun,
  resumeRun,
  runEndAt,
  runLeftSec,
  startFreeRun,
  startStepRun,
  type TimerRun,
  type TimerSequence,
} from "./timer-run";
import { loadTimerRun, saveTimerRun, syncTimerAlarm } from "./timer-store";

const TICK_MS = 250;
const CHIME_GRACE_MS = 2000;

type TimerApi = {
  ready: boolean;
  run: TimerRun | null;
  remainingSec: number;
  companionNew: boolean | undefined;
  rangLate: boolean;
  startFree: (durationSec: number, childId: string) => void;
  startStep: (sequence: TimerSequence, stepIndex: number) => void;
  pause: () => void;
  resume: () => void;
  clear: () => void;
};

const TimerContext = createContext<TimerApi | null>(null);

let chimePlayer: AudioPlayer | null = null;

function loadChime(): AudioPlayer {
  if (!chimePlayer) {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    chimePlayer = createAudioPlayer(require("../../assets/timer-done.wav"));
  }
  return chimePlayer;
}

function chime(): void {
  Vibration.vibrate(TIMER_VIBRATION);
  const player = loadChime();
  void player.seekTo(0).catch(() => undefined);
  player.play();
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [run, setRun] = useState<TimerRun | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [companionNew, setCompanionNew] = useState<boolean | undefined>(undefined);
  const [rangLate, setRangLate] = useState(false);
  const current = useRef<TimerRun | null>(null);

  const { mutate: completeStep } = useCompleteStep();
  const { mutate: recordCompanion } = useRecordCompanion(run?.childId ?? "");

  const commit = useCallback((next: TimerRun | null) => {
    current.current = next;
    setRun(next);
    setRemainingSec(next ? runLeftSec(next, Date.now()) : 0);
    saveTimerRun(next);
  }, []);

  const begin = useCallback(
    (next: TimerRun) => {
      setCompanionNew(undefined);
      setRangLate(false);
      commit(next);
      syncTimerAlarm(next);
      loadChime();
    },
    [commit],
  );

  useEffect(() => {
    let mounted = true;
    void loadTimerRun().then((saved) => {
      if (!mounted) return;
      if (saved && !current.current) {
        commit(saved);
        if ((runEndAt(saved) ?? 0) > Date.now()) syncTimerAlarm(saved);
      }
      setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [commit]);

  const finish = useCallback(
    (ended: TimerRun, endAt: number) => {
      const critter = isLastStep(ended) ? pickCritter() : null;
      commit(finishRun(ended, critter?.id ?? null, Date.now()));

      const watching = AppState.currentState === "active";
      const onScreen = watching && isTimerOnScreen();
      if (watching && Date.now() - endAt < CHIME_GRACE_MS && (onScreen || !isTimerAlarmArmed())) {
        chime();
      }
      void didTimerAlarmRingLate(endAt).then((late) => {
        if (late) setRangLate(true);
        if (onScreen) setTimerAlarm(null);
      });

      if (ended.sequence) {
        completeStep({
          childId: ended.sequence.childId,
          routineId: ended.sequence.routineId,
          stepId: ended.sequence.steps[ended.stepIndex]!.routineStepId,
          date: todayISO(new Date(endAt)),
        });
      }
      if (critter && ended.childId) {
        recordCompanion(
          { childId: ended.childId, animalId: critter.id },
          { onSuccess: (data) => setCompanionNew(!data.alreadyDiscovered) },
        );
      }
    },
    [commit, completeStep, recordCompanion],
  );

  const running = run !== null && isRunning(run);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const live = current.current;
      const endAt = live ? runEndAt(live) : null;
      if (!live || endAt === null) return;
      if (Date.now() >= endAt) finish(live, endAt);
      else setRemainingSec(runLeftSec(live, Date.now()));
    };
    tick();
    const id = setInterval(tick, TICK_MS);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") tick();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [running, finish]);

  const value = useMemo<TimerApi>(
    () => ({
      ready,
      run,
      remainingSec,
      companionNew,
      rangLate,
      startFree: (durationSec, childId) => begin(startFreeRun(durationSec, childId, Date.now())),
      startStep: (sequence, stepIndex) => begin(startStepRun(sequence, stepIndex, Date.now())),
      pause: () => {
        if (!current.current) return;
        commit(pauseRun(current.current, Date.now()));
        setTimerAlarm(null);
      },
      resume: () => {
        if (current.current) begin(resumeRun(current.current, Date.now()));
      },
      clear: () => {
        commit(null);
        setTimerAlarm(null);
      },
    }),
    [ready, run, remainingSec, companionNew, rangLate, begin, commit],
  );

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer(): TimerApi {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error("useTimer must be used within TimerProvider");
  return ctx;
}
