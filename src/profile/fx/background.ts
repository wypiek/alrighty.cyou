import type { Doc } from "@/lib/doc";

type Effect = Doc["bg"]["effect"];
type Opts = { effect: Effect; color: string; amount: number; speed: number; still?: boolean };
type P = { x: number; y: number; z: number; a: number; v: number; s: number };

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const SHADERS = new Set<Effect>(["aurora", "plasma", "dither", "rays"]);
export const CANVAS_EFFECTS = new Set<Effect>(["rain", "snow", "stars", "fireflies", "petals", "bubbles", "dust", ...SHADERS]);

/** Runs an effect on a canvas and hands back a way to stop it. */
export function startBackground(canvas: HTMLCanvasElement, o: Opts): () => void {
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
