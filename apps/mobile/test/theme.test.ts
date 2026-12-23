import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { colors, type Palette } from "../src/lib/theme";

const css = readFileSync(fileURLToPath(new URL("../../web/src/app.css", import.meta.url)), "utf8");
const tokens = new Map([...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((m) => [m[1]!, m[2]!.trim()]));

type Rgba = [number, number, number, number];
type Triple = [number, number, number];

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

function rgbToOklab(rgb: Triple): Triple {
  const [r, g, b] = rgb.map((v) => toLinear(v / 255)) as Triple;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToRgb([L, a, b]: Triple): Triple {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(Math.min(1, Math.max(0, toGamma(Math.max(0, v)))) * 255)) as Triple;
}

function resolve(value: string): Rgba {
  const ref = value.match(/^var\((--[\w-]+)\)$/);
  if (ref) return resolve(tokens.get(ref[1]!)!);
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((i) => Number.parseInt(hex[1]!.slice(i, i + 2), 16)).concat(1) as Rgba;
  const oklch = value.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/);
  if (oklch) {
    const [L, chroma, hue] = oklch.slice(1).map(Number) as Triple;
    const h = (hue * Math.PI) / 180;
    return [...oklabToRgb([L, chroma * Math.cos(h), chroma * Math.sin(h)]), 1];
  }
  const mix = value.match(/^color-mix\(in oklab, (.+) ([\d.]+)%, (transparent|black)\)$/);
  if (!mix) throw new Error(`Couleur non lue : ${value}`);
  const [r, g, b] = resolve(mix[1]!);
  const part = Number(mix[2]) / 100;
  if (mix[3] === "transparent") return [r, g, b, part];
  return [...oklabToRgb(rgbToOklab([r, g, b]).map((v) => v * part) as Triple), 1];
}

function parse(value: string): Rgba {
  const rgba = value.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
  return rgba ? (rgba.slice(1).map(Number) as Rgba) : resolve(value);
}

const WEB_TOKEN: Record<Exclude<keyof Palette, "scrim">, string> = {
  primary: "--primary",
  onPrimary: "--primary-foreground",
  brand: "--brand",
  brandStrong: "--brand-strong",
  secondary: "--secondary",
  text: "--foreground",
  muted: "--muted-foreground",
  mutedSurface: "--muted",
  border: "--border",
  card: "--card",
  bg: "--background",
  danger: "--destructive",
  onDanger: "--destructive-foreground",
  success: "--color-status-success",
  surfaceMint: "--surface-mint",
  surfacePeach: "--surface-peach",
  surfaceLavender: "--surface-lavender",
  surfaceHoney: "--surface-honey",
  surfaceSky: "--surface-sky",
  surfaceRose: "--surface-rose",
  infoSurface: "--color-info-surface",
  infoBorder: "--color-info-border",
  infoFg: "--color-info-foreground",
  tipSurface: "--color-sage-100",
  tipBorder: "--color-sage-200",
  tipFg: "--color-sage-700",
  successSurface: "--color-success-surface",
  successBorder: "--color-success-border",
  successFg: "--color-success-foreground",
  alertSurface: "--color-warning-surface",
  alertBorder: "--color-warning-border",
  alertFg: "--color-warning-foreground",
  dangerSurface: "--color-danger-surface",
  dangerBorder: "--color-danger-border",
  dangerFg: "--color-danger-foreground",
  chartSage: "--chart-2",
  honey: "--color-honey-300",
};

describe("palette de l'app Android", () => {
  it.each(Object.entries(WEB_TOKEN))("%s suit %s du web", (key, token) => {
    const app = parse(colors[key as keyof Palette]);
    const web = resolve(tokens.get(token)!);
    app.forEach((v, i) => expect(Math.abs(v - web[i]!), `${key} canal ${i} : ${app} / ${web}`).toBeLessThanOrEqual(i === 3 ? 0.001 : 1));
  });

  it("n'a aucune couleur sans équivalent web, hors voile", () => {
    expect(Object.keys(colors).filter((k) => !(k in WEB_TOKEN))).toEqual(["scrim"]);
  });
});
