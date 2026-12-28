export const SECTIONS = {
  profile: "Profile", links: "Links", widgets: "Widgets", music: "Music", badges: "Badges",
  presets: "Presets", layout: "Layout", background: "Background", card: "Card", type: "Colour and type", effects: "Effects", enter: "Enter screen", preview: "Link preview",
} as const;
export type Section = keyof typeof SECTIONS;
