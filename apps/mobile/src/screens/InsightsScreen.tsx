import * as WebBrowser from "expo-web-browser";
import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import {
  Card,
  EmptyState,
  ErrorNote,
  Loader,
  PrimaryButton,
  Screen,
  ScreenHeader,
  fonts,
} from "../components/ui";
import {
  PeriodSwitcher,
  type StatsPeriod,
} from "../components/period-switcher";
import { PremiumGate } from "../components/premium-gate";
import { TrendReadingCard } from "../components/trend-reading-card";
import { radius, useTheme, type Palette } from "../lib/theme";
import { useCorrelations, useInsights } from "../hooks/use-insights";
import { usePremium } from "../hooks/use-billing";
import { WEB_URL } from "../lib/config";
import { insights as copy } from "../lib/copy";
import { formatFrDecimal } from "../lib/number";
import { backIfPushed } from "../navigation/tabs";
import type { InsightsProps } from "../navigation/types";

const PERIOD_TITLE: Record<StatsPeriod, string> = {
  week: "Cette semaine",
  month: "Ce mois",
  quarter: "Ce trimestre",
};

function moodTrendLabel(trend: "up" | "down" | "stable" | null): string {
  if (trend === "up") return "En hausse";
  if (trend === "down") return "En baisse";
  if (trend === "stable") return "Stable";
  return "—";
}

function moodTrendColor(
  trend: "up" | "down" | "stable" | null,
  c: Palette,
): string {
  if (trend === "up") return c.successFg;
  if (trend === "down") return c.danger;
  return c.muted;
}

function StatRow({
  label,
  value,
  valueColor,
  styles,
}: {
  label: string;
  value: string;
  valueColor?: string;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </View>
  );
}

function ConsistencyBar({
  score,
  c,
  styles,
}: {
  score: number;
  c: Palette;
  styles: ReturnType<typeof makeStyles>;
}) {
  const width = `${Math.min(100, Math.max(0, score))}%` as `${number}%`;
  return (
    <View style={styles.consistencyWrap}>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width, backgroundColor: c.brand }]} />
      </View>
      <Text style={[styles.consistencyPct, { color: c.brandStrong }]}>{score} %</Text>
    </View>
  );
}

function MoodGrid({
  symptoms,
  c,
  styles,
}: {
  symptoms: Array<{ date: string; mood: number }>;
  c: Palette;
  styles: ReturnType<typeof makeStyles>;
}) {
  const points = symptoms.slice(-7);
  if (points.length === 0) return null;
  return (
    <View style={styles.moodGrid}>
      {points.map((s) => {
        const col =
          s.mood >= 7 ? c.success : s.mood >= 4 ? c.alertFg : c.danger;
        return (
          <View key={s.date} style={styles.moodCell}>
            <View style={[styles.moodDot, { backgroundColor: col }]} />
            <Text style={styles.moodScore}>{s.mood}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function InsightsScreen({ navigation, route }: InsightsProps) {
  const { childId, childName } = route.params;
  const [period, setPeriod] = useState<StatsPeriod>("week");
  const { isPremium, isLoading: billingLoading } = usePremium();
  const stats = useInsights(childId, period);
  const correlations = useCorrelations(childId, { enabled: isPremium });
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);

  const isLoading = stats.isLoading;
  const isError = stats.isError;
  const data = stats.data;

  return (
    <Screen scroll>
      <ScreenHeader
        title={copy.title}
        subtitle={childName ? copy.subtitle(childName) : undefined}
        onBack={backIfPushed(navigation)}
      />

      {!billingLoading && isPremium ? <TrendReadingCard childId={childId} /> : null}

      <PeriodSwitcher
        value={period}
        onChange={setPeriod}
        isPremium={isPremium}
        onLocked={() =>
          Alert.alert(
            "Réservé au plan Famille",
            "Les périodes Mois et Trimestre font partie du plan Famille, qui se gère depuis votre espace Tokō sur le site web.",
          )
        }
      />

      {isLoading ? (
        <Loader />
      ) : isError ? (
        <>
          <ErrorNote message="Impossible de charger les données. Vérifiez votre connexion." />
          <PrimaryButton
            label="Voir le détail sur le site"
            onPress={() =>
              WebBrowser.openBrowserAsync(`${WEB_URL}/insights`)
            }
          />
        </>
      ) : !data ? (
        <EmptyState
          title="Aucune donnée"
          body="Les statistiques apparaîtront après quelques jours d'observations."
        />
      ) : (
        <>
          <Card>
            <Text style={styles.sectionTitle}>{PERIOD_TITLE[period]}</Text>
            <StatRow
              label="Observations enregistrées"
              value={String(data.symptoms.length)}
              styles={styles}
            />
            {data.daysSinceLastEntry !== null ? (
              <StatRow
                label="Dernier enregistrement"
                value={
                  data.daysSinceLastEntry === 0
                    ? "Aujourd'hui"
                    : data.daysSinceLastEntry === 1
                    ? "Hier"
                    : `Il y a ${data.daysSinceLastEntry} jours`
                }
                styles={styles}
              />
            ) : null}
            <StatRow
              label="Étoiles Barkley (7 jours)"
              value={
                data.weeklyStars > 0
                  ? `${data.weeklyStars} étoile${data.weeklyStars > 1 ? "s" : ""}`
                  : "—"
              }
              valueColor={data.weeklyStars > 0 ? c.successFg : undefined}
              styles={styles}
            />
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Humeur</Text>
            {data.latestMood !== null ? (
              <StatRow
                label="Dernière humeur"
                value={`${data.latestMood} / 10`}
                valueColor={
                  data.latestMood >= 7
                    ? c.successFg
                    : data.latestMood <= 3
                    ? c.danger
                    : c.muted
                }
                styles={styles}
              />
            ) : null}
            <StatRow
              label="Tendance"
              value={moodTrendLabel(data.moodTrend)}
              valueColor={moodTrendColor(data.moodTrend, c)}
              styles={styles}
            />
            {data.symptoms.length > 0 ? (
              <>
                <Text style={styles.miniLabel}>7 derniers points d'humeur</Text>
                <MoodGrid symptoms={data.symptoms} c={c} styles={styles} />
              </>
            ) : null}
          </Card>

          {data.consistencyScore !== null ? (
            <Card>
              <Text style={styles.sectionTitle}>Régularité</Text>
              <Text style={styles.helpText}>
                Combine la couverture des jours et la stabilité des scores.
              </Text>
              <ConsistencyBar score={data.consistencyScore} c={c} styles={styles} />
            </Card>
          ) : null}

          <PremiumGate
            previewTitle="Comportement & bien-être"
            previewBody="Découvrez quels comportements du programme Barkley améliorent le plus l'humeur et l'attention de votre enfant."
          >
            {!correlations.isLoading && correlations.data ? (
              <Card>
                <Text style={styles.sectionTitle}>Comportement & bien-être</Text>
                {correlations.data.insufficientData ? (
                  <Text style={styles.helpText}>
                    Pas encore assez de données (min. 10 observations + comportements Barkley actifs sur 4 semaines).
                  </Text>
                ) : (
                  <>
                    <Text style={styles.helpText}>
                      Quand{" "}
                      <Text style={styles.bold}>
                        {correlations.data.insight.behaviorName}
                      </Text>{" "}
                      est complété, {correlations.data.insight.dimensionLabel} s'améliore
                      de{" "}
                      <Text style={[styles.bold, { color: c.successFg }]}>
                        +{formatFrDecimal(correlations.data.insight.delta)}
                      </Text>{" "}
                      pts en moyenne.
                    </Text>
                    <View
                      style={styles.correlRow}
                      accessible
                      accessibilityLabel={`Avec : ${formatFrDecimal(correlations.data.insight.onValue)}. Sans : ${formatFrDecimal(correlations.data.insight.offValue)}.`}
                    >
                      <View style={styles.correlBlock}>
                        <Text style={styles.correlNum}>
                          {formatFrDecimal(correlations.data.insight.onValue)}
                        </Text>
                        <Text style={styles.correlLeg}>Avec</Text>
                      </View>
                      <Text style={styles.correlArrow}>→</Text>
                      <View style={styles.correlBlock}>
                        <Text style={styles.correlNum}>
                          {formatFrDecimal(correlations.data.insight.offValue)}
                        </Text>
                        <Text style={styles.correlLeg}>Sans</Text>
                      </View>
                    </View>
                  </>
                )}
              </Card>
            ) : null}
          </PremiumGate>

          <PrimaryButton
            label="Voir les graphiques sur le site"
            onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/insights`)}
          />

          <View style={styles.disclaimer}>
            <Text style={styles.disclaimerText}>{copy.disclaimer}</Text>
            <Pressable
              onPress={() => navigation.navigate("Report", { childId, childName })}
              style={styles.reportLink}
              accessibilityRole="link"
            >
              <Text style={styles.reportLinkText}>{copy.report}</Text>
            </Pressable>
          </View>
        </>
      )}
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    disclaimer: { gap: 2, marginTop: 4 },
    disclaimerText: {
      fontSize: 13,
      fontFamily: fonts.body,
      color: c.muted,
      lineHeight: 18,
    },
    reportLink: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
    reportLinkText: {
      fontSize: 14,
      fontFamily: fonts.semibold,
      color: c.brandStrong,
      textDecorationLine: "underline",
    },
    sectionTitle: {
      fontSize: 16,
      fontFamily: fonts.bold,
      color: c.text,
    },
    helpText: {
      fontSize: 13,
      fontFamily: fonts.body,
      color: c.muted,
      lineHeight: 18,
    },
    bold: {
      fontFamily: fonts.bold,
    },
    miniLabel: {
      fontSize: 12,
      fontFamily: fonts.body,
      color: c.muted,
      marginTop: 4,
    },
    statRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 2,
    },
    statLabel: {
      fontSize: 14,
      fontFamily: fonts.body,
      color: c.muted,
      flex: 1,
    },
    statValue: {
      fontSize: 14,
      fontFamily: fonts.semibold,
      color: c.text,
    },
    consistencyWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 4,
    },
    barTrack: {
      flex: 1,
      height: 10,
      backgroundColor: c.border,
      borderRadius: radius.pill,
      overflow: "hidden",
    },
    barFill: {
      height: 10,
      borderRadius: radius.pill,
    },
    consistencyPct: {
      fontSize: 14,
      fontFamily: fonts.bold,
      width: 44,
      textAlign: "right",
    },
    moodGrid: {
      flexDirection: "row",
      gap: 6,
      marginTop: 4,
      flexWrap: "wrap",
    },
    moodCell: {
      alignItems: "center",
      gap: 2,
    },
    moodDot: {
      width: 10,
      height: 10,
      borderRadius: radius.pill,
    },
    moodScore: {
      fontSize: 11,
      color: c.muted,
      fontFamily: fonts.semibold,
    },
    correlRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
      marginTop: 8,
    },
    correlBlock: {
      alignItems: "center",
      gap: 2,
    },
    correlNum: {
      fontSize: 22,
      fontFamily: fonts.bold,
      color: c.text,
    },
    correlLeg: {
      fontSize: 12,
      fontFamily: fonts.body,
      color: c.muted,
    },
    correlArrow: {
      fontSize: 22,
      fontFamily: fonts.body,
      color: c.muted,
    },
  });
