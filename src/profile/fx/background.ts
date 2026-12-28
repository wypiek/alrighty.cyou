import type { Doc } from "@/lib/doc";

type Effect = Doc["bg"]["effect"];
type Opts = { light?: boolean; effect: Effect; color: string; amount: number; speed: number; still?: boolean };
type P = { x: number; y: number; z: number; a: number; v: number; s: number };

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const SHADERS = new Set<Effect>(["aurora", "plasma", "dither", "rays"]);
export const CANVAS_EFFECTS = new Set<Effect>(["rain", "snow", "stars", "fireflies", "petals", "bubbles", "dust", "map", "halftone", ...SHADERS]);

/** Runs an effect on a canvas and hands back a way to stop it. */
export function startBackground(canvas: HTMLCanvasElement, o: Opts): () => void {
  if (o.effect === "map") return startMap(canvas, o);
  if (o.effect === "halftone") return startHalftone(canvas, o);
  return SHADERS.has(o.effect) ? startShader(canvas, o) : startParticles(canvas, o);
}

function loop(canvas: HTMLCanvasElement, max: number, still: boolean | undefined, size: (w: number, h: number, r: number) => void, draw: (t: number, dt: number) => void) {
  let raf = 0, last = 0, clock = 0;
  const fit = () => {
    const r = Math.min(devicePixelRatio || 1, max);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * r));
    canvas.height = Math.max(1, Math.round(h * r));
    size(w, h, r);
    if (still) draw(8, 0.016);
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    clock += dt;
    draw(clock, dt);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();
  if (!still) raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  };
}

/** The same numbers every time, so a town keeps its streets. */
const seeded = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };

/** A made-up town seen from above, drifting slowly, with rings going out from corners where people met. */
function startMap(canvas: HTMLCanvasElement, o: Opts) {
  const c = canvas.getContext("2d")!, [r, g, b] = rgb(o.color), ink = (a: number) => `rgba(${r},${g},${b},${a})`;
  const town = document.createElement("canvas"), PAD = 160, sp = o.speed / 100;
  let here: [number, number] = [0, 0], W = 0, H = 0, ratio = 1, corners: [number, number][] = [], rings: { x: number; y: number; t: number }[] = [], wait = 0.4;
  const road = o.light ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.13)", block = o.light ? "rgba(40,70,120,.07)" : "rgba(255,255,255,.035)", kerb = o.light ? "rgba(40,70,120,.1)" : "rgba(0,0,0,.28)";
  const build = () => {
    const R = seeded(4271), w = W + PAD * 2, h = H + PAD * 2, far = Math.hypot(w, h);
    town.width = w * ratio; town.height = h * ratio;
    const d = town.getContext("2d")!;
    d.scale(ratio, ratio);
    d.translate(w / 2, h / 2);
    d.rotate(-0.24);
    const cuts = () => { const out = [-far / 2]; while (out[out.length - 1] < far / 2) out.push(out[out.length - 1] + 74 + R() * 92); return out; };
    const xs = cuts(), ys = cuts();
    corners = [];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const x = xs[i] + 7, y = ys[j] + 7, bw = xs[i + 1] - xs[i] - 14, bh = ys[j + 1] - ys[j] - 14, kind = R();
      const a = -0.24, px = xs[i] * Math.cos(a) - ys[j] * Math.sin(a) + w / 2, py = xs[i] * Math.sin(a) + ys[j] * Math.cos(a) + h / 2;
      if (px > PAD && py > PAD && px < w - PAD && py < h - PAD) corners.push([px, py]);
      if (kind < 0.13) {
        d.fillStyle = o.light ? "#c9ecb6" : "rgba(70,190,120,.2)";
        d.beginPath(); d.roundRect(x, y, bw, bh, 12); d.fill();
        d.fillStyle = o.light ? "#aede99" : "rgba(70,190,120,.24)";
        for (let k = 0; k < 9; k++) { d.beginPath(); d.arc(x + 12 + R() * (bw - 24), y + 12 + R() * (bh - 24), 4 + R() * 6, 0, 6.283); d.fill(); }
        continue;
      }
      // A block is a few buildings round a yard.
      d.fillStyle = block;
      d.beginPath(); d.roundRect(x, y, bw, bh, 7); d.fill();
      const cols = Math.max(1, Math.round(bw / 42)), rows = Math.max(1, Math.round(bh / 42));
      for (let m = 0; m < cols; m++) for (let n = 0; n < rows; n++) {
        if (R() < 0.24) continue;
        const cw = bw / cols, ch = bh / rows, s = 4 + R() * 5;
        d.beginPath(); d.roundRect(x + m * cw + s, y + n * ch + s, cw - s * 1.6, ch - s * 1.6, 4); d.fill();
      }
    }
    d.lineCap = "round";
    const lay = (path: () => void, width: number) => { for (const [s, wd] of [[kerb, width + 3], [road, width]] as const) { d.strokeStyle = s; d.lineWidth = wd; d.beginPath(); path(); d.stroke(); } };
    lay(() => { xs.forEach((x) => { d.moveTo(x, -far / 2); d.lineTo(x, far / 2); }); ys.forEach((y) => { d.moveTo(-far / 2, y); d.lineTo(far / 2, y); }); }, 9);
    const river = () => { d.moveTo(-far / 2, h * 0.2); d.bezierCurveTo(-w * 0.2, h * 0.02, -w * 0.05, h * 0.62, w * 0.22, h * 0.26); d.bezierCurveTo(w * 0.38, h * 0.04, w * 0.44, h * 0.06, far / 2, -h * 0.12); };
    d.strokeStyle = o.light ? "#fff" : "rgba(0,0,0,.5)"; d.lineWidth = 82; d.beginPath(); river(); d.stroke();
    d.globalCompositeOperation = "destination-out"; d.strokeStyle = "#000"; d.lineWidth = 70; d.beginPath(); river(); d.stroke();
    d.globalCompositeOperation = "source-over"; d.strokeStyle = o.light ? "#a9ddf4" : ink(0.34); d.beginPath(); river(); d.stroke();
    lay(() => { d.moveTo(-far / 2, -h * 0.34); d.lineTo(far / 2, h * 0.42); d.moveTo(w * 0.12, -far / 2); d.lineTo(-w * 0.16, far / 2); }, 19);
    const near = (list: number[], v: number) => list.reduce((best, q, i) => (Math.abs(q - v) < Math.abs(list[best] - v) ? i : best), 0);
    // Parts of town already seen, as honeycomb cells.
    const cx = xs[near(xs, -W * 0.36)], cy = ys[near(ys, H * 0.16)];
    d.lineWidth = 2; d.strokeStyle = ink(0.55); d.fillStyle = ink(o.light ? 0.11 : 0.2);
    for (const [q, s] of [[0, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [2, -1], [0, 2], [2, 0], [-1, 2], [1, -1]]) {
      const x = cx + 27 * Math.sqrt(3) * (q + s / 2), y = cy + 27 * 1.5 * s;
      d.beginPath();
      for (let k = 0; k < 6; k++) d.lineTo(x + 25 * Math.sin((k * Math.PI) / 3), y + 25 * Math.cos((k * Math.PI) / 3));
      d.closePath(); d.fill(); d.stroke();
    }
    d.font = "600 10px system-ui, sans-serif"; d.textAlign = "center"; d.textBaseline = "middle"; d.lineJoin = "round";
    const NAMES = ["Orchard St", "Canal St", "Mill Rd", "4th Ave", "Harbour St", "Juniper Ln", "Union St", "Prospect Pl", "Fulton St", "2nd Ave", "Bakery Ln", "Station Rd"];
    const label = (text: string, x: number, y: number, up: boolean) => {
      d.save(); d.translate(x, y); if (up) d.rotate(-Math.PI / 2);
      d.strokeStyle = o.light ? "#fff" : "rgba(0,0,0,.6)"; d.lineWidth = 4; d.strokeText(text.toUpperCase(), 0, 0);
      d.fillStyle = o.light ? "#76808f" : "rgba(255,255,255,.6)"; d.fillText(text.toUpperCase(), 0, 0); d.restore();
    };
    ys.forEach((y, j) => { for (let i = j % 3; i < xs.length - 1; i += 4) label(NAMES[j % 12], (xs[i] + xs[i + 1]) / 2, y, false); });
    xs.forEach((x, i) => { for (let j = (i + 1) % 3; j < ys.length - 1; j += 4) label(NAMES[(i * 5 + 3) % 12], x, (ys[j] + ys[j + 1]) / 2, true); });
    // The way to where you are, along the streets.
    const i = Math.max(3, near(xs, W * 0.36)), j = Math.max(2, near(ys, H * 0.3)), turns = [[i - 2, j - 2], [i - 1, j - 2], [i - 1, j - 1], [i, j - 1], [i, j]].map(([m, n]) => [xs[m], ys[n]]);
    for (const [s, wd] of [["#fff", 15], [ink(1), 9]] as const) { d.strokeStyle = s; d.lineWidth = wd; d.beginPath(); turns.forEach(([x, y]) => d.lineTo(x, y)); d.stroke(); }
    const [hx, hy] = turns[4], a = -0.24;
    here = [hx * Math.cos(a) - hy * Math.sin(a) + w / 2, hx * Math.sin(a) + hy * Math.cos(a) + h / 2];
  };
  return loop(canvas, 2, o.still, (w, h, rt) => { W = w; H = h; ratio = rt; build(); }, (t, dt) => {
    const dx = Math.sin(t * sp * 0.05) * PAD * 0.9, dy = Math.cos(t * sp * 0.037) * PAD * 0.8;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.drawImage(town, (dx - PAD) * ratio, (dy - PAD) * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    wait -= dt * sp;
    if (wait < 0 && corners.length) { const [x, y] = corners[Math.floor(Math.random() * corners.length)]; rings.push({ x, y, t: 0 }); wait = 2.6 - (o.amount / 100) * 2.2; }
    if (o.still && !rings.length) rings = corners.filter((_, i) => i % 9 === 4).slice(0, 4).map(([x, y], i) => ({ x, y, t: 0.2 + i * 0.15 }));
    const hx = here[0] + dx - PAD, hy = here[1] + dy - PAD, beat = o.still ? 0.4 : (t * sp * 0.8) % 1;
    c.fillStyle = ink((1 - beat) * 0.3); c.beginPath(); c.arc(hx, hy, 17 + beat * 34, 0, 6.283); c.fill();
    c.fillStyle = "#fff"; c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 9; c.shadowOffsetY = 3; c.beginPath(); c.arc(hx, hy, 17, 0, 6.283); c.fill();
    c.shadowColor = "transparent"; c.fillStyle = ink(1); c.beginPath(); c.arc(hx, hy, 9.5, 0, 6.283); c.fill();
    rings = rings.filter((q) => (q.t += o.still ? 0 : dt * sp * 0.55) < 1);
    for (const q of rings) {
      const x = q.x + dx - PAD, y = q.y + dy - PAD;
      for (const lag of [0, 0.2]) {
        const p = Math.max(0, q.t - lag) / (1 - lag), out = 1 - (1 - p) ** 3;
        if (!p) continue;
        c.strokeStyle = ink((1 - p) * 0.9); c.lineWidth = 9 * (1 - p) + 1;
        c.beginPath(); c.arc(x, y, 12 + out * 92, 0, 6.283); c.stroke();
      }
      const pop = Math.min(1, q.t * 9) * Math.min(1, (1 - q.t) * 6);
      c.fillStyle = "#fff"; c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 8; c.shadowOffsetY = 2;
      c.beginPath(); c.arc(x, y, 12 * pop, 0, 6.283); c.fill();
      c.shadowColor = "transparent"; c.fillStyle = ink(1);
      c.beginPath(); c.arc(x, y, 7.5 * pop, 0, 6.283); c.fill();
    }
  });
}

/** Printed dots that swell towards one corner and breathe a little. */
function startHalftone(canvas: HTMLCanvasElement, o: Opts) {
  const c = canvas.getContext("2d")!, step = 17;
  let W = 0, H = 0;
  return loop(canvas, 2, o.still, (w, h, r) => { W = w; H = h; c.setTransform(r, 0, 0, r, 0, 0); }, (t) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = o.color;
    c.beginPath();
    for (let j = 0, y = 0; y < H + step; j++, y = (j * step) / 1.4142) for (let x = j % 2 ? step / 1.4142 : 0; x < W + step; x += step * 1.4142) {
      const f = (x / W) * 0.45 + (y / H) * 0.75 - 0.42 + Math.sin(x / 260 + t * 0.35 * (o.speed / 100)) * 0.06;
      const k = Math.min(1, Math.max(0, f)) * step * 0.82 * (0.35 + o.amount / 90);
      if (k > 0.5) { c.moveTo(x + k, y); c.arc(x, y, k, 0, 6.283); }
    }
    c.fill();
  });
}

function startParticles(canvas: HTMLCanvasElement, o: Opts) {
  const c = canvas.getContext("2d")!;
  const [r, g, b] = rgb(o.color);
  const ink = (a: number) => `rgba(${r},${g},${b},${a})`;
  const sp = o.speed / 100;
  const R = Math.random;
  let W = 0, H = 0, ps: P[] = [];
  const density: Partial<Record<Effect, number>> = { rain: 5, snow: 4, stars: 6, fireflies: 0.9, petals: 1, bubbles: 0.9, dust: 2.4 };
  const make = (): P => ({ x: R() * (W + 200) - 100, y: R() * H, z: 0.25 + R() * 0.75, a: R() * 6.283, v: R(), s: R() });

  // Soft round sprites are drawn once and stamped, which is far cheaper than shadowBlur.
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const d = dot.getContext("2d")!;
  const gr = d.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, ink(1));
  gr.addColorStop(o.effect === "fireflies" ? 0.16 : 0.4, ink(o.effect === "fireflies" ? 0.55 : 0.7));
  gr.addColorStop(1, ink(0));
  d.fillStyle = gr;
  d.fillRect(0, 0, 64, 64);
  const stamp = (x: number, y: number, rad: number, a: number) => {
    c.globalAlpha = a;
    c.drawImage(dot, x - rad, y - rad, rad * 2, rad * 2);
  };
  let shoot = { x: 0, y: 0, life: 0, wait: 3 };

  const draw = (t: number, dt: number) => {
    c.clearRect(0, 0, W, H);
    c.globalAlpha = 1;
    const s = dt * sp;
    switch (o.effect) {
      case "rain":
        c.lineCap = "round";
        for (const p of ps) {
          const v = 620 + 900 * p.z;
          p.y += v * s;
          p.x -= v * 0.11 * s;
          if (p.y > H + 40) { p.y = -40 - R() * 60; p.x = R() * (W + 160); }
          const len = 9 + 24 * p.z;
          c.strokeStyle = ink(0.1 + 0.34 * p.z * p.z);
          c.lineWidth = 0.6 + 0.9 * p.z;
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.lineTo(p.x + len * 0.11, p.y - len);
          c.stroke();
        }
        break;
      case "snow":
        for (const p of ps) {
          p.y += (18 + 62 * p.z) * s;
          p.x += Math.sin(t * (0.4 + p.v) + p.a) * 16 * p.z * s;
          if (p.y > H + 12) { p.y = -12; p.x = R() * W; }
          stamp(p.x, p.y, 1.2 + 4 * p.z * p.z, 0.35 + 0.6 * p.z);
        }
        break;
      case "stars":
        for (const p of ps) {
          const tw = 0.55 + 0.45 * Math.sin(t * sp * (0.6 + 2 * p.v) + p.a);
          const big = p.s > 0.93;
          stamp(p.x, p.y, big ? 2.6 : 0.7 + p.z, (big ? 0.95 : 0.25 + 0.55 * p.z) * tw);
        }
        shoot.wait -= s;
        if (shoot.wait < 0) shoot = { x: R() * W, y: R() * H * 0.4, life: 1, wait: 4 + R() * 7 };
        if (shoot.life > 0) {
          shoot.life -= s * 1.3;
          shoot.x += 620 * s;
          shoot.y += 250 * s;
          const tail = c.createLinearGradient(shoot.x, shoot.y, shoot.x - 130, shoot.y - 52);
          tail.addColorStop(0, ink(Math.max(0, shoot.life)));
          tail.addColorStop(1, ink(0));
          c.globalAlpha = 1;
          c.strokeStyle = tail;
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(shoot.x, shoot.y);
          c.lineTo(shoot.x - 130, shoot.y - 52);
          c.stroke();
        }
        break;
      case "fireflies":
        for (const p of ps) {
          p.x += Math.cos(t * 0.35 + p.a) * 22 * s;
          p.y += Math.sin(t * 0.5 + p.a * 2) * 18 * s - 4 * s;
          if (p.y < -30) p.y = H + 30;
          stamp(p.x, p.y, 7 + 13 * p.z, Math.max(0, Math.sin(t * sp * (0.5 + p.v) + p.a)) * 0.95);
        }
        break;
      case "petals":
        for (const p of ps) {
          p.y += (26 + 40 * p.z) * s;
          p.x += (12 + 26 * Math.sin(t * 0.6 + p.a)) * s;
          if (p.y > H + 20) { p.y = -20; p.x = R() * W - 60; }
          c.save();
          c.translate(p.x, p.y);
          c.rotate(p.a + t * sp * (0.4 + p.v) * 0.8);
          c.scale(1, 0.45 + 0.5 * Math.abs(Math.sin(t * sp * (0.7 + p.v) + p.a)));
          const k = 5 + 8 * p.z;
          c.fillStyle = ink(0.45 + 0.5 * p.z);
          c.beginPath();
          c.moveTo(0, k);
          c.bezierCurveTo(-k * 1.1, k * 0.2, -k * 0.7, -k, 0, -k * 0.62);
          c.bezierCurveTo(k * 0.7, -k, k * 1.1, k * 0.2, 0, k);
          c.fill();
          c.restore();
        }
        break;
      case "bubbles":
        for (const p of ps) {
          p.y -= (20 + 46 * p.z) * s;
          const k = 4 + 26 * p.z * p.s;
          const x = p.x + Math.sin(t * 0.9 + p.a) * 9;
          if (p.y < -k * 2) { p.y = H + k * 2; p.x = R() * W; }
          c.strokeStyle = ink(0.42);
          c.lineWidth = 1;
          c.fillStyle = ink(0.05);
          c.beginPath();
          c.arc(x, p.y, k, 0, 6.283);
          c.fill();
          c.stroke();
          c.strokeStyle = ink(0.85);
          c.lineWidth = Math.max(1, k * 0.1);
          c.beginPath();
          c.arc(x, p.y, k * 0.7, 3.5, 4.4);
          c.stroke();
        }
        break;
      default: // dust
        for (const p of ps) {
          p.x += (5 + 12 * p.v) * s;
          p.y += Math.sin(t * 0.3 + p.a) * 7 * s;
          if (p.x > W + 12) p.x = -12;
          stamp(p.x, p.y, 1 + 2.6 * p.z, (0.16 + 0.5 * p.z) * (0.6 + 0.4 * Math.sin(t + p.a)));
        }
    }
  };
  return loop(canvas, 2, o.still, (w, h, ratio) => {
    W = w; H = h;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const n = Math.round(Math.min(900, ((w * h) / 10000) * (density[o.effect] ?? 2) * (o.amount / 50)));
    ps = Array.from({ length: n }, make);
  }, draw);
}

const FRAG = `precision highp float;uniform vec2 R;uniform float T,A,K;uniform vec3 C;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.02+7.1;a*=.5;}return s;}
vec3 hue(vec3 c,float a){const vec3 k=vec3(.57735);float s=sin(a),o=cos(a);return c*o+cross(k,c)*s+k*dot(k,c)*(1.-o);}
float bayer(vec2 p){p=mod(floor(p),4.);float r=0.;vec2 a=mod(p,2.),b=floor(p/2.);r=mod(a.x*2.+a.y*3.,4.)*4.+mod(b.x*2.+b.y*3.,4.);return (r+.5)/16.;}
void main(){vec2 f=gl_FragCoord.xy,u=f/R,q=(f-.5*R)/R.y;vec3 c=C;float a=0.;
if(K<.5){float x=q.x*1.3;for(int i=0;i<3;i++){float k=float(i);float w=.62+.13*k+.16*(fb(vec2(x*.9+k*3.,T*.06+k))-.5)*2.;float d=u.y-w;float ray=.55+.45*n(vec2(x*9.+k*5.+fb(vec2(x*2.,T*.1))*3.,T*.18));float b=smoothstep(-.02,.02,d+.02)*exp(-max(d,0.)*(5.-k))*ray;b+=smoothstep(-.16,.0,d)*(1.-step(0.,d))*.25;a+=b*(.62-.13*k);c=mix(c,hue(C,.55*k),.3);}a*=A*1.5;}
else if(K<1.5){vec2 p=q*1.7;float v=fb(p+vec2(T*.09,-T*.06));vec2 w=vec2(fb(p+v*2.2+T*.05),fb(p-v*2.+3.-T*.07));float z=fb(p+w*2.4);a=smoothstep(.28,.78,z)*A*1.5;c=mix(hue(C,-.7),hue(C,.8),smoothstep(.25,.75,w.x));}
else if(K<2.5){float px=max(2.,floor(R.y/260.));vec2 g=floor(f/px);vec2 p=(g*px-.5*R)/R.y;float v=fb(p*2.+vec2(T*.07,T*.04)+fb(p*1.5-T*.05)*1.6);v=smoothstep(.25,.85,v)*(.35+A*1.1);a=step(bayer(g),v)*.85;}
else{vec2 o=vec2(-.05,1.12);vec2 d=u-o;float an=atan(d.y,d.x*R.x/R.y);float b=n(vec2(an*11.+T*.10,T*.08))*.6+n(vec2(an*25.-T*.13,4.))*.4;b=smoothstep(.34,.92,b);a=b*exp(-length(d)*1.1)*A*3.2;}
a=clamp(a,0.,1.);gl_FragColor=vec4(clamp(c,0.,1.)*a,a);}`;

function startShader(canvas: HTMLCanvasElement, o: Opts) {
  const g = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!g) return () => {};
  const shader = (type: number, src: string) => {
    const s = g.createShader(type)!;
    g.shaderSource(s, src);
    g.compileShader(s);
    return s;
  };
  const p = g.createProgram()!;
  g.attachShader(p, shader(g.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}"));
  g.attachShader(p, shader(g.FRAGMENT_SHADER, FRAG));
  g.linkProgram(p);
  g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.bindAttribLocation(p, 0, "p");
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const at = (n: string) => g.getUniformLocation(p, n);
  const [r, gg, b] = rgb(o.color);
  g.uniform3f(at("C"), r / 255, gg / 255, b / 255);
  g.uniform1f(at("A"), o.amount / 100);
  g.uniform1f(at("K"), ["aurora", "plasma", "dither", "rays"].indexOf(o.effect));
  const T = at("T"), R = at("R");
  const stop = loop(canvas, o.effect === "dither" ? 1 : 0.75, o.still, () => {
    g.viewport(0, 0, canvas.width, canvas.height);
    g.uniform2f(R, canvas.width, canvas.height);
  }, (t) => {
    g.uniform1f(T, (t * o.speed) / 50 + 20);
    g.drawArrays(g.TRIANGLES, 0, 3);
  });
  return () => {
    stop();
    g.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
