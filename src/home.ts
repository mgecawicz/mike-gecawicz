import { startCoral } from "./coral";
import { startYield } from "./yield";

const lede = document.querySelector<HTMLElement>(".lede");
if (lede) void document.fonts.load('440 100px "Anybody"').then(() => startYield(lede));

const coral = document.querySelector<HTMLCanvasElement>(".coral");
if (coral) startCoral(coral);

// Each demo mounts once, just before it scrolls into view.
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const el = e.target as HTMLElement;
      void import("./lab").then((m) => m.mountDemo(el, el.dataset.demo ?? ""));
    }
  },
  { rootMargin: "400px" },
);
document.querySelectorAll("[data-demo]").forEach((el) => io.observe(el));
