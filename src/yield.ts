import { advanceAt, solveLine, type Advance } from "./solve";

/**
 * Letters near the pointer widen a little and the rest of their line gives
 * way, so every line keeps its width and nothing re-wraps. Without a mouse,
 * or with reduced motion, it stays an ordinary paragraph.
 */

const GAIN = 0.75; // extra width a letter wants right under the pointer
const REACH_X = 1.6; // em
const REACH_Y = 0.9; // em
const EASE = 9; // per second

type Letter = { el: HTMLElement; adv: Advance; x: number; m: number };
type Line = { y: number; width: number; letters: Letter[] };

export function startYield(root: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover)").matches) return;

  const text = (root.textContent ?? "").replace(/[ \n\t]+/g, " ").trim();
  // A line can break after a space or a hyphen, so those end each piece.
  const pieces = text.match(/[^ -]+[ -]?/g) ?? [];
  const spoken = document.createElement("span");
  spoken.className = "sr-only";
  spoken.textContent = text;
  const drawn = document.createElement("span");
  drawn.setAttribute("aria-hidden", "true");
  root.replaceChildren(spoken, drawn);

  let lines: Line[] = [];
  let size = 0;
  let laidOutAt = 0;
  const pointer = { x: 0, y: 0, on: false };
  let raf = 0;
  let last = 0;

  const measured = new Map<string, Advance>();
  const measure = () => {
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font-size:200px";
    root.append(probe);
    for (const ch of new Set(text.replaceAll(" ", ""))) {
      probe.textContent = ch;
      const [a, b, c] = ["50%", "100%", "150%"].map((s) => {
        probe.style.fontStretch = s;
        return probe.getBoundingClientRect().width / 200;
      });
      measured.set(ch, [a, b, c]);
    }
    probe.remove();
  };

  const layout = () => {
    if (root.clientWidth === laidOutAt) return;
    laidOutAt = root.clientWidth;
    const style = getComputedStyle(root);
    size = parseFloat(style.fontSize);
    const rest = parseFloat(style.fontStretch);

    // Let the browser wrap the pieces first, then freeze the lines it chose.
    drawn.replaceChildren(
      ...pieces.map((p) => {
        const s = document.createElement("span");
        s.textContent = p;
        return s;
      }),
    );
    const rows = new Map<number, string[]>();
    for (const s of drawn.children as HTMLCollectionOf<HTMLElement>)
      rows.set(s.offsetTop, [...(rows.get(s.offsetTop) ?? []), s.textContent ?? ""]);

    const blocks = [...rows.values()].map((words) => {
      const block = document.createElement("span");
      block.className = "lede-line";
      const letters: Letter[] = [];
      for (const ch of words.join("").trimEnd()) {
        if (ch === " ") {
          block.append(" ");
          continue;
        }
        const el = document.createElement("span");
        el.textContent = ch;
        block.append(el);
        letters.push({ el, adv: measured.get(ch)!, x: 0, m: 1 });
      }
      return { block, letters };
    });
    drawn.replaceChildren(...blocks.map((b) => b.block));

    const box = root.getBoundingClientRect();
    lines = blocks.map(({ block, letters }) => {
      const r = block.getBoundingClientRect();
      for (const l of letters) {
        const b = l.el.getBoundingClientRect();
        l.x = b.left + b.width / 2 - box.left;
      }
      return {
        y: r.top + r.height / 2 - box.top,
        width: letters.reduce((t, l) => t + advanceAt(l.adv, rest), 0),
        letters,
      };
    });
  };

  const frame = (t: number) => {
    const k = 1 - Math.exp(-EASE * Math.min((t - last) / 1000, 0.05));
    last = t;
    let moving = 0;
    for (const line of lines) {
      const dy = (pointer.y - line.y) / (REACH_Y * size);
      let changed = 0;
      for (const l of line.letters) {
        const dx = (pointer.x - l.x) / (REACH_X * size);
        const want = 1 + (pointer.on ? GAIN * Math.exp(-dx * dx - dy * dy) : 0);
        const d = (want - l.m) * k;
        l.m += d;
        changed = Math.max(changed, Math.abs(d));
      }
      if (changed < 0.0004) continue;
      moving = 1;
      const solved = solveLine(line.letters.map((l) => l.adv), line.letters.map((l) => l.adv[1] * l.m), line.width);
      line.letters.forEach((l, i) => (l.el.style.fontStretch = `${solved[i].toFixed(1)}%`));
    }
    raf = moving ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  root.addEventListener("pointermove", (e) => {
    const r = root.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.on = true;
    wake();
  });
  root.addEventListener("pointerleave", () => {
    pointer.on = false;
    wake();
  });

  measure();
  layout();
  new ResizeObserver(layout).observe(root);
}
