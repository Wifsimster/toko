import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { cn } from "../utils";

const SRC = fileURLToPath(new URL("../..", import.meta.url));

const FLOATING = new Set([
  "components/barkley/sortable-behavior-card.tsx",
  "components/shared/app-updated-banner.tsx",
  "components/shared/floating-tip-button.tsx",
  "components/shared/install-prompt.tsx",
  "components/shared/sos-crisis-button.tsx",
  "components/ui/alert-dialog.tsx",
  "components/ui/dialog.tsx",
  "components/ui/dropdown-menu.tsx",
  "components/ui/popover.tsx",
  "components/ui/select.tsx",
  "components/ui/sheet.tsx",
  "components/ui/tooltip.tsx",
  "routes/_authenticated/crisis-list/crisis-item-card.tsx",
]);

const files = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => ({ path: relative(SRC, join(SRC, f)), source: readFileSync(join(SRC, f), "utf8") }));

function offenders(pattern: RegExp, skip: (path: string) => boolean = () => false): string[] {
  return files
    .filter((f) => !skip(f.path))
    .flatMap((f) => [...f.source.matchAll(pattern)].map((m) => `${f.path}: ${m[0].trim()}`));
}

describe("tokens de design", () => {
  it("n'utilise aucune taille de texte hors échelle", () => {
    expect(offenders(/\btext-\[[\d.]+(?:px|rem|em)\]/g)).toEqual([]);
  });

  it("n'utilise aucun rayon hors échelle", () => {
    expect(offenders(/\brounded(?:-[a-z]+)?-\[[\d.]+(?:px|rem)\]/g)).toEqual([]);
  });

  it("ne pâlit pas le texte secondaire", () => {
    const icons = (p: string) => p.startsWith("components/barkley/sortable-behavior-");
    expect(offenders(/(?<!:)\btext-muted-foreground\/\d+/g, icons)).toEqual([]);
  });

  it("réserve les ombres à ce qui flotte", () => {
    expect(offenders(/(?<=[\s"'`])shadow-(?:2xs|xs|sm|md|lg|xl|2xl)\b/g, (p) => FLOATING.has(p))).toEqual([]);
  });

  it("garde une taille nommée et une couleur dans la même liste de classes", () => {
    expect(cn("text-note", "text-brand-strong")).toBe("text-note text-brand-strong");
    expect(cn("text-title text-foreground", "text-note")).toBe("text-foreground text-note");
    expect(cn("rounded-xl", "rounded-tile")).toBe("rounded-tile");
  });
});
