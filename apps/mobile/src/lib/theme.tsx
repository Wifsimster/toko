export type Palette = {
  primary: string;
  onPrimary: string;
  brand: string;
  brandStrong: string;
  secondary: string;
  text: string;
  muted: string;
  mutedSurface: string;
  border: string;
  card: string;
  bg: string;
  danger: string;
  onDanger: string;
  success: string;
  surfaceMint: string;
  surfacePeach: string;
  surfaceLavender: string;
  surfaceHoney: string;
  surfaceSky: string;
  surfaceRose: string;
  infoSurface: string;
  infoBorder: string;
  infoFg: string;
  tipSurface: string;
  tipBorder: string;
  tipFg: string;
  successSurface: string;
  successBorder: string;
  successFg: string;
  alertSurface: string;
  alertBorder: string;
  alertFg: string;
  dangerSurface: string;
  dangerBorder: string;
  dangerFg: string;
  chartSage: string;
  honey: string;
  scrim: string;
};

export const colors: Palette = {
  primary: "#1e2a2e",
  onPrimary: "#fbf6ee",
  brand: "#358891",
  brandStrong: "#23676e",
  secondary: "#dcefe8",
  text: "#1e2a2e",
  muted: "#4f585e",
  mutedSurface: "#f3ece1",
  border: "#e8e0d3",
  card: "#fffdf9",
  bg: "#fbf6ee",
  danger: "#c53637",
  onDanger: "#fffdf9",
  success: "#10b981",
  surfaceMint: "#dcefe8",
  surfacePeach: "#fbe1cf",
  surfaceLavender: "#e6e2f4",
  surfaceHoney: "#f7e8c6",
  surfaceSky: "#dce9f2",
  surfaceRose: "#f6dedb",
  infoSurface: "rgba(129, 140, 248, 0.10)",
  infoBorder: "rgba(129, 140, 248, 0.30)",
  infoFg: "#5158a0",
  tipSurface: "#e4ece4",
  tipBorder: "#c9d9c9",
  tipFg: "#3a5339",
  successSurface: "rgba(16, 185, 129, 0.14)",
  successBorder: "rgba(16, 185, 129, 0.32)",
  successFg: "#025f44",
  alertSurface: "rgba(245, 158, 11, 0.14)",
  alertBorder: "rgba(245, 158, 11, 0.35)",
  alertFg: "#904106",
  dangerSurface: "rgba(197, 54, 55, 0.14)",
  dangerBorder: "rgba(197, 54, 55, 0.32)",
  dangerFg: "#852122",
  chartSage: "#679270",
  honey: "#d8b865",
  scrim: "rgba(30, 42, 46, 0.40)",
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  tile: 28,
  pill: 999,
} as const;

export function useTheme(): Palette {
  return colors;
}
