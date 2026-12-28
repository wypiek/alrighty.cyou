import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDoc } from "../src/lib/doc.ts";
import { floor, wantsWhite } from "../src/profile/tone.ts";

const white = (bg: object, media?: [number, number, number]) => wantsWhite(floor(parseDoc({ bg }).bg, media));
test("the link under a page is white on dark and dark on light", () => {
  assert.equal(white({}), false);
  assert.equal(white({ color: "#0d1220" }), true);
  assert.equal(white({ color: "#ffd62e" }), false);
  // It goes by the bottom of a gradient, whichever way it runs.
  assert.equal(white({ color: "#ffffff", color2: "#000000", gradient: true, angle: 180 }), true);
  assert.equal(white({ color: "#ffffff", color2: "#000000", gradient: true, angle: 0 }), false);
  // Pictures count for more than the colour behind them, and dimming counts too.
  assert.equal(white({ color: "#ffffff" }, [10, 20, 30]), true);
  assert.equal(white({ color: "#ffffff", dim: 80 }), true);
});
