import * as WebBrowser from "expo-web-browser";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Check } from "lucide-react-native";

import {
  CalloutCard,
  Card,
  ErrorNote,
  Loader,
  PrimaryButton,
  Screen,
  ScreenHeader,
  fonts,
} from "../components/ui";
import { radius, useTheme, type Palette } from "../lib/theme";
import { useSendReportEmail, type ReportPeriod } from "../hooks/use-report";
import { useInsights } from "../hooks/use-insights";
import { useJournal } from "../hooks/use-journal";
import { usePremium } from "../hooks/use-billing";
import { SYMPTOM_DIMENSIONS } from "../lib/copy";
import { WEB_URL } from "../lib/config";
import { formatFrDecimal } from "../lib/number";
import { label } from "../navigation/nav-model";
import { backIfPushed } from "../navigation/tabs";
import type { ReportProps } from "../navigation/types";

const PERIOD_DAYS: Record<ReportPeriod, number> = {
  week: 7,
  month: 30,
  quarter: 90,
};

function sinceISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return Math.round((nums.reduce((s, n) => s + n, 0) / nums.length) * 10) / 10;
}

const PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: "week", label: "7 jours" },
  { value: "month", label: "30 jours" },
  { value: "quarter", label: "3 mois" },
];

function Kpi({
  value,
  label,
  styles,
}: {
  value: string;
  label: string;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View style={styles.kpi}>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

export function ReportScreen({ navigation, route }: ReportProps) {
  const { childId, childName } = route.params;
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);

  const [period, setPeriod] = useState<ReportPeriod>("quarter");
  const [email, setEmail] = useState("");
  const [questions, setQuestions] = useState("");
  const [sent, setSent] = useState(false);

  const sendEmail = useSendReportEmail();
  const insights = useInsights(childId, period);
  const journal = useJournal(childId);
  const { isPremium } = usePremium();

  const symptoms = insights.data?.symptoms ?? [];
  const obsCount = symptoms.length;
  const averages = SYMPTOM_DIMENSIONS.map((d) => ({
    label: d.label,
    value: avg(symptoms.map((s) => s[d.key as keyof typeof s] as number)),
  }));
  const since = sinceISO(PERIOD_DAYS[period]);
  const periodEntries = (journal.data ?? []).filter((e) => e.date >= since);
  const crisisCount = periodEntries.filter((e) => e.tags.includes("crisis")).length;
  const victoryCount = periodEntries.filter((e) => e.tags.includes("victory")).length;

  function handleSend() {
    const trimmed = email.trim();
    if (!trimmed) return;
    sendEmail.mutate(
      {
        childId,
        recipientEmail: trimmed,
        period,
        questions: questions.trim() || undefined,
      },
      {
        onSuccess: () => {
          setSent(true);
          setEmail("");
        },
      },
    );
  }

  function handleOpenWeb() {
    WebBrowser.openBrowserAsync(`${WEB_URL}/rapport`);
  }

  return (
    <Screen scroll>
      <ScreenHeader
        title={label("nav.report")}
        subtitle={childName}
        onBack={backIfPushed(navigation)}
      />

      <Card>
        <Text style={styles.infoTitle}>À quoi ça sert ?</Text>
        <Text style={styles.infoBody}>
          Le carnet rassemble les données de suivi de {childName} — symptômes,
          journal, traitements, programme Barkley — dans un rapport lisible par
          un médecin ou un spécialiste.
        </Text>
      </Card>

      <Card>
        <Text style={styles.sectionLabel}>Période du rapport</Text>
        <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel="Période du rapport">
          {PERIODS.map((p) => {
            const on = p.value === period;
            return (
              <Pressable
                key={p.value}
                onPress={() => setPeriod(p.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[styles.pill, on && styles.pillOn]}
              >
                <Text style={[styles.pillText, on && styles.pillTextOn]}>
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionLabel}>Aperçu</Text>
        {insights.isLoading ? (
          <Loader />
        ) : (
          <>
            <View style={styles.kpiRow}>
              <Kpi value={String(obsCount)} label="observations" styles={styles} />
              <Kpi value={String(crisisCount)} label="crises" styles={styles} />
              <Kpi value={String(victoryCount)} label="victoires" styles={styles} />
            </View>
            {averages.some((a) => a.value !== null) ? (
              <View style={styles.avgBlock}>
                <Text style={styles.avgTitle}>Moyennes (sur 10)</Text>
                {averages.map((a) => (
                  <View key={a.label} style={styles.avgRow}>
                    <Text style={styles.avgLabel}>{a.label}</Text>
                    <Text style={styles.avgValue}>
                      {a.value !== null ? formatFrDecimal(a.value) : "—"}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.hint}>
                Pas encore d'observations sur cette période.
              </Text>
            )}
          </>
        )}
      </Card>

      {!isPremium ? (
        <CalloutCard variant="tip" label="Plan Famille">
          <Text style={styles.infoBody}>
            L'envoi du carnet par e-mail est réservé au plan Famille, qui se
            gère depuis votre espace Tokō sur le site web.
          </Text>
        </CalloutCard>
      ) : null}

      <Card>
        <Text style={styles.sectionLabel}>Recevoir par e-mail</Text>
        <Text style={styles.hint}>
          Entrez l'adresse e-mail du destinataire (médecin, orthophoniste,
          vous-même…). Le rapport sera envoyé depuis Tokō.
        </Text>

        {sent ? (
          <View style={[styles.successBox, styles.successRow]}>
            <Check size={18} color={c.successFg} strokeWidth={3} />
            <Text style={[styles.successText, styles.flex1]}>
              Rapport envoyé ! Vérifiez la boîte e-mail.
            </Text>
          </View>
        ) : (
          <>
            <TextInput
              style={styles.input}
              placeholder="adresse@exemple.fr"
              accessibilityLabel="Adresse e-mail du destinataire"
              placeholderTextColor={c.muted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TextInput
              style={[styles.input, styles.questionsInput]}
              placeholder="Questions pour le médecin (optionnel)"
              accessibilityLabel="Questions pour le médecin, optionnel"
              placeholderTextColor={c.muted}
              value={questions}
              onChangeText={setQuestions}
              multiline
            />
            {sendEmail.isError ? (
              <ErrorNote
                message={
                  sendEmail.error instanceof Error &&
                  sendEmail.error.message.includes("PLAN_REQUIRED")
                    ? "Cette fonctionnalité est réservée au plan Famille. Ouvrez le rapport sur le site pour y accéder."
                    : "L'envoi a échoué. Réessayez ou ouvrez le rapport sur le site."
                }
              />
            ) : null}
            <PrimaryButton
              label="Recevoir le rapport par e-mail"
              onPress={handleSend}
              loading={sendEmail.isPending}
              disabled={!email.trim()}
            />
          </>
        )}
      </Card>

      <Card style={styles.webCard}>
        <Text style={styles.webCardTitle}>Ouvrir sur le site Tokō</Text>
        <Text style={styles.hint}>
          Consultez, personnalisez et téléchargez le rapport directement depuis
          votre navigateur.
        </Text>
        <Pressable onPress={handleOpenWeb} style={styles.webButton} accessibilityRole="link">
          <Text style={styles.webButtonText}>Ouvrir le rapport sur le site ›</Text>
        </Pressable>
      </Card>

      {sendEmail.isPending ? <Loader /> : null}
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    infoTitle: {
      fontSize: 16,
      fontFamily: fonts.semibold,
      color: c.text,
    },
    infoBody: {
      fontSize: 14,
      fontFamily: fonts.body,
      color: c.muted,
      lineHeight: 21,
    },
    sectionLabel: {
      fontSize: 15,
      fontFamily: fonts.semibold,
      color: c.text,
    },
    kpiRow: { flexDirection: "row", marginVertical: 4 },
    kpi: { flex: 1, alignItems: "center" },
    kpiValue: { fontSize: 24, color: c.brandStrong, fontFamily: fonts.bold },
    kpiLabel: { fontSize: 11, color: c.muted, fontFamily: fonts.body, marginTop: 2 },
    avgBlock: { gap: 4, marginTop: 8 },
    avgTitle: { fontSize: 13, color: c.muted, fontFamily: fonts.semibold },
    avgRow: { flexDirection: "row", justifyContent: "space-between" },
    avgLabel: { fontSize: 14, color: c.muted, fontFamily: fonts.body },
    avgValue: { fontSize: 14, color: c.text, fontFamily: fonts.semibold },
    questionsInput: { minHeight: 72, textAlignVertical: "top", marginTop: 8 },
    hint: {
      fontSize: 13,
      fontFamily: fonts.body,
      color: c.muted,
      lineHeight: 19,
    },
    pills: {
      flexDirection: "row",
      gap: 8,
    },
    pill: {
      minHeight: 44,
      justifyContent: "center",
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: c.border,
    },
    pillOn: {
      backgroundColor: c.primary,
      borderColor: c.primary,
    },
    pillText: {
      color: c.muted,
      fontFamily: fonts.medium,
      fontSize: 14,
    },
    pillTextOn: {
      color: c.onPrimary,
      fontFamily: fonts.semibold,
    },
    input: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.md,
      padding: 12,
      fontSize: 16,
      fontFamily: fonts.body,
      color: c.text,
      backgroundColor: c.card,
    },
    successRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    flex1: { flex: 1 },
    successBox: {
      backgroundColor: c.successSurface,
      borderWidth: 1,
      borderColor: c.successBorder,
      borderRadius: radius.md,
      padding: 14,
    },
    successText: {
      color: c.successFg,
      fontSize: 15,
      fontFamily: fonts.medium,
      textAlign: "center",
    },
    webCard: {
      borderColor: c.brand,
      borderWidth: 1.5,
    },
    webCardTitle: {
      fontSize: 16,
      fontFamily: fonts.semibold,
      color: c.brandStrong,
    },
    webButton: {
      minHeight: 44,
      justifyContent: "center",
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: c.brand,
      alignItems: "center",
    },
    webButtonText: {
      color: c.brandStrong,
      fontSize: 15,
      fontFamily: fonts.semibold,
    },
  });
