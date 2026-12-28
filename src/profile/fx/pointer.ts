import type { Doc } from "@/lib/doc";

type Bit = { k: string; x: number; y: number; vx: number; vy: number; life: number; fade: number; size: number; spin: number; a: number; hue: number };

const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) => {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(0, 0, r, 0);
  c.quadraticCurveTo(0, 0, 0, r);
  c.quadraticCurveTo(0, 0, -r, 0);
  c.quadraticCurveTo(0, 0, 0, -r);
  c.fill();
  c.restore();
};
const heart = (c: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) => {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, r);
  c.bezierCurveTo(-r * 1.6, -r * 0.1, -r * 0.8, -r * 1.2, 0, -r * 0.35);
  c.bezierCurveTo(r * 0.8, -r * 1.2, r * 1.6, -r * 0.1, 0, r);
  c.fill();
  c.restore();
};

/** Cursor trails and click bursts, on one canvas that sleeps when nothing moves. */
export function startPointer(canvas: HTMLCanvasElement, o: Doc["cursor"]): () => void {
  const c = canvas.getContext("2d")!;
  const R = Math.random;
  let bits: Bit[] = [], raf = 0, last = 0, W = 0, H = 0;
  const m = { x: -100, y: -100, on: false };
  const trail: { x: number; y: number }[] = [];
  const ring = { x: -100, y: -100 };
  const ghosts = Array.from({ length: 7 }, () => ({ x: -100, y: -100 }));
  const fit = () => {
    const r = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * r;
    canvas.height = H * r;
    c.setTransform(r, 0, 0, r, 0, 0);
  };
  const add = (k: string, x: number, y: number, p: Partial<Bit> = {}) => {
    if (bits.length < 400) bits.push({ k, x, y, vx: 0, vy: 0, life: 1, fade: 1.5, size: 4, spin: 0, a: R() * 6.28, hue: 0, ...p });
  };
  const follow = o.effect === "comet" || o.effect === "ring" || o.effect === "ghost";

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    c.clearRect(0, 0, W, H);
    c.fillStyle = c.strokeStyle = o.color;
    c.globalAlpha = 1;
    let moving = false;
    if (follow && m.on) {
      if (o.effect === "comet") {
        trail.unshift({ x: m.x, y: m.y });
        if (trail.length > 24) trail.pop();
        c.lineCap = "round";
        for (let i = 1; i < trail.length; i++) {
          const f = 1 - i / trail.length;
          c.globalAlpha = f * 0.9;
          c.lineWidth = 7 * f;
          c.beginPath();
          c.moveTo(trail[i - 1].x, trail[i - 1].y);
          c.lineTo(trail[i].x, trail[i].y);
          c.stroke();
        }
        moving = Math.hypot(trail.at(-1)!.x - m.x, trail.at(-1)!.y - m.y) > 0.5;
      } else if (o.effect === "ring") {
        ring.x += (m.x - ring.x) * Math.min(1, dt * 11);
        ring.y += (m.y - ring.y) * Math.min(1, dt * 11);
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(ring.x, ring.y, 17, 0, 6.283);
        c.stroke();
        moving = Math.hypot(ring.x - m.x, ring.y - m.y) > 0.3;
      } else {
        let lead: { x: number; y: number } = m;
        ghosts.forEach((g, i) => {
          g.x += (lead.x - g.x) * Math.min(1, dt * 20);
          g.y += (lead.y - g.y) * Math.min(1, dt * 20);
          moving ||= Math.hypot(lead.x - g.x, lead.y - g.y) > 0.3;
          lead = g;
          c.globalAlpha = 0.5 - i * 0.06;
          c.beginPath();
          c.moveTo(g.x, g.y);
          c.lineTo(g.x, g.y + 17);
          c.lineTo(g.x + 4.6, g.y + 12.8);
          c.lineTo(g.x + 11.6, g.y + 12.2);
          c.fill();
        });
      }
    }
    bits = bits.filter((b) => (b.life -= dt * b.fade) > 0);
    for (const b of bits) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.spin * dt;
      const l = b.life;
      c.globalAlpha = Math.min(1, l * 1.6);
      c.fillStyle = c.strokeStyle = b.k[0] === "*" ? o.clickColor : o.color;
      switch (b.k) {
        case "dot": c.beginPath(); c.arc(b.x, b.y, b.size * l, 0, 6.283); c.fill(); break;
        case "star": case "*star": star(c, b.x, b.y, b.size * Math.sin(Math.PI * Math.min(1, l)), b.a); break;
        case "bubble": c.lineWidth = 1.2; c.beginPath(); c.arc(b.x, b.y, b.size * (1.3 - l * 0.5), 0, 6.283); c.stroke(); break;
        case "flake": b.x += Math.sin(b.a) * 12 * dt; c.beginPath(); c.arc(b.x, b.y, b.size, 0, 6.283); c.fill(); break;
        case "*ring": c.lineWidth = 3 * l; c.beginPath(); c.arc(b.x, b.y, b.size * (1 - l * l), 0, 6.283); c.stroke(); break;
        case "*heart": b.vy += 40 * dt; heart(c, b.x, b.y, b.size * Math.min(1, l * 2), Math.sin(b.a) * 0.4); break;
        case "*line": {
          c.lineWidth = 2.2; c.lineCap = "round"; c.beginPath();
          const v = Math.hypot(b.vx, b.vy) || 1, len = 13 * l;
          b.vx *= 1 - 3.5 * dt; b.vy *= 1 - 3.5 * dt;
          c.moveTo(b.x, b.y); c.lineTo(b.x - (b.vx / v) * len, b.y - (b.vy / v) * len); c.stroke(); break;
        }
        case "*paper":
          b.vy += 620 * dt; b.vx *= 1 - 1.2 * dt;
          c.fillStyle = `hsl(${b.hue} 90% 62%)`;
          c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.fillRect(-b.size / 2, -b.size / 3, b.size, b.size / 1.5); c.restore();
          break;
      }
    }
    raf = moving || bits.length ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  let ox = 0, oy = 0;
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (!m.on) for (const g of [ring, ...ghosts]) { g.x = e.clientX; g.y = e.clientY; }
    m.x = e.clientX; m.y = e.clientY; m.on = true;
    if (Math.hypot(m.x - ox, m.y - oy) > 9) {
      ox = m.x; oy = m.y;
      const j = () => (R() - 0.5) * 14;
      if (o.effect === "dots") add("dot", m.x, m.y, { size: 5, fade: 2 });
      if (o.effect === "sparkle") add("star", m.x + j(), m.y + j(), { size: 4 + R() * 8, fade: 1.4, vy: 14, spin: 1 });
      if (o.effect === "bubbles") add("bubble", m.x + j(), m.y, { size: 3 + R() * 6, vy: -34 - R() * 30, fade: 0.9 });
      if (o.effect === "snow") add("flake", m.x + j(), m.y, { size: 1 + R() * 2.4, vy: 26 + R() * 34, fade: 0.7, spin: 2 });
    }
    if (o.effect !== "none") wake();
  };
  const down = (e: PointerEvent) => {
    const { clientX: x, clientY: y } = e;
    const each = (n: number, f: (a: number, i: number) => void) => { for (let i = 0; i < n; i++) f((i / n) * 6.283, i); };
    if (o.click === "ripple") { add("*ring", x, y, { size: 46, fade: 1.7 }); add("*ring", x, y, { size: 26, fade: 2.3 }); }
    if (o.click === "burst") each(10, (a) => add("*line", x + Math.cos(a) * 8, y + Math.sin(a) * 8, { vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, fade: 2.3 }));
    if (o.click === "sparks") each(9, (a) => add("*star", x, y, { vx: Math.cos(a + R()) * (40 + R() * 90), vy: Math.sin(a + R()) * (40 + R() * 90), size: 5 + R() * 9, fade: 1.5, spin: 3 }));
    if (o.click === "hearts") each(6, () => add("*heart", x + (R() - 0.5) * 24, y, { vx: (R() - 0.5) * 90, vy: -70 - R() * 80, size: 5 + R() * 7, fade: 0.95, spin: 3 }));
    if (o.click === "confetti") each(26, () => add("*paper", x, y, { vx: (R() - 0.5) * 420, vy: -150 - R() * 330, size: 6 + R() * 6, fade: 0.8, spin: (R() - 0.5) * 16, hue: R() * 360 }));
    if (o.click !== "none") wake();
  };
  const leave = () => { m.on = false; trail.length = 0; wake(); };
  fit();
  addEventListener("resize", fit);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerdown", down, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("resize", fit);
    removeEventListener("pointermove", move);
    removeEventListener("pointerdown", down);
    document.documentElement.removeEventListener("pointerleave", leave);
  };
}
