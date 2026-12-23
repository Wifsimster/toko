import { useMemo, useState } from "react";
import type { Routine, RoutineStep } from "@focusflow/validators";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check, Pencil, Play, Plus } from "lucide-react-native";

import {
  Button,
  Card,
  EmptyState,
  HeaderAction,
  Loader,
  MenuRow,
  Screen,
  ScreenHeader,
  SectionLabel,
  fonts,
} from "../components/ui";
import { radius, useTheme, type Palette } from "../lib/theme";
import { routines as copy, TIME_OF_DAY_LABELS } from "../lib/copy";
import { todayISO } from "../lib/date";
import {
  useCompleteStep,
  useRoutineCompletions,
  useRoutines,
  useUncompleteStep,
} from "../hooks/use-routines";
import { useActiveChild } from "../lib/active-child";
import { SLOT_TIME_OF_DAY } from "../lib/companion-slots";
import { CompanionReminderToggle } from "../components/companion-reminder-toggle";
import { DailyMoTip } from "../components/mo/mo-tip";
import type { RoutinesProps } from "../navigation/types";
import { ItemIcon } from "../components/item-icon";
import { iconFor } from "../lib/icon-for";
import { backIfPushed } from "../navigation/tabs";
import { RoutineNowCard } from "../components/routine-now-card";
import { pickRoutineNow } from "../lib/routine-now";

function mondayBasedDow(): number {
  return (new Date().getDay() + 6) % 7;
}

export function RoutinesScreen({ navigation, route }: RoutinesProps) {
  const active = useActiveChild().active;
  const childId = route.params?.childId ?? active?.id ?? "";
  const childName = route.params?.childName ?? active?.name ?? "";
  const today = todayISO();
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);

  const goAdd = () =>
    navigation.navigate("AddRoutine", { childId, childName });
  const goEdit = (routineId: string) =>
    navigation.navigate("EditRoutine", { childId, childName, routineId });

  const routinesQuery = useRoutines(childId);
  const completionsQuery = useRoutineCompletions(childId, today);
  const completeStep = useCompleteStep();
  const uncompleteStep = useUncompleteStep();

  const slot = route.params?.slot;
  const allowedTimes = slot ? SLOT_TIME_OF_DAY[slot] : null;
  const allRoutines = (routinesQuery.data ?? []).filter(
    (r) => !allowedTimes || allowedTimes.has(r.timeOfDay),
  );

  const dow = mondayBasedDow();
  const todays = allRoutines.filter(
    (r) => r.active && (r.daysOfWeek.length === 0 || r.daysOfWeek.includes(dow)),
  );
  const doneStepIds = new Set(
    (completionsQuery.data ?? []).map((c) => c.stepId),
  );

  const [hour] = useState(() => new Date().getHours());
  const routineNow = pickRoutineNow(todays, doneStepIds, hour);

  const todayIds = new Set(todays.map((r) => r.id));
  const others = allRoutines.filter((r) => !todayIds.has(r.id));

  function otherMeta(r: Routine): string {
    const stepLabel = `${r.steps.length} ${r.steps.length > 1 ? "étapes" : "étape"}`;
    const base = [TIME_OF_DAY_LABELS[r.timeOfDay] ?? "", stepLabel]
      .filter(Boolean)
      .join(" · ");
    return r.active ? base : `${copy.inactive} · ${base}`;
  }

  function launchTimer(routine: Routine) {
    const timed = [...routine.steps]
      .sort((a, b) => a.position - b.position)
      .filter((s) => (s.durationMinutes ?? 0) > 0 && !doneStepIds.has(s.id));
    navigation.navigate("Timer", {
      sequence: {
        routineId: routine.id,
        childId,
        name: routine.name,
        steps: timed.map((s) => ({
          label: s.label,
          emoji: s.emoji ?? undefined,
          durationSec: (s.durationMinutes ?? 0) * 60,
          routineStepId: s.id,
        })),
      },
    });
  }

  function toggle(routine: Routine, step: RoutineStep) {
    const vars = { childId, routineId: routine.id, stepId: step.id, date: today };
    if (doneStepIds.has(step.id)) uncompleteStep.mutate(vars);
    else completeStep.mutate(vars);
  }

  return (
    <Screen scroll>
      <ScreenHeader
        title={copy.title}
        subtitle={childName}
        onBack={backIfPushed(navigation)}
        right={
          childId ? (
            <HeaderAction label="+ Ajouter" accessibilityLabel={copy.add} onPress={goAdd} />
          ) : undefined
        }
      />
      <Text style={styles.intro}>{copy.subtitle}</Text>
      {slot ? <CompanionReminderToggle slot={slot} /> : null}
      {routineNow ? (
        <RoutineNowCard
          routine={routineNow}
          childName={childName}
          completedStepIds={doneStepIds}
          onLaunch={() => launchTimer(routineNow)}
        />
      ) : null}
      <SectionLabel>{copy.today}</SectionLabel>

      {routinesQuery.isLoading ? (
        <Loader />
      ) : todays.length === 0 ? (
        <EmptyState
          mo={allRoutines.length === 0 ? "enquete-dessous" : "calme"}
          title={copy.noneToday}
          body={copy.authorHint}
        />
      ) : (
        todays.map((routine) => {
          const steps = [...routine.steps].sort((a, b) => a.position - b.position);
          const doneCount = steps.filter((s) => doneStepIds.has(s.id)).length;
          const allDone = steps.length > 0 && doneCount === steps.length;
          const timed = steps.filter(
            (s) => (s.durationMinutes ?? 0) > 0 && !doneStepIds.has(s.id),
          );
          return (
            <Card key={routine.id}>
              <View style={styles.head}>
                <View style={styles.nameRow}>
                  <ItemIcon
                    spec={iconFor({ label: routine.name, emoji: routine.emoji, kind: "routine" })}
                    size={28}
                  />
                  <Text style={styles.name}>{routine.name}</Text>
                </View>
                <View style={styles.headRight}>
                  <Text style={styles.progress}>
                    {doneCount}/{steps.length}
                  </Text>
                  <Pressable
                    onPress={() => goEdit(routine.id)}
                    style={styles.editBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Modifier la routine ${routine.name}`}
                    hitSlop={8}
                  >
                    <Pencil size={18} color={c.muted} />
                  </Pressable>
                </View>
              </View>
              {allDone ? <Text style={styles.allDone}>{copy.allDone}</Text> : null}

              {steps.map((step) => {
                const done = doneStepIds.has(step.id);
                return (
                  <Pressable
                    key={step.id}
                    style={styles.step}
                    onPress={() => toggle(routine, step)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done }}
                  >
                    <View style={[styles.checkbox, done && styles.checkboxOn]}>
                      {done ? <Check size={16} color={c.successFg} strokeWidth={3} /> : null}
                    </View>
                    <ItemIcon spec={iconFor({ label: step.label, emoji: step.emoji, kind: "step" })} size={24} />
                    <Text style={[styles.stepLabel, done && styles.stepLabelDone]}>
                      {step.label}
                    </Text>
                    {step.durationMinutes ? (
                      <Text style={styles.duration}>
                        {step.durationMinutes} {copy.minutes}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}

              {timed.length > 0 ? (
                <Button
                  label={copy.launchTimer}
                  icon={<Play size={18} color={c.onPrimary} fill={c.onPrimary} />}
                  size="sm"
                  onPress={() => launchTimer(routine)}
                />
              ) : null}
            </Card>
          );
        })
      )}

      {!routinesQuery.isLoading && others.length > 0 ? (
        <>
          <SectionLabel>{copy.others}</SectionLabel>
          {others.map((r) => (
            <MenuRow
              key={r.id}
              icon={
                <ItemIcon
                  spec={iconFor({ label: r.name, emoji: r.emoji, kind: "routine" })}
                  size={32}
                  fallback={r.name}
                />
              }
              label={r.name}
              hint={otherMeta(r)}
              onPress={() => goEdit(r.id)}
            />
          ))}
        </>
      ) : null}

      {!routinesQuery.isLoading && childId ? (
        <Button
          label={copy.add}
          variant={routineNow ? "secondary" : "primary"}
          icon={<Plus size={18} color={routineNow ? c.text : c.onPrimary} />}
          onPress={goAdd}
        />
      ) : null}

      {!routinesQuery.isLoading && todays.length > 0 ? <DailyMoTip context="routines" /> : null}
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    intro: { fontSize: 15, color: c.text, fontFamily: fonts.medium, lineHeight: 21 },
    headRight: { flexDirection: "row", alignItems: "center", gap: 6 },
    editBtn: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
      marginRight: -8,
    },
    head: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
    name: { fontSize: 17, color: c.text, fontFamily: fonts.semibold, flexShrink: 1 },
    progress: { fontSize: 14, color: c.muted, fontFamily: fonts.medium },
    allDone: { color: c.successFg, fontFamily: fonts.medium },
    step: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 8,
      minHeight: 44,
    },
    checkbox: {
      width: 26,
      height: 26,
      borderRadius: radius.sm,
      borderWidth: 1.5,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    checkboxOn: {
      backgroundColor: c.successSurface,
      borderColor: c.successBorder,
    },
    stepLabel: { flex: 1, fontSize: 15, color: c.text, fontFamily: fonts.body },
    stepLabelDone: { color: c.muted, textDecorationLine: "line-through" },
    duration: { fontSize: 13, color: c.muted, fontFamily: fonts.medium },
  });
