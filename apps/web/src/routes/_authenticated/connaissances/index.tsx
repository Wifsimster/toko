import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookA } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { articles } from "@/lib/resources-data";
import {
  ARTICLE_SUBJECTS,
  sortByRecency,
  type ResourceArticle,
} from "@/lib/resources-types";
import type { ArticleReadStatus } from "@focusflow/validators";
import { useArticleStatuses } from "@/hooks/use-article-reads";
import {
  ArticleReadMark,
  ArticleStatusBadge,
} from "@/components/article/article-read-status";
import { useTranslation } from "react-i18next";
import { formatLongDate } from "@/lib/date";
import { Mo } from "@/components/mo/mo";
import { ArticleCard, FeaturedArticleCard } from "@/components/article/article-card";
import { cn } from "@/lib/utils";
import { frenchSpacing } from "@/lib/french-spacing";

export const Route = createFileRoute("/_authenticated/connaissances/")({
  component: ConnaissancesIndex,
  staticData: {
    crumb: "nav.articles",
  },
});

function ArticleListCard({
  article,
  status,
  showSubject = false,
}: {
  article: ResourceArticle;
  status?: ArticleReadStatus;
  showSubject?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const subject = article.cluster.replace(/^Pillar · /, "");

  return (
    <ArticleCard
      article={article}
      to="/connaissances/$slug"
      badges={
        <>
          {showSubject && (
            <span className="rounded-full bg-card/75 px-2.5 py-1 text-xs font-semibold text-foreground">
              {subject}
            </span>
          )}
          <ArticleStatusBadge status={status} />
        </>
      }
      meta={
        <>
          {article.publishedAt && (
            <>
              {" · "}
              {t("articles.publishedOn", {
                date: formatLongDate(article.publishedAt, i18n.language, {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }),
              })}
            </>
          )}
          {status === "read" && (
            <>
              {" · "}
              <ArticleReadMark status={status} />
            </>
          )}
        </>
      }
    />
  );
}

function FeaturedArticle({
  article,
  status,
}: {
  article: ResourceArticle;
  status?: ArticleReadStatus;
}) {
  const { t } = useTranslation();

  return (
    <FeaturedArticleCard
      article={article}
      to="/connaissances/$slug"
      cta={t("articles.readMore")}
      className="mb-10"
      badges={
        <>
          <ArticleStatusBadge status={status} />
          <ArticleReadMark status={status} className="text-xs font-semibold" />
        </>
      }
    />
  );
}

function ConnaissancesIndex() {
  const { t } = useTranslation();
  const [sort, setSort] = useState<"recent" | "subject">("recent");

  const featured = articles.find((a) => a.featured);
  const listed = articles.filter((a) => !a.featured);
  const mostRecent = sortByRecency(listed);
  const statuses = useArticleStatuses(articles);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <div className="min-w-0">
          <h1 className="font-heading text-3xl leading-[1.1] font-extrabold tracking-[-0.025em] text-foreground md:text-4xl">
            {t("articles.title")}
          </h1>
          <p className="mt-1.5 max-w-2xl text-md leading-snug text-muted-foreground md:text-base">
            {t("articles.subtitle")}
          </p>
          <p className="mt-1 max-w-2xl text-md leading-snug text-muted-foreground md:text-base">
            Pour les jours plus difficiles comme pour les jours plus calmes.
            Lisez à votre rythme.
          </p>
        </div>
        <Mo state="guide" size={120} />
      </header>

      {featured && (
        <FeaturedArticle article={featured} status={statuses?.get(featured.slug)} />
      )}

      <Tabs
        value={sort}
        onValueChange={(value) => setSort(value as "recent" | "subject")}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList
            aria-label={t("articles.sortLabel")}
            className="grid w-full max-w-sm grid-cols-2"
          >
            <TabsTrigger value="recent">{t("articles.sortRecent")}</TabsTrigger>
            <TabsTrigger value="subject">{t("articles.sortSubject")}</TabsTrigger>
          </TabsList>
          <Link
            to="/lexique"
            className="inline-flex items-center gap-2 self-start rounded-full px-4 py-2.5 text-sm font-semibold text-brand-strong ring-1 ring-foreground/10 hover:bg-muted sm:self-auto"
          >
            <BookA className="size-4" aria-hidden />
            {t("lexicon.title")}
          </Link>
        </div>

        <TabsContent value="recent" className="mt-6">
          <div className="grid gap-5 sm:grid-cols-2">
            {mostRecent.map((article) => (
              <ArticleListCard
                key={article.slug}
                article={article}
                status={statuses?.get(article.slug)}
                showSubject
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="subject" className="mt-6">
          {ARTICLE_SUBJECTS.map((subject) => {
            const subjectArticles = listed.filter((a) => a.cluster === subject);
            if (subjectArticles.length === 0) return null;

            return (
              <section key={subject} className="mb-12 last:mb-0">
                <h2 className="mb-5 font-heading text-2xl font-extrabold tracking-tight">
                  {subject}
                </h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {sortByRecency(subjectArticles).map((article) => (
                    <ArticleListCard
                      key={article.slug}
                      article={article}
                      status={statuses?.get(article.slug)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </TabsContent>
      </Tabs>
    </div>
  );
}
