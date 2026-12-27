// Each theme is a set of keys: a desk, a cap on a plate, and one bright key.
import type { Shape } from "./doc.ts";

export type KeyColors = { cap: string; text: string; plate: string };
export type Theme = {
  id: string; name: string;
  desk: string; ink: string;
  key: KeyColors; bright: KeyColors;
  hover: string; hoverText: string;
};

const t = (id: string, name: string, desk: string, ink: string, key: string, bright: string, hover: string): Theme => {
  const colors = (s: string): KeyColors => {
    const [cap, text, plate] = s.split(" ");
    return { cap, text, plate };
  };
  const [h, hText] = hover.split(" ");
  return { id, name, desk, ink, key: colors(key), bright: colors(bright), hover: h, hoverText: hText };
};

export const THEMES: Theme[] = [
  t("till", "Till", "#c4e3d0", "#14241b", "#fbfffc #14241b #1e6b4a", "#ff6a45 #240a02 #a32b10", "#ffd23f #14241b"),
  t("lemon", "Lemon", "#ffd62e", "#1d1a00", "#ffffff #1d1a00 #1d1a00", "#1d1a00 #ffd62e #8a6f00", "#ff7a59 #1d1a00"),
  t("pool", "Pool", "#0a57c9", "#ffffff", "#f1f8ff #062a63 #052f73", "#ffe14a #332600 #b38a00", "#8fe3ff #062a63"),
  t("nightbus", "Night bus", "#14161f", "#eceef5", "#2b3040 #f2f4fa #e0a800", "#ffc21a #1b1500 #8a6600", "#454c63 #ffffff"),
  t("dialup", "Dial-up", "#cdc6b1", "#2b2924", "#efeadc #2b2924 #857e69", "#3f5f6b #ffffff #1d3038", "#ffffff #2b2924"),
  t("beetroot", "Beetroot", "#5a0f2e", "#ffe9ef", "#ffd9e2 #4a0a25 #c4386d", "#ff9a5c #3b1000 #a34a12", "#ffffff #4a0a25"),
  t("newsagent", "Newsagent", "#ffffff", "#111111", "#111111 #ffffff #e3262e", "#e3262e #ffffff #111111", "#3a3a3a #ffffff"),
  t("moss", "Moss", "#2f3a1f", "#eef2df", "#d3df7e #1e2611 #7d8a2a", "#ffffff #1e2611 #a9b38c", "#eef2df #1e2611"),
];

export const themeOf = (id: string) => THEMES.find((x) => x.id === id) ?? THEMES[0];
export const RADIUS: Record<Shape, number> = { square: 3, soft: 16, pill: 40 };

export function themeVars(theme: Theme): Record<string, string> {
  return {
    "--desk": theme.desk, "--ink": theme.ink,
    "--cap": theme.key.cap, "--cap-text": theme.key.text, "--plate": theme.key.plate,
    "--bright": theme.bright.cap, "--bright-text": theme.bright.text, "--bright-plate": theme.bright.plate,
    "--hover": theme.hover, "--hover-text": theme.hoverText,
  };
}
