import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Mo } from "@/components/mo/mo";
import { articleTheme } from "@/lib/article-themes";
import { frenchSpacing } from "@/lib/french-spacing";
import type { ResourceArticle } from "@/lib/resources-types";
import { cn } from "@/lib/utils";

type ArticleRoute = "/connaissances/$slug" | "/ressources/$slug";

export function ArticleCard({
  article,
  to,
  badges,
  meta,
}: {
  article: ResourceArticle;
  to: ArticleRoute;
  badges?: ReactNode;
  meta?: ReactNode;
}) {
  const theme = articleTheme(article.slug);
  return (
    <Link
      to={to}
      params={{ slug: article.slug }}
      className="group flex h-full flex-col overflow-hidden rounded-tile bg-card ring-1 ring-foreground/10 transition-shadow hover:ring-brand/40 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
    >
      <div className={cn("flex items-end justify-between gap-3 px-5 pt-4", theme.tile)}>
        <div className="flex flex-wrap items-center gap-1.5 pb-4">{badges}</div>
        <Mo state={theme.mo} size={88} className="-mb-1" />
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <h3 className="font-heading text-lg font-extrabold leading-snug tracking-tight text-balance group-hover:text-brand-strong">
          {frenchSpacing(article.title)}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {frenchSpacing(article.excerpt)}
        </p>
        <p className="mt-auto pt-4 text-xs text-muted-foreground">
          {article.readTime} de lecture
          {meta}
        </p>
      </div>
    </Link>
  );
}

export function FeaturedArticleCard({
  article,
  to,
  cta,
  badges,
  className,
}: {
  article: ResourceArticle;
  to: ArticleRoute;
  cta: string;
  badges?: ReactNode;
  className?: string;
}) {
  const theme = articleTheme(article.slug);
  return (
    <Link
      to={to}
      params={{ slug: article.slug }}
      className={cn(
        "group flex flex-col-reverse gap-4 rounded-hero px-6 py-7 sm:flex-row sm:items-center sm:gap-8 sm:px-10 sm:py-9 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
        theme.tile,
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-strong">
            À lire en premier · {article.readTime}
          </p>
          {badges}
        </div>
        <h2 className="mt-3 font-heading text-2xl font-extrabold leading-tight tracking-tight text-balance sm:text-3xl">
          {frenchSpacing(article.title)}
        </h2>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-foreground/80">
          {frenchSpacing(article.excerpt)}
        </p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
          {cta}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
      <Mo state={theme.mo} size={112} className="sm:hidden" />
      <Mo state={theme.mo} size={176} className="hidden sm:inline-block" />
    </Link>
  );
}
