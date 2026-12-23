import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { ChevronRight, Pause, PawPrint, Play, RotateCcw } from "lucide-react-native";

import { Button, Screen, ScreenHeader, fonts } from "../components/ui";
import { DurationWheel, wheelSizeFor } from "../components/duration-wheel";
import { HatchingEgg } from "../components/hatching-egg";
import { MoSays } from "../components/mo/mo-says";
import { Picto } from "../components/mo/companion";
import { TimerDial } from "../components/timer-dial";
import { mo, timer as copy } from "../lib/copy";
import { radius, useTheme, type Palette } from "../lib/theme";
import { useActiveChild } from "../lib/active-child";
import { useLastTimerDuration } from "../lib/last-timer-duration";
import { critterById } from "../lib/critters";
import { openExactAlarmSettings, setTimerOnScreen } from "../lib/notifications";
import { useTimer } from "../lib/timer-provider";
import { isLastStep, isRunning } from "../lib/timer-run";
import { pictoForStep } from "../lib/icon-for";
import type { TimerProps } from "../navigation/types";
import { backIfPushed } from "../navigation/tabs";

const QUICK_MINUTES = [2, 5, 10] as const;
const ALMOST_DONE_SEC = 10;

const DIAL_MAX = 340;
const DIAL_MIN = 150;
const CENTER_RATIO = 0.44;
const DESCRIPTION_MIN_H = 700;
const MO_MIN_H = 540;
const MO_SIZE = 56;

function fmt(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function TimerScreen({ navigation, route }: TimerProps) {
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const window = useWindowDimensions();

  const timer = useTimer();
  const asked = route.params?.sequence;
  const run =
    asked && timer.run?.sequence?.routineId !== asked.routineId ? null : timer.run;

  const seq = run ? run.sequence : asked;
  const stepIndex = run?.stepIndex ?? 0;
  const seqStep = seq?.steps[stepIndex];

  const activeChild = useActiveChild().active;
  const childId = run?.childId ?? seq?.childId ?? activeChild?.id ?? "";
  const childName = activeChild?.name ?? "";

  const lastDuration = useLastTimerDuration();
  const [wheelSec, setWheelSec] = useState<number | null>(null);
  const chosenSec = wheelSec ?? lastDuration.initial ?? 0;
  const wheelReady = timer.ready && lastDuration.initial !== undefined;

  const durationSec = run?.durationSec ?? seqStep?.durationSec ?? chosenSec;
  const remainingSec = run ? timer.remainingSec : durationSec;
  const running = run !== null && isRunning(run);
  const isFinished = run?.done ?? false;
  const finished = !!seq && !!run && run.done && isLastStep(run);
  const revealed = run?.critterId ? critterById(run.critterId) : undefined;
  const revealNew = timer.companionNew;

  useFocusEffect(
    useCallback(() => {
      setTimerOnScreen(true);
      return () => setTimerOnScreen(false);
    }, []),
  );

  const finishedRef = useRef(false);
  const clearTimer = useRef(timer.clear);
  useEffect(() => {
    finishedRef.current = finished;
    clearTimer.current = timer.clear;
  }, [finished, timer.clear]);
  useEffect(
    () => () => {
      if (finishedRef.current) clearTimer.current();
    },
    [],
  );

  const [columnH, setColumnH] = useState(0);
  const [slot, setSlot] = useState({ w: 0, h: 0 });
  const onColumnLayout = (e: LayoutChangeEvent) => setColumnH(Math.round(e.nativeEvent.layout.height));
  const onSlotLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSlot({ w: Math.floor(width), h: Math.floor(height) });
  };
  const measured = columnH > 0;
  const showDescription = !seq && measured && columnH >= DESCRIPTION_MIN_H;
  const showMo = measured && columnH >= MO_MIN_H;
  const dialSize = Math.max(
    DIAL_MIN,
    Math.min(DIAL_MAX, window.width - 40, slot.w || DIAL_MAX, slot.h || DIAL_MAX),
  );
  const wheelSize = wheelSizeFor(slot.h);

  const setup = !seq && !run;
  const almostDone = running && remainingSec > 0 && remainingSec <= ALMOST_DONE_SEC;
  const progress = durationSec > 0 ? remainingSec / durationSec : 0;
  const stepCompleted = !!seq && isFinished;

  function start() {
    if (durationSec <= 0) return;
    if (seq) {
      timer.startStep(seq, stepIndex);
      return;
    }
    setWheelSec(durationSec);
    lastDuration.remember(durationSec);
    timer.startFree(durationSec, childId);
  }

  function toggleRun() {
    if (running) timer.pause();
    else if (run && !run.done) timer.resume();
    else start();
  }

  function quitSequence() {
    if (run) timer.clear();
    backIfPushed(navigation)?.();
  }

  const arcColor = isFinished ? c.success : almostDone ? c.danger : c.brand;
  const stepPicto = seqStep ? pictoForStep(seqStep.label, seqStep.emoji) : undefined;

  const goCollection = () =>
    navigation.navigate("CompanionCollection", { childId, childName });

  if (seq && finished) {
    return (
      <Screen fit>
        <ScreenHeader title={seq.name} onBack={backIfPushed(navigation)} />
        <View style={styles.finishWrap}>
          <Text style={styles.finishTitle}>{copy.sequenceFinished}</Text>
          {revealed ? (
            <>
              <View style={styles.finishScene}>
                <MoSays state="bravo" size={96} text={mo.bravo} moSide="below" />
                <HatchingEgg progress={0} wobbling={false} hatched={revealed.id} hatchedLabel={revealed.name} size={160} />
              </View>
              <Text style={styles.revealName}>
                {revealNew === false ? copy.companionAgain : copy.companionNew} {revealed.name}
              </Text>
              <Button label={copy.viewCollection} onPress={goCollection} />
            </>
          ) : (
            <MoSays state="bravo" size={112} text={mo.bravo} moSide="below" />
          )}
          {timer.rangLate ? <LateAlarm styles={styles} /> : null}
          <Button label={copy.quitSequence} variant="secondary" onPress={quitSequence} />
        </View>
      </Screen>
    );
  }

  const statusText = isFinished
    ? seq
      ? copy.stepDone
      : revealed
        ? copy.companionHatched(revealed.name, revealNew)
        : copy.finished
    : almostDone
      ? copy.almostDone
      : running
        ? copy.running
        : run
          ? copy.paused
          : copy.ready;

  const centerSize = Math.round(dialSize * CENTER_RATIO);

  const collectionLink = childId && !seq ? (
    <Pressable
      onPress={goCollection}
      style={styles.collectionHit}
      accessibilityRole="button"
      accessibilityLabel={copy.viewCollection}
    >
      <PawPrint size={18} color={c.brandStrong} />
      <Text style={styles.collectionText}>{copy.collectionShort}</Text>
    </Pressable>
  ) : undefined;

  return (
    <Screen fit dense>
      <View style={styles.column} onLayout={onColumnLayout}>
        <ScreenHeader
          kicker={seq ? copy.sequenceKicker(seq.name, stepIndex + 1, seq.steps.length) : undefined}
          title={seq ? seqStep?.label ?? seq.name : copy.title}
          onBack={backIfPushed(navigation)}
          right={collectionLink}
        />
        {showDescription ? <Text style={styles.subtitle}>{copy.subtitle}</Text> : null}

        <View style={styles.slot} onLayout={onSlotLayout}>
          {!measured ? null : setup ? (
            wheelReady ? (
              <DurationWheel value={durationSec} onChange={setWheelSec} size={wheelSize} />
            ) : null
          ) : (
            <TimerDial size={dialSize} progress={progress} color={arcColor}>
              {seq && stepPicto ? <Picto name={stepPicto} size={centerSize} /> : null}
              {!seq ? (
                <HatchingEgg
                  progress={progress}
                  wobbling={running && almostDone}
                  hatched={revealed?.id ?? null}
                  hatchedLabel={revealed?.name}
                  eggLabel={copy.eggLabel}
                  size={centerSize}
                />
              ) : null}
            </TimerDial>
          )}
        </View>

        <View style={styles.block}>
          {setup ? (
            <>
              <View style={styles.presets} accessibilityRole="radiogroup" accessibilityLabel={copy.durationLabel}>
                {QUICK_MINUTES.map((m) => {
                  const sec = m * 60;
                  const on = durationSec === sec;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => setWheelSec(sec)}
                      style={[styles.segment, on && styles.segmentOn]}
                      accessibilityRole="radio"
                      accessibilityLabel={copy.presetLabel(m)}
                      accessibilityState={{ checked: on }}
                    >
                      <Text style={[styles.segmentText, on && styles.segmentTextOn]} maxFontSizeMultiplier={1.4}>
                        {m}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.unit} importantForAccessibility="no" accessibilityElementsHidden>
                {copy.unitMinutes}
              </Text>
              <Text style={styles.status}>{durationSec > 0 ? copy.ready : copy.chooseDuration}</Text>
            </>
          ) : (
            <>
              <Text
                style={styles.time}
                maxFontSizeMultiplier={1.2}
                accessibilityLabel={copy.spokenTime(remainingSec)}
              >
                {fmt(remainingSec)}
              </Text>
              <Text style={styles.status} numberOfLines={1}>
                {statusText}
              </Text>
            </>
          )}
        </View>

        {isFinished && timer.rangLate ? (
          <LateAlarm styles={styles} />
        ) : showMo ? (
          seq ? (
            <MoSays state="guide" size={MO_SIZE} text={mo.justThisOne} moSide="left" compact />
          ) : revealed ? (
            <MoSays state="bravo" size={MO_SIZE} text={mo.bravo} moSide="right" compact />
          ) : (
            <MoSays state="veille" size={MO_SIZE} text={mo.waitTogether} moSide="right" compact breathe />
          )
        ) : null}

        <View style={styles.controls}>
          {seq ? (
            <Button
              label={copy.quitSequence}
              variant="secondary"
              onPress={quitSequence}
              style={styles.controlHalf}
            />
          ) : !setup ? (
            <Button
              label={copy.reset}
              variant="secondary"
              icon={<RotateCcw size={18} color={c.text} />}
              onPress={timer.clear}
              style={styles.controlHalf}
            />
          ) : null}
          {stepCompleted && seq ? (
            <Button
              label={copy.nextStep}
              icon={<ChevronRight size={18} color={c.onPrimary} />}
              onPress={() => timer.startStep(seq, stepIndex + 1)}
              style={styles.controlHalf}
            />
          ) : (
            <Button
              label={
                running
                  ? copy.pause
                  : isFinished && !seq
                    ? copy.restart
                    : run
                      ? copy.resume
                      : copy.start
              }
              icon={
                running ? (
                  <Pause size={20} color={c.onPrimary} fill={c.onPrimary} />
                ) : (
                  <Play size={20} color={c.onPrimary} fill={c.onPrimary} />
                )
              }
              onPress={toggleRun}
              disabled={durationSec <= 0}
              style={styles.controlHalf}
            />
          )}
        </View>
      </View>
    </Screen>
  );
}

function LateAlarm({ styles }: { styles: ReturnType<typeof makeStyles> }) {
  return (
    <View style={styles.late}>
      <Text style={styles.lateText}>{copy.rangLate}</Text>
      <Pressable onPress={openExactAlarmSettings} style={styles.lateHit} accessibilityRole="button">
        <Text style={styles.lateLink}>{copy.allowExact}</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    column: { flexGrow: 1, gap: 12 },
    subtitle: { fontSize: 14, color: c.muted, fontFamily: fonts.body, lineHeight: 20, marginTop: -4 },
    slot: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      minHeight: DIAL_MIN,
      alignItems: "center",
      justifyContent: "center",
    },
    block: { height: 96, alignItems: "center", justifyContent: "center", gap: 4 },
    presets: {
      flexDirection: "row",
      width: "100%",
      maxWidth: 320,
      padding: 4,
      borderRadius: radius.pill,
      backgroundColor: c.mutedSurface,
    },
    segment: {
      flex: 1,
      minHeight: 44,
      borderRadius: radius.pill,
      alignItems: "center",
      justifyContent: "center",
    },
    segmentOn: { backgroundColor: c.primary },
    segmentText: { color: c.muted, fontFamily: fonts.semibold, fontSize: 16, fontVariant: ["tabular-nums"] },
    segmentTextOn: { color: c.onPrimary },
    unit: { fontSize: 12, lineHeight: 16, color: c.muted, fontFamily: fonts.body },
    time: { fontSize: 48, lineHeight: 56, color: c.text, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
    status: { fontSize: 14, color: c.muted, fontFamily: fonts.medium, textAlign: "center" },
    late: { alignItems: "center" },
    lateText: { fontSize: 14, lineHeight: 20, color: c.muted, fontFamily: fonts.body, textAlign: "center" },
    lateHit: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
    lateLink: { fontSize: 14, color: c.brandStrong, fontFamily: fonts.semibold },
    controls: { flexDirection: "row", gap: 10 },
    controlHalf: { flex: 1, paddingHorizontal: 12 },
    collectionHit: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: 44,
      paddingLeft: 8,
    },
    collectionText: { color: c.brandStrong, fontFamily: fonts.semibold, fontSize: 14 },
    finishWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
    finishScene: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 4 },
    finishTitle: { fontSize: 24, color: c.text, fontFamily: fonts.heading, letterSpacing: -0.6, textAlign: "center" },
    revealName: { fontSize: 16, color: c.text, fontFamily: fonts.semibold, textAlign: "center" },
  });
