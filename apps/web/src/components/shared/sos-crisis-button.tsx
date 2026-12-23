import { useEffect, useRef, useState } from "react";
import { ItemIcon } from "@/components/shared/item-icon";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import {
  HeartPulse,
  Sparkles,
  ArrowLeft,
  X,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Mo } from "@/components/mo/mo";
import { preloadMoArt } from "@/components/mo/use-mo-art";
import { SosScene, preloadSosScene } from "@/components/shared/sos-scene";
import { useCrisisItems } from "@/hooks/use-crisis-list";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";

type Technique = "breathing" | "sensory" | "diversion";

const BREATH_PHASES = ["inhale", "hold", "exhale", "pause"] as const;
type BreathPhase = (typeof BREATH_PHASES)[number];
const PHASE_DURATION_MS = 4000;
const MO_SIZE = 112;

export function SOSCrisisHost() {
  const open = useUiStore((s) => s.sosOpen);
  const setOpen = useUiStore((s) => s.setSosOpen);
  const [technique, setTechnique] = useState<Technique | null>(null);

  useEffect(() => {
    if (!open) {
      const id = setTimeout(() => setTechnique(null), 250);
      return () => clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (technique) setTechnique(null);
      else setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, technique, setOpen]);

  if (!open) return null;
  return (
    <SOSOverlay
      technique={technique}
      onSelectTechnique={setTechnique}
      onBack={() => setTechnique(null)}
      onClose={() => setOpen(false)}
    />
  );
}

export function SOSTabButton() {
  const { t } = useTranslation();
  const setOpen = useUiStore((s) => s.setSosOpen);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={t("sos.openLabel")}
      className="group flex h-full min-h-14 w-full flex-col items-center justify-end gap-1 px-1 pb-1.5 text-xs font-extrabold text-destructive outline-none landscape:max-md:min-h-10"
    >
      <span
        aria-hidden="true"
        className="-mt-7 flex size-14 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-md ring-4 ring-background transition-transform group-hover:scale-105 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring group-active:scale-95 landscape:max-md:-mt-3 landscape:max-md:size-10"
      >
        <HeartPulse className="size-6 landscape:max-md:size-5" />
      </span>
      <span aria-hidden="true" className="leading-tight">{t("sos.buttonLabel")}</span>
    </button>
  );
}

export function SOSSidebarButton({ onOpen }: { onOpen?: () => void }) {
  const { t } = useTranslation();
  const setOpen = useUiStore((s) => s.setSosOpen);
  return (
    <button
      type="button"
      onClick={() => {
        onOpen?.();
        setOpen(true);
      }}
      aria-label={t("sos.openLabel")}
      title={t("sos.buttonLabel")}
      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-destructive px-4 text-sm font-extrabold text-destructive-foreground transition-colors outline-none hover:bg-destructive/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:min-h-0 group-data-[collapsible=icon]:px-0"
    >
      <HeartPulse className="size-5 shrink-0" aria-hidden="true" />
      <span aria-hidden="true" className="group-data-[collapsible=icon]:hidden">{t("sos.buttonLabel")}</span>
    </button>
  );
}

function SOSOverlay({
  technique,
  onSelectTechnique,
  onBack,
  onClose,
}: {
  technique: Technique | null;
  onSelectTechnique: (t: Technique) => void;
  onBack: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    preloadMoArt([["calme", "large"]]).catch(() => {});
    for (const name of ["choix", "sensoriel", "diversion"] as const) preloadSosScene(name).catch(() => {});
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return createPortal(
    <dialog
      open
      aria-modal="true"
      aria-label={t("sos.dialogLabel")}
      className="pointer-events-auto fixed inset-0 z-[150] print:hidden flex flex-col bg-background bg-gradient-to-b from-sage-50/70 via-background to-honey-50/60 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] m-0 h-full max-h-none w-full max-w-full border-none p-0"
    >
      <div className="flex shrink-0 items-center justify-between px-4 pt-4 sm:px-6">
        {technique ? (
          <Button
            variant="ghost"
            onClick={onBack}
            className="gap-2 text-muted-foreground"
          >
            <ArrowLeft className="size-4" />
            {t("sos.back")}
          </Button>
        ) : (
          <span aria-hidden="true" className="size-9" />
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={t("sos.close")}
          className="flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto overscroll-contain px-4 pb-8 sm:px-6">
        <div className="m-auto flex w-full max-w-2xl flex-col items-center py-4">
          {technique === null && (
            <TechniqueChooser onSelect={onSelectTechnique} />
          )}
          {technique === "breathing" && <BreathingView />}
          {technique === "sensory" && <SensoryView />}
          {technique === "diversion" && <DiversionView onClose={onClose} />}
        </div>
      </div>
    </dialog>,
    document.body
  );
}

const TECHNIQUES: Array<{ key: Technique; dotClass: string }> = [
  {
    key: "breathing",
    dotClass: "bg-info-foreground ring-info-surface",
  },
  {
    key: "sensory",
    dotClass:
      "bg-sage-600 ring-sage-200/70",
  },
  {
    key: "diversion",
    dotClass:
      "bg-honey-500 ring-honey-200/70",
  },
];

function TechniqueChooser({
  onSelect,
}: {
  onSelect: (t: Technique) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="w-full space-y-8 text-center">
      <div className="space-y-2">
        <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t("sos.title")}
        </h2>
        <p className="mx-auto max-w-md text-base text-muted-foreground sm:text-lg">
          {t("sos.subtitle")}
        </p>
      </div>
      <SosScene name="choix" />
      <div className="grid gap-3">
        {TECHNIQUES.map(({ key, dotClass }) => (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            className="group flex w-full items-start gap-4 rounded-2xl border border-border/70 bg-card p-5 text-left transition-colors hover:border-border hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span
              aria-hidden="true"
              className={cn("mt-2 size-2.5 shrink-0 rounded-full ring-4", dotClass)}
            />
            <span className="min-w-0 flex-1 space-y-1">
              <span className="block font-heading text-lg font-semibold text-foreground">
                {t(`sos.techniques.${key}.title`)}
              </span>
              <span className="block text-sm leading-relaxed text-muted-foreground">
                {t(`sos.techniques.${key}.description`)}
              </span>
            </span>
            <ChevronRight
              className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function BreathingView() {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<BreathPhase>("inhale");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [startedAt] = useState(() => performance.now());

  useEffect(() => {
    const id = setInterval(() => {
      const i = BREATH_PHASES.indexOf(phaseRef.current);
      const next = BREATH_PHASES[(i + 1) % BREATH_PHASES.length]!;
      setPhase(next);
    }, PHASE_DURATION_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col items-center gap-10 text-center">
      <h2 className="font-heading text-2xl font-extrabold sm:text-3xl">
        {t("sos.breathing.title")}
      </h2>
      <div className="flex flex-col items-center gap-6">
        <div className="relative flex size-56 items-center justify-center sm:h-72 sm:w-72">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-info-surface/40 ring-2 ring-info-border animate-sos-breathe"
          />
          <Mo
            state="calme"
            size={MO_SIZE}
            guidedBreath={{ startedAt }}
            className="relative -translate-y-3"
          />
        </div>
        <p
          className="text-2xl font-semibold text-foreground sm:text-3xl"
          aria-live="polite"
        >
          {t(`sos.breathing.phases.${phase}`)}
        </p>
      </div>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        {t("sos.breathing.intro")}
      </p>
    </div>
  );
}

function SensoryView() {
  const { t } = useTranslation();
  const steps = t("sos.sensory.steps", { returnObjects: true }) as string[];
  return (
    <div className="w-full max-w-xl space-y-8 text-center">
      <div className="space-y-2">
        <h2 className="font-heading text-2xl font-extrabold sm:text-3xl">
          {t("sos.sensory.title")}
        </h2>
        <p className="text-base text-muted-foreground">
          {t("sos.sensory.intro")}
        </p>
      </div>
      <SosScene name="sensoriel" />
      <ol className="space-y-3 text-left">
        {steps.map((step, i) => (
          <li
            key={step}
            className="flex items-start gap-4 rounded-2xl border border-border/70 bg-card p-4"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sage-100 font-heading text-sm font-semibold text-sage-700">
              {i + 1}
            </span>
            <p className="text-base leading-relaxed text-foreground">{step}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function DiversionView({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const activeChildId = useUiStore((s) => s.activeChildId);
  const { data: customItems } = useCrisisItems(activeChildId ?? "");
  const fallbackIdeas = t("sos.diversion.ideas", { returnObjects: true }) as Array<{
    emoji: string;
    label: string;
  }>;

  const usingCustom = !!customItems && customItems.length > 0;
  const items = usingCustom
    ? customItems.map((c) => ({
        key: c.id,
        emoji: c.emoji || "heart",
        label: c.label,
      }))
    : fallbackIdeas.map((i) => ({ key: i.label, ...i }));

  return (
    <div className="w-full max-w-xl space-y-8 text-center">
      <div className="space-y-2">
        <h2 className="font-heading text-2xl font-extrabold sm:text-3xl">
          {t("sos.diversion.title")}
        </h2>
        <p className="text-base text-muted-foreground">
          {usingCustom
            ? t("sos.diversion.introCustom")
            : t("sos.diversion.intro")}
        </p>
      </div>
      <SosScene name="diversion" className="max-w-[13.125rem]" />
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <li
            key={item.key}
            className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 text-left"
          >
            <ItemIcon value={item.emoji} name={item.label} size={36} className="size-6 shrink-0" />
            <span className="text-base font-medium text-foreground">
              {item.label}
            </span>
          </li>
        ))}
      </ul>
      <Link to="/crisis-list" onClick={onClose} className={buttonVariants({ variant: "outline", className: "gap-2" })}>
        <Sparkles className="size-4" />
        {usingCustom
          ? t("sos.diversion.editMyList")
          : t("sos.diversion.viewMyList")}
      </Link>
    </div>
  );
}
