"use client";
import { useState } from "react";

const ROWS: { key: string; grow: number; title: string; text: string }[][] = [
  [
    { key: "Timer", grow: 2, title: "Links that come and go", text: "Give a link a start, an end, or both. A ticket link can appear on Friday at nine and leave when the show starts." },
    { key: "Sort", grow: 1.4, title: "Your order", text: "Drag links into place, or move them with the arrow keys." },
    { key: "Bright", grow: 1.6, title: "One key that stands out", text: "Make the link that matters this week a different colour from the rest." },
    { key: "QR", grow: 1, title: "A code for print", text: "Every page has its own QR code, for a stall sign, a flyer or the back of a card." },
  ],
  [
    { key: "Contact", grow: 1.8, title: "Straight into their phone", text: "Add an email or a number and visitors can save you as a contact with one press." },
    { key: "Numbers", grow: 2, title: "What gets pressed", text: "Views and presses per day, per link, and which sites people came from." },
    { key: "Privacy", grow: 1.8, title: "Nobody is followed", text: "Visitors get no cookies and no tracking scripts. We keep daily totals and nothing about the person." },
  ],
  [
    { key: "Undo", grow: 1.2, title: "Mistakes are fine", text: "Edits save as you type, and a link you remove by accident is one press from coming back." },
    { key: "Take it with you", grow: 3, title: "Your page is yours", text: "Download everything as a file, or delete the lot. Both are one press in your account." },
    { key: "Off", grow: 1, title: "Out of office", text: "Switch the whole page off and back on without losing anything." },
  ],
];

export function Keyboard() {
  const [picked, setPicked] = useState(ROWS[0][0]);
  return (
    <div className="keyboard">
      <fieldset>
        <legend className="sr-only">Features</legend>
        {ROWS.map((row, i) => (
          <div key={i} className="keyboard-row">
            {row.map((k) => (
              <label key={k.key} className="key" style={{ flexGrow: k.grow, flexBasis: `${k.grow * 40}px` }}>
                <input type="radio" name="feature" className="sr-only" checked={k === picked} onChange={() => setPicked(k)} />
                <span className="cap">{k.key}</span>
              </label>
            ))}
          </div>
        ))}
      </fieldset>
      <div className="readout" aria-live="polite">
        <h3>{picked.title}</h3>
        <p>{picked.text}</p>
      </div>
    </div>
  );
}
