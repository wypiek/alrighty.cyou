import { parseDoc } from "./doc.ts";

/** Stand-in links, so a look can be judged before anyone's own links are on it. */
export const SAMPLE = parseDoc({ links: ["discord", "spotify", "youtube"].map((platform) => ({ id: platform, platform, value: platform === "discord" ? "you" : "https://alrighty.cyou", copy: false, button: platform !== "youtube" })) }).links;
