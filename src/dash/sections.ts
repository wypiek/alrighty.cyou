export const SECTIONS = {
  profile: "Profile", links: "Links", widgets: "Widgets", music: "Music", badges: "Badges",
  layout: "Layout", background: "Background", card: "Card", type: "Colour and type", effects: "Effects", enter: "Enter screen", preview: "Link preview",
} as const;
export type Section = keyof typeof SECTIONS;
