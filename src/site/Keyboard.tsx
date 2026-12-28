"use client";

import { useState } from "react";

const ROWS: { key: string; grow: number; title: string; text: string }[][] = [
  [
    { key: "Links", grow: 1.4, title: "Every site you’re on", text: "126 sites with their icons, plus links of your own. Show them as keys or as small icons, and drag them into order." },
    { key: "Music", grow: 1.5, title: "A soundtrack", text: "Upload up to ten songs. An enter screen lets the first one start the moment someone steps in." },
    { key: "Background", grow: 2, title: "Anything behind it", text: "A colour, a gradient, a picture or a video, with rain, snow, stars and ten more moving effects on top." },
    { key: "Font", grow: 1, title: "Your lettering", text: "Pick from the fonts here or upload your own, and use one for your name and another for the rest." },
  ],
  [
    { key: "Name effects", grow: 2.2, title: "A name that moves", text: "Fourteen ways to write it, from a slow shine to glitch, metal and sparkles." },
    { key: "Cursor", grow: 1.4, title: "Under the pointer", text: "Your own cursor picture, a trail behind it, and something that happens on every click." },
    { key: "Badges", grow: 1.4, title: "Badges", text: "Some are earned. The rest you make yourself, with your own icon and colour." },
  ],
  [
    { key: "Widgets", grow: 1.5, title: "Things that stay current", text: "Discord status, Steam, GitHub, YouTube, weather, clocks, countdowns and more." },
    { key: "Numbers", grow: 1.6, title: "What gets pressed", text: "Views and presses per day, per link, by country, and which sites people came from." },
    { key: "Files and pastes", grow: 2.2, title: "Room for the rest", text: "Host pictures, videos and text with links you can post anywhere. ShareX can upload straight to it." },
  ],
  [
    { key: "Privacy", grow: 1.4, title: "Nobody is followed", text: "Visitors get no cookies and no tracking scripts. We count visits and keep nothing about the person." },
    { key: "All of it is free", grow: 3, title: "No paid tier", text: "Every setting is open to everyone. There is nothing to upgrade to." },
  ],
];

export function Keyboard() {
  const [picked, setPicked] = useState(ROWS[0][0]);
  return (
    <div className="keyboard">
      <fieldset className="keys">
        <legend className="sr-only">Features</legend>
        {ROWS.map((row, i) => (
          <div key={i} className="keyboard-row">
            {row.map((k) => <label key={k.key} style={{ flexGrow: k.grow, flexBasis: `${k.grow * 40}px` }}><input type="radio" name="feature" checked={k === picked} onChange={() => setPicked(k)} />{k.key}</label>)}
          </div>
        ))}
      </fieldset>
      <div className="readout" aria-live="polite"><h3>{picked.title}</h3><p>{picked.text}</p></div>
    </div>
  );
}
