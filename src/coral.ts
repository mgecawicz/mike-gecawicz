import { buildTree } from "./tree";

/**
 * The header drawing: Collatz paths, joined where they meet, turning one way
 * when a number halves and the other when it triples. It grows in and settles
 * within about four seconds. After that nothing runs until the pointer or the
 * page moves, which stirs it for a moment.
 */

const BIGGEST = 60_000;
// Found by searching for a wide, sweeping shape.
const TURN_EVEN = 0.065;
const TURN_ODD = -0.1105;
const HEADING = -0.5;
const SWAY = 0.0028;
const GROW_SECONDS = 3.8;
const SETTLE_SECONDS = 1.1;
const STILL = 0.03;
const WEIGHTS = [0.5, 0.75, 1.1, 1.7, 2.5];

export function startCoral(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Seeded, so the drawing is the same on every visit. Small screens get fewer strands.
  const small = innerWidth < 800;
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const tree = buildTree(
    Array.from({ length: small ? 420 : 1000 }, () => 2 + Math.floor(random() * BIGGEST)),
  );
  const { parent, depth, maxDepth } = tree;
  const count = parent.length;
  const turn = Float32Array.from(tree.value, (v) => (v % 2 === 0 ? TURN_EVEN : TURN_ODD));
  const step = Float32Array.from(depth, (d) => 1 / (1 + d * 0.006));
  const angle = new Float32Array(count);
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const bend = new Float32Array(maxDepth + 1);

  // Thick limbs first, hairlines last, so each weight is a single stroke call.
  const buckets: number[][] = WEIGHTS.map(() => []);
  for (let i = 1; i < count; i++)
    buckets[Math.min(WEIGHTS.length - 1, Math.floor(Math.log(tree.traffic[i]) / 1.5))].push(i);

  const place = (time: number, sway: number) => {
    for (let d = 0; d <= maxDepth; d++) bend[d] = sway * Math.sin(time * 0.55 - d * 0.09);
    angle[0] = HEADING;
    x[0] = y[0] = 0;
    for (let i = 1; i < count; i++) {
      const p = parent[i];
      const a = (angle[i] = angle[p] + turn[i] + bend[depth[i]]);
      x[i] = x[p] + Math.cos(a) * step[i];
      y[i] = y[p] + Math.sin(a) * step[i];
    }
  };

  let w = 0;
  let h = 0;
  let scale = 1;
  let ox = 0;
  let oy = 0;
  const fit = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    place(0, 0);
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (let i = 0; i < count; i++) {
      x0 = Math.min(x0, x[i]); x1 = Math.max(x1, x[i]);
      y0 = Math.min(y0, y[i]); y1 = Math.max(y1, y[i]);
    }
    // Rooted at the left edge. On narrow screens it runs off the right instead of shrinking.
    const across = w / (x1 - x0);
    scale = Math.max(across, Math.min((h * 0.94) / (y1 - y0), across * 2.4));
    ox = -x0 * scale - 2;
    // Leave headroom for the drift; the lowest strands may run off the bottom.
    oy = Math.max(h * 0.13, (h - (y1 - y0) * scale) / 2) - y0 * scale;
  };

  const pointer = { x: 0, y: 0, want: 0, on: 0 };
  let ink = "";
  let grow = reduced ? 1 : 0; // 0 to 1
  let clock = 0;
  let stir = 1; // how much it's moving, 0 to 1

  const draw = () => {
    place(clock, SWAY);
    const reach = Math.min(w, h) * 0.3;
    for (let i = 0; i < count; i++) {
      x[i] = ox + x[i] * scale;
      y[i] = oy + y[i] * scale;
    }
    if (pointer.on > 0.002) {
      for (let i = 0; i < count; i++) {
        const dx = x[i] - pointer.x;
        const dy = y[i] - pointer.y;
        const push = pointer.on * 0.28 * Math.exp(-(dx * dx + dy * dy) / (reach * reach));
        x[i] += dx * push;
        y[i] += dy * push;
      }
    }
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    const front = (1 - (1 - grow) ** 2.4) * maxDepth;
    buckets.forEach((nodes, b) => {
      ctx.lineWidth = WEIGHTS[b];
      ctx.globalAlpha = 0.36 + b * 0.12;
      ctx.beginPath();
      let pen = -1;
      for (const i of nodes) {
        if (depth[i] > front) continue;
        const p = parent[i];
        if (p !== pen) ctx.moveTo(x[p], y[p]);
        ctx.lineTo(x[i], y[i]);
        pen = i;
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  };

  let raf = 0;
  let last = 0;
  let visible = false;
  const frame = (t: number) => {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    grow = Math.min(1, grow + dt / GROW_SECONDS);
    stir *= Math.exp(-dt / SETTLE_SECONDS);
    clock += dt * stir * 2;
    pointer.on += (pointer.want - pointer.on) * (1 - Math.exp(-4 * dt));
    draw();
    const moving = grow < 1 || stir > STILL || Math.abs(pointer.want - pointer.on) > 0.01;
    raf = moving && visible ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    if (raf || !visible || reduced) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const area = canvas.parentElement!;
  area.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.want = 1;
    stir = Math.max(stir, 0.6);
    wake();
  });
  area.addEventListener("pointerleave", () => {
    pointer.want = 0;
    wake();
  });
  addEventListener("scroll", () => {
    stir = Math.max(stir, 0.6);
    wake();
  }, { passive: true });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    wake();
  }).observe(canvas);

  const recolor = () => {
    ink = getComputedStyle(canvas).color;
    draw();
  };
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolor);
  new ResizeObserver(() => {
    fit();
    recolor();
  }).observe(canvas);
}
