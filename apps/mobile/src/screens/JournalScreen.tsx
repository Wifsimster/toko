import { useMemo, useState } from "react";
import type { JournalEntry, JournalTag } from "@focusflow/validators";
import { journalTagSchema } from "@focusflow/validators";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Pencil, Trash2 } from "lucide-react-native";

import { QUICK_JOURNAL_TAGS, journal as copy, journalTagLabels } from "../lib/copy";
import { formatFrEntryDate, todayISO } from "../lib/date";

import {
  useCreateJournalEntry,
  useDeleteJournalEntry,
  useJournal,
  useUpdateJournalEntry,
} from "../hooks/use-journal";
import { useActiveChild } from "../lib/active-child";
import {
  Button,
  Card,
  EmptyState,
  FilterChips,
  Loader,
  Screen,
  ScreenHeader,
  confirmDelete,
  fonts,
} from "../components/ui";
import { HistoryLimitNotice } from "../components/history-limit-notice";
import { Mo } from "../components/mo/mo";
import { radius, useTheme, type Palette } from "../lib/theme";
import type { JournalProps } from "../navigation/types";
import { backIfPushed } from "../navigation/tabs";

const ALL_TAGS = journalTagSchema.options;
const TAG_FILTERS = [
  { key: "all", label: "Toutes" },
  ...ALL_TAGS.map((t) => ({ key: t, label: journalTagLabels[t] ?? t })),
];

export function JournalScreen({ navigation, route }: JournalProps) {
  const active = useActiveChild().active;
  const childId = route.params?.childId ?? active?.id ?? "";
  const childName = route.params?.childName ?? active?.name ?? "";
  const { data: entries, isLoading } = useJournal(childId);
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);

  const createEntry = useCreateJournalEntry();
  const updateEntry = useUpdateJournalEntry();
  const deleteEntry = useDeleteJournalEntry();

  const [filterTag, setFilterTag] = useState<string>("all");
  const [composing, setComposing] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [text, setText] = useState("");
  const [tags, setTags] = useState<JournalTag[]>([]);
  const [quickText, setQuickText] = useState("");
  const [quickTags, setQuickTags] = useState<JournalTag[]>([]);

  const isEditing = !!editing;
  const pending = createEntry.isPending || updateEntry.isPending;

  const visible = (entries ?? []).filter(
    (e) => filterTag === "all" || e.tags.includes(filterTag as JournalTag),
  );

  function toggleTag(tag: JournalTag) {
    setTags((prev) => toggled(prev, tag));
  }

  function toggleQuickTag(tag: JournalTag) {
    setQuickTags((prev) => toggled(prev, tag));
  }

  function saveQuick() {
    const trimmed = quickText.trim();
    if (!trimmed) return;
    createEntry.mutate(
      { childId, date: todayISO(), text: trimmed, tags: quickTags },
      {
        onSuccess: () => {
          setQuickText("");
          setQuickTags([]);
          Alert.alert(copy.quickSaved);
        },
        onError: () => Alert.alert(copy.quickError),
      },
    );
  }

  function openFullComposer() {
    setText(quickText);
    setTags(quickTags);
    setQuickText("");
    setQuickTags([]);
    setComposing(true);
  }

  function closeComposer() {
    setText("");
    setTags([]);
    setEditing(null);
    setComposing(false);
  }

  function startEdit(entry: JournalEntry) {
    setEditing(entry);
    setText(entry.text);
    setTags(entry.tags);
    setComposing(true);
  }

  function submit() {
    if (isEditing && editing) {
      updateEntry.mutate(
        { id: editing.id, childId, text: text.trim(), tags },
        { onSuccess: closeComposer },
      );
    } else {
      createEntry.mutate(
        { childId, date: todayISO(), text: text.trim(), tags },
        { onSuccess: closeComposer },
      );
    }
  }

  return (
    <Screen scroll>
      <ScreenHeader title={copy.title} subtitle={copy.subtitle} onBack={backIfPushed(navigation)} />

      {!composing ? (
        <>
          <View style={styles.quickCard}>
            <View style={styles.quickHead}>
              <Text style={styles.quickTitle}>{copy.quickTitle(childName)}</Text>
              <Mo state="theme-emotions" size={QUICK_MO_SIZE} />
            </View>
            <TextInput
              style={styles.quickInput}
              placeholder={copy.quickPlaceholder}
              placeholderTextColor={c.muted}
              value={quickText}
              onChangeText={setQuickText}
              accessibilityLabel={copy.quickTitle(childName)}
              multiline
            />
            <View style={styles.tagRow}>
              {QUICK_JOURNAL_TAGS.map((tag) => {
                const on = quickTags.includes(tag);
                return (
                  <Pressable
                    key={tag}
                    style={[styles.quickTag, on && styles.tagOn]}
                    onPress={() => toggleQuickTag(tag)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                  >
                    <Text style={[styles.tagText, on && styles.tagTextOn]}>
                      {journalTagLabels[tag] ?? tag}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.quickFoot}>
              <Text style={styles.quickHint} importantForAccessibility="no" accessibilityElementsHidden>
                {copy.quickHint}
              </Text>
              <Button
                label={createEntry.isPending ? copy.saving : copy.quickSave}
                onPress={saveQuick}
                loading={createEntry.isPending}
                disabled={!quickText.trim()}
                size="sm"
              />
            </View>
          </View>
          <Pressable
            onPress={openFullComposer}
            style={styles.moreHit}
            accessibilityRole="button"
          >
            <Text style={styles.more}>{copy.moreOptions}</Text>
          </Pressable>
        </>
      ) : null}

      {composing ? (
        <Card>
          <Text style={styles.formTitle}>
            {isEditing ? "Modifier l'entrée" : copy.newEntry}
          </Text>
          <TextInput
            style={styles.input}
            placeholder={copy.notesPlaceholder}
            placeholderTextColor={c.muted}
            value={text}
            onChangeText={setText}
            accessibilityLabel={copy.notes}
            multiline
            autoFocus
          />
          <Text style={styles.fieldLabel}>{copy.tags}</Text>
          <View style={styles.tagRow}>
            {ALL_TAGS.map((tag) => {
              const on = tags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  style={[styles.tag, on && styles.tagOn]}
                  onPress={() => toggleTag(tag)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                >
                  <Text style={[styles.tagText, on && styles.tagTextOn]}>
                    {journalTagLabels[tag] ?? tag}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.composerActions}>
            <Pressable onPress={closeComposer} style={styles.cancelHit} accessibilityRole="button">
              <Text style={styles.cancel}>{copy.cancel}</Text>
            </Pressable>
            <Button
              label={
                pending
                  ? copy.saving
                  : isEditing
                    ? "Enregistrer"
                    : copy.addEntry
              }
              onPress={submit}
              loading={pending}
              disabled={!text.trim()}
              size="sm"
            />
          </View>
        </Card>
      ) : null}

      {!composing && (entries?.length ?? 0) > 0 ? (
        <FilterChips options={TAG_FILTERS} value={filterTag} onChange={setFilterTag} />
      ) : null}

      {isLoading ? (
        <Loader />
      ) : visible.length === 0 ? (
        composing || (entries?.length ?? 0) === 0 ? null : (
          <EmptyState title={copy.emptyFilter} />
        )
      ) : (
        visible.map((item) => (
          <Card key={item.id} style={item.tags.includes("victory") ? styles.victoryCard : undefined}>
            <View style={styles.cardHead}>
              <Text style={styles.cardDate}>{formatFrEntryDate(item.date)}</Text>
              <View style={styles.cardActions}>
                <Pressable
                  onPress={() => startEdit(item)}
                  style={styles.iconBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Modifier l'entrée"
                  hitSlop={8}
                >
                  <Pencil size={18} color={c.muted} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    confirmDelete(() =>
                      deleteEntry.mutate({ id: item.id, childId }),
                    )
                  }
                  style={styles.iconBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Supprimer l'entrée"
                  hitSlop={8}
                >
                  <Trash2 size={18} color={c.muted} />
                </Pressable>
              </View>
            </View>
            {item.text ? <Text style={styles.cardText}>{item.text}</Text> : null}
            {item.tags.length > 0 ? (
              <View style={styles.tagRow}>
                {item.tags.map((tag) => (
                  <View key={tag} style={styles.cardTag}>
                    <Text style={styles.cardTagText}>
                      {journalTagLabels[tag] ?? tag}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>
        ))
      )}

      {!composing && (entries?.length ?? 0) > 0 ? <HistoryLimitNotice /> : null}
    </Screen>
  );
}

const QUICK_MO_SIZE = 54;

function toggled(list: JournalTag[], tag: JournalTag): JournalTag[] {
  return list.includes(tag) ? list.filter((t) => t !== tag) : [...list, tag];
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    quickCard: {
      backgroundColor: c.surfaceMint,
      borderRadius: radius.xl,
      padding: 18,
      gap: 12,
    },
    quickHead: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
    quickTitle: {
      flex: 1,
      fontSize: 19,
      color: c.text,
      fontFamily: fonts.heading,
      letterSpacing: -0.4,
      paddingTop: 6,
    },
    quickInput: {
      minHeight: 76,
      borderRadius: radius.lg,
      padding: 12,
      fontSize: 15,
      textAlignVertical: "top",
      color: c.text,
      backgroundColor: c.card,
      fontFamily: fonts.body,
    },
    quickTag: {
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      paddingVertical: 6,
      minHeight: 44,
      justifyContent: "center",
    },
    quickFoot: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    quickHint: { flex: 1, fontSize: 20, color: c.muted, fontFamily: fonts.hand },
    moreHit: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
    more: { color: c.brandStrong, fontSize: 15, fontFamily: fonts.medium },
    victoryCard: { backgroundColor: c.surfaceHoney, borderColor: c.surfaceHoney },
    input: {
      minHeight: 90,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.md,
      padding: 12,
      fontSize: 15,
      textAlignVertical: "top",
      color: c.text,
      backgroundColor: c.bg,
      fontFamily: fonts.body,
    },
    formTitle: { fontSize: 16, fontFamily: fonts.semibold, color: c.text },
    fieldLabel: { fontSize: 13, fontFamily: fonts.semibold, color: c.muted },
    tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    tag: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      paddingVertical: 6,
      minHeight: 44,
      justifyContent: "center",
    },
    tagOn: { backgroundColor: c.primary, borderColor: c.primary },
    tagText: { fontSize: 13, color: c.muted, fontFamily: fonts.medium },
    tagTextOn: { color: c.onPrimary, fontFamily: fonts.semibold },
    composerActions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      alignItems: "center",
      gap: 16,
    },
    cancelHit: { minHeight: 44, minWidth: 44, justifyContent: "center" },
    cancel: { color: c.muted, fontFamily: fonts.medium },
    cardHead: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cardDate: {
      fontSize: 14,
      color: c.muted,
      fontFamily: fonts.semibold,
    },
    cardActions: { flexDirection: "row", alignItems: "center", marginTop: -10 },
    iconBtn: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    cardText: { fontSize: 15, color: c.text, fontFamily: fonts.body, lineHeight: 22 },
    cardTag: {
      backgroundColor: c.secondary,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    cardTagText: { fontSize: 12, color: c.muted, fontFamily: fonts.medium },
  });
