import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/components/ui/button-variants";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Home } from "lucide-react";
import { Mo } from "@/components/mo/mo";
import { cn } from "@/lib/utils";

export function NotFound() {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10 text-center">
      <Mo state="enquete" size={160} breathe />
      <h1 className="mt-6 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t("notFound.title")}
      </h1>
      <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
        {t("notFound.description")} {t("notFound.reassurance")}
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link to="/" className={cn(buttonVariants({ size: "lg" }), "gap-2 px-6")}>
          <Home className="size-4" aria-hidden="true" />
          {t("notFound.home")}
        </Link>
        <Button variant="outline" size="lg" className="gap-2 px-6" onClick={() => window.history.back()}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t("notFound.previous")}
        </Button>
      </div>
    </main>
  );
}
