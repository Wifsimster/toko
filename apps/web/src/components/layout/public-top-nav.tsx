import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import { SignupCtaLink } from "@/components/shared/signup-cta-link";

const NAV_LINK =
  "inline-flex min-h-11 items-center text-muted-foreground transition-colors hover:text-foreground [&.active]:font-medium [&.active]:text-foreground";

export function PublicTopNav({ location }: { location: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur-lg supports-[backdrop-filter]:bg-background/70 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-[max(1rem,env(safe-area-inset-left))]">
        <Link to="/" className="flex min-h-11 items-center gap-2">
          <BrandLogo className="size-8 rounded-lg" />
          <span className="font-wordmark text-xl font-semibold tracking-tight text-foreground">
            Tokō
          </span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm sm:flex">
          <Link to="/ressources" className={NAV_LINK}>
            Ressources
          </Link>
          <Link to="/outils" className={NAV_LINK}>
            Outils gratuits
          </Link>
          <Link to="/tarifs" className={NAV_LINK}>
            Tarifs
          </Link>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/login"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "hidden text-muted-foreground sm:inline-flex",
            )}
          >
            Connexion
          </Link>
          <SignupCtaLink
            location={location}
            className={cn(
              buttonVariants(),
              "gap-2",
            )}
          >
            Commencer
            <ArrowRight className="size-3.5" />
          </SignupCtaLink>
        </div>
      </div>
    </header>
  );
}
