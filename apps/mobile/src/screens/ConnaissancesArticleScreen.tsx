import { Fragment, useEffect, useState, useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check, X } from "lucide-react-native";

import { Card, EmptyState, Screen, ScreenHeader, fonts } from "../components/ui";
import { ArticleScene } from "../components/mo/article-scene";
import { radius, useTheme, type Palette } from "../lib/theme";
import type { Block } from "../lib/knowledge";
import {
  ARTICLE_META,
  knowledgeArticles,
  relatedArticles,
} from "../lib/knowledge";
import { sectionIndexes } from "../lib/article-scenes";
import { useReadArticles } from "../lib/reading";
import { formatFrDate } from "../lib/date";
import type { ConnaissancesArticleProps } from "../navigation/types";

function BlockView({ block }: { block: Block }) {
  const c = useTheme();
  const styles = stylesFor(c);
  switch (block.type) {
    case "h2":
      return <Text style={styles.h2}>{block.text}</Text>;
    case "h3":
      return <Text style={styles.h3}>{block.text}</Text>;
    case "p":
      return <Text style={styles.p}>{block.text}</Text>;
    case "quote":
      return (
        <View style={styles.quote}>
          <Text style={styles.quoteText}>{block.text}</Text>
        </View>
      );
    case "ul":
      return (
        <View style={styles.list}>
          {block.items.map((it, i) => (
            <View key={i} style={styles.li}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.liText}>{it}</Text>
            </View>
          ))}
        </View>
      );
    case "ol":
      return (
        <View style={styles.list}>
          {block.items.map((it, i) => (
            <View key={i} style={styles.li}>
              <Text style={styles.bulletNum}>{i + 1}.</Text>
              <Text style={styles.liText}>{it}</Text>
            </View>
          ))}
        </View>
      );
    case "takeaways":
      return (
        <Card style={styles.takeaways}>
          <Text style={styles.takeawaysTitle}>{block.title}</Text>
          {block.items.map((it, i) => (
            <View key={i} style={styles.li}>
              <Check size={18} color={c.successFg} strokeWidth={3} style={styles.mark} />
              <Text style={styles.liText}>{it}</Text>
            </View>
          ))}
        </Card>
      );
    case "stats":
      return (
        <View style={styles.stats}>
          {block.items.map((s, i) => (
            <View key={i} style={styles.statBox}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      );
    case "comparison":
      return (
        <View style={styles.compRow}>
          <View style={[styles.compCol, styles.compHelps]}>
            <Text style={styles.compTitleHelps}>{block.helpsTitle}</Text>
            {block.helps.map((it, i) => (
              <View key={i} style={styles.li}>
                <Check size={16} color={c.successFg} strokeWidth={3} style={styles.markSm} />
                <Text style={[styles.compItem, styles.flex1]}>{it}</Text>
              </View>
            ))}
          </View>
          <View style={[styles.compCol, styles.compHurts]}>
            <Text style={styles.compTitleHurts}>{block.hurtsTitle}</Text>
            {block.hurts.map((it, i) => (
              <View key={i} style={styles.li}>
                <X size={16} color={c.danger} strokeWidth={3} style={styles.markSm} />
                <Text style={[styles.compItem, styles.flex1]}>{it}</Text>
              </View>
            ))}
          </View>
        </View>
      );
    case "callout":
      return (
        <View
          style={[
            styles.callout,
            block.variant === "encouragement"
              ? styles.calloutWarm
              : styles.calloutPhone,
          ]}
        >
          {block.title || block.variant === "phone" ? (
            <Text style={styles.calloutTitle}>
              {block.title ?? "Ce que vous pouvez dire"}
            </Text>
          ) : null}
          <Text style={styles.calloutText}>{block.text}</Text>
        </View>
      );
    default:
      return null;
  }
}

export function ConnaissancesArticleScreen({
  navigation,
  route,
}: ConnaissancesArticleProps) {
  const c = useTheme();
  const styles = stylesFor(c);
  const { slug, title } = route.params;
  const article = knowledgeArticles.find((a) => a.slug === slug);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const { markRead } = useReadArticles();
  const related = relatedArticles(slug);
  const reviewedAt = ARTICLE_META[slug]?.lastReviewedAt;
  const scenes = useMemo(() => (article ? sectionIndexes(article.body) : []), [article]);
  const found = article !== undefined;

  useEffect(() => {
    if (found) markRead(slug);
  }, [found, markRead, slug]);

  function openRelated(s: string, t: string) {
    navigation.push("ConnaissancesArticle", { slug: s, title: t });
  }

  if (!article) {
    return (
      <Screen>
        <ScreenHeader title={title} onBack={() => navigation.goBack()} />
        <EmptyState title="Article introuvable" />
      </Screen>
    );
  }

  return (
    <Screen scroll scrollToTop>
      <ScreenHeader
        title={article.title}
        subtitle={`${article.readTime} de lecture`}
        onBack={() => navigation.goBack()}
      />
      <Text style={styles.excerpt}>{article.excerpt}</Text>
      {reviewedAt ? (
        <View style={styles.reviewedRow}>
          <Check size={14} color={c.successFg} strokeWidth={3} />
          <Text style={styles.reviewed}>Revu le {formatFrDate(reviewedAt)}</Text>
        </View>
      ) : null}

      {article.body.map((b, i) =>
        scenes[i] === null ? (
          <BlockView key={i} block={b} />
        ) : (
          <Fragment key={i}>
            <BlockView block={b} />
            <ArticleScene slug={article.slug} index={scenes[i]} />
          </Fragment>
        ),
      )}

      {article.faq.length > 0 ? (
        <View style={styles.faqWrap}>
          <Text style={styles.h2}>Questions fréquentes</Text>
          {article.faq.map((f, i) => (
            <Pressable
              key={i}
              onPress={() => setOpenFaq(openFaq === i ? null : i)}
              accessibilityRole="button"
              accessibilityState={{ expanded: openFaq === i }}
            >
              <Card style={styles.faqCard}>
                <View style={styles.faqHead}>
                  <Text style={styles.faqQ}>{f.q}</Text>
                  <Text style={styles.faqChevron}>{openFaq === i ? "−" : "+"}</Text>
                </View>
                {openFaq === i ? <Text style={styles.faqA}>{f.a}</Text> : null}
              </Card>
            </Pressable>
          ))}
        </View>
      ) : null}

      {related.length > 0 ? (
        <View style={styles.relatedWrap}>
          <Text style={styles.h2}>À lire ensuite</Text>
          {related.map((r) => (
            <Pressable
              key={r.slug}
              onPress={() => openRelated(r.slug, r.title)}
              accessibilityRole="button"
            >
              <Card style={styles.relatedCard}>
                <Text style={styles.relatedTitle}>{r.title}</Text>
                <Text style={styles.relatedMeta}>{r.readTime} de lecture ›</Text>
              </Card>
            </Pressable>
          ))}
        </View>
      ) : null}

      <Text style={styles.disclaimer}>
        Cet article est informatif et ne remplace pas l'avis d'un professionnel
        de santé.
      </Text>
    </Screen>
  );
}

const styleCache = new WeakMap<Palette, ReturnType<typeof makeStyles>>();

function stylesFor(c: Palette) {
  let styles = styleCache.get(c);
  if (!styles) {
    styles = makeStyles(c);
    styleCache.set(c, styles);
  }
  return styles;
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    excerpt: {
      fontSize: 16,
      fontFamily: fonts.italic,
      color: c.muted,
      lineHeight: 24,
    },
    reviewedRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: -4 },
    reviewed: { fontSize: 12, color: c.successFg, fontFamily: fonts.medium },
    relatedWrap: { gap: 10, marginTop: 12 },
    relatedCard: { gap: 2 },
    relatedTitle: { fontSize: 15, color: c.text, fontFamily: fonts.semibold },
    relatedMeta: { fontSize: 13, color: c.brandStrong, fontFamily: fonts.medium },
    h2: { fontSize: 20, fontFamily: fonts.bold, color: c.text, marginTop: 12 },
    h3: { fontSize: 17, fontFamily: fonts.semibold, color: c.text, marginTop: 6 },
    p: { fontSize: 16, fontFamily: fonts.body, color: c.text, lineHeight: 24 },
    quote: {
      borderLeftWidth: 3,
      borderLeftColor: c.brand,
      paddingLeft: 12,
      paddingVertical: 4,
    },
    quoteText: { fontSize: 16, fontFamily: fonts.italic, color: c.muted, lineHeight: 24 },
    list: { gap: 6 },
    li: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
    bullet: { fontSize: 16, fontFamily: fonts.body, color: c.brand, lineHeight: 24 },
    bulletNum: { fontSize: 16, color: c.brandStrong, fontFamily: fonts.semibold, lineHeight: 24, minWidth: 22 },
    mark: { marginTop: 3 },
    markSm: { marginTop: 2 },
    flex1: { flex: 1 },
    liText: { flex: 1, fontSize: 16, fontFamily: fonts.body, color: c.text, lineHeight: 24 },
    takeaways: { backgroundColor: c.successSurface, borderColor: c.successBorder, gap: 8 },
    takeawaysTitle: { fontSize: 16, fontFamily: fonts.bold, color: c.successFg },
    stats: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    statBox: {
      flexGrow: 1,
      flexBasis: "30%",
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.md,
      padding: 12,
      alignItems: "center",
      backgroundColor: c.card,
    },
    statValue: { fontSize: 22, fontFamily: fonts.bold, color: c.brandStrong },
    statLabel: { fontSize: 12, fontFamily: fonts.body, color: c.muted, textAlign: "center", marginTop: 4 },
    compRow: { flexDirection: "row", gap: 10 },
    compCol: { flex: 1, borderRadius: radius.md, padding: 12, gap: 6 },
    compHelps: { backgroundColor: c.successSurface, borderWidth: 1, borderColor: c.successBorder },
    compHurts: { backgroundColor: c.dangerSurface, borderWidth: 1, borderColor: c.dangerBorder },
    compTitleHelps: { fontFamily: fonts.bold, color: c.successFg },
    compTitleHurts: { fontFamily: fonts.bold, color: c.dangerFg },
    compItem: { fontSize: 14, fontFamily: fonts.body, color: c.text, lineHeight: 20 },
    callout: { borderRadius: radius.md, padding: 14, gap: 6 },
    calloutPhone: { backgroundColor: c.infoSurface, borderWidth: 1, borderColor: c.infoBorder },
    calloutWarm: { backgroundColor: c.alertSurface, borderWidth: 1, borderColor: c.alertBorder },
    calloutTitle: { fontSize: 13, fontFamily: fonts.bold, color: c.brandStrong },
    calloutText: { fontSize: 15, fontFamily: fonts.italic, color: c.text, lineHeight: 22 },
    faqWrap: { gap: 10, marginTop: 8 },
    faqCard: { gap: 8 },
    faqHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    faqQ: { flex: 1, fontSize: 15, fontFamily: fonts.semibold, color: c.text },
    faqChevron: { fontSize: 20, fontFamily: fonts.body, color: c.muted, marginLeft: 8 },
    faqA: { fontSize: 15, fontFamily: fonts.body, color: c.muted, lineHeight: 22 },
    disclaimer: { fontSize: 12, fontFamily: fonts.italic, color: c.muted, marginTop: 12 },
  });
