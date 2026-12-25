// motion.ts - the motion layer, loaded only when prefers-reduced-motion is off.
// text and block reveals, counters, and the pointer micro-interactions. scrolling stays native,
// so it responds the instant the wheel or finger moves.
// every timing comes from src/motion/tokens.ts

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { duration, ease, stagger, reveal, interaction, counter, land } from "../motion/tokens";
import { finePointer } from "./env";

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
for (const [name, p] of Object.entries(ease)) CustomEase.create(name, p.join(","));

const startAt = `top ${Math.round(reveal.start * 100)}%`;

export type Motion = ReturnType<typeof initMotion>;

export function initMotion() {
  splitReveals();
  blockReveals();
  counters();
  landings();
  // opening a role moves everything below it
  document.querySelector(".roles")?.addEventListener("toggle", () => ScrollTrigger.refresh(), true);
  heroCorners();
  footerRise();
  flows();
  if (finePointer) {
    magnetic();
    tilt();
  }

  // fonts change line breaks and section heights
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return {
    gsap,
    ScrollTrigger,
    refresh: () => ScrollTrigger.refresh(),
  };
}

// headings and ledes rise in line by line from behind a mask
function splitReveals() {
  for (const el of document.querySelectorAll<HTMLElement>("[data-split]")) {
    SplitText.create(el, {
      type: "lines",
      mask: "lines",
      linesClass: "split-line",
      // lines keep words whole, so the text reads normally; "auto" would put aria-label on <p>, which aria prohibits
      aria: "none",
      autoSplit: true,
      onSplit(self: SplitText) {
        el.classList.add("is-split");
        return gsap.from(self.lines, {
          yPercent: 108,
          duration: duration.lg,
          ease: "out",
          stagger: stagger.line,
          scrollTrigger: { trigger: el, start: startAt, once: true },
        });
      },
    } as SplitText.Vars);
  }
}

function blockReveals() {
  const els = gsap.utils.toArray<HTMLElement>("[data-reveal]");
  ScrollTrigger.batch(els, {
    start: startAt,
    once: true,
    onEnter: (batch) => {
      // blocks a jump skipped past show at once, so the ones on screen never queue behind them
      const passed = batch.filter((el) => el.getBoundingClientRect().bottom <= 0);
      const visible = batch.filter((el) => !passed.includes(el));
      if (passed.length) gsap.set(passed, { opacity: 1, y: 0 });
      if (visible.length)
        gsap.to(visible, {
          opacity: 1,
          y: 0,
          duration: duration.md,
          ease: "out",
          stagger: { amount: Math.min(visible.length * stagger.item, duration.sm) },
          overwrite: "auto",
        });
    },
  });
}

function counters() {
  for (const el of document.querySelectorAll<HTMLElement>("[data-count]")) {
    const to = Number(el.dataset.count);
    const n = { v: 0 };
    el.textContent = "0";
    ScrollTrigger.create({
      trigger: el,
      start: startAt,
      once: true,
      onEnter: () =>
        gsap.to(n, {
          v: to,
          duration: counter.duration,
          ease: "out",
          onUpdate: () => (el.textContent = String(Math.round(n.v))),
        }),
    });
  }
}

// sections land: each starts lower by its overlap with the section above, then rises faster than the page until
// it sits on its landing line. the offset is set by hand and cleared once landed. measurements happen with the offsets cleared
function landings() {
  const items = [...document.querySelectorAll<HTMLElement>(".lands")].map((el) => ({
    el,
    d: 0,
    st: null as ScrollTrigger | null,
  }));
  // as low as it can start while its rounded corners still sit over the section above, not the page behind it
  const depth = (el: HTMLElement) => Math.max(0, (-parseFloat(getComputedStyle(el).marginTop) || 0) - land.radius);
  const apply = (it: (typeof items)[number], p: number) => {
    it.el.style.transform = p < 1 ? `translate3d(0, ${((1 - p) * it.d).toFixed(1)}px, 0)` : "";
    it.el.style.setProperty("--land-r", `${((1 - p) * land.radius).toFixed(1)}px`);
  };
  ScrollTrigger.addEventListener("refreshInit", () => {
    for (const it of items) {
      it.el.style.transform = "";
      it.d = depth(it.el);
    }
  });
  for (const it of items) {
    it.d = depth(it.el);
    it.st = ScrollTrigger.create({
      trigger: it.el,
      // from when its lowered top would enter the viewport, to when its real top reaches the landing point
      start: () => `top+=${it.d} bottom`,
      end: `top ${Math.round(land.end * 100)}%`,
      onUpdate: (self) => apply(it, self.progress),
      onRefresh: (self) => apply(it, self.progress),
    });
    apply(it, it.st.progress);
  }
}

// the hero's rounded bottom corners flatten as the next section comes up under them
function heroCorners() {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  if (!hero) return;
  const r = parseFloat(getComputedStyle(hero).borderBottomLeftRadius) || 0;
  gsap.fromTo(
    hero,
    { "--hero-r": `${r}px` },
    {
      "--hero-r": "0px",
      ease: "none",
      scrollTrigger: {
        trigger: hero,
        start: "bottom bottom",
        end: `bottom ${Math.round(land.end * 100)}%`,
        scrub: true,
      },
    }
  );
}

// the footer wordmark rises from behind the panel line, its gradient drifting as it goes. the end is capped at the
// page's max scroll, so it always finishes
function footerRise() {
  const word = document.querySelector<HTMLElement>(".footer-word span");
  const box = word?.parentElement;
  if (!word || !box) return;
  gsap.fromTo(
    word,
    { y: () => box.offsetHeight, backgroundPosition: "100% 0" },
    {
      y: 0,
      backgroundPosition: "0% 0",
      ease: "none",
      scrollTrigger: {
        trigger: box,
        start: "top bottom",
        end: () =>
          Math.min(
            box.getBoundingClientRect().top + scrollY - innerHeight * land.rise,
            ScrollTrigger.maxScroll(window)
          ),
        scrub: true,
        invalidateOnRefresh: true,
      },
    }
  );
}

// the isometric drawing assembles in order: each piece rises in, the dashed arcs draw toward the next one
function flows() {
  for (const svg of document.querySelectorAll<SVGSVGElement>("[data-flow]")) {
    const shapes = [...svg.querySelectorAll("[data-flow-step]")].filter((s) => !s.querySelector(".flow-arc"));
    // everything overlaps, and it starts as soon as the drawing enters the screen
    gsap
      .timeline({ scrollTrigger: { trigger: svg, start: "top bottom", once: true } })
      .from(shapes, { opacity: 0, y: 12, duration: duration.sm, stagger: stagger.item, ease: "out" }, 0)
      .from(svg.querySelectorAll("[data-flow-label]"), { opacity: 0, duration: duration.sm, stagger: stagger.item }, 0)
      .fromTo(
        svg.querySelectorAll("[data-flow-mask]"),
        { attr: { "stroke-dashoffset": 1 } },
        { attr: { "stroke-dashoffset": 0 }, duration: duration.sm, stagger: stagger.item, ease: "inOut" },
        duration.xs
      );
  }
}

// buttons lean toward the cursor and spring back
function magnetic() {
  for (const el of document.querySelectorAll<HTMLElement>("[data-magnetic]")) {
    const x = gsap.quickTo(el, "x", { duration: duration.md, ease: "out" });
    const y = gsap.quickTo(el, "y", { duration: duration.md, ease: "out" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      x(((e.clientX - r.left) / r.width - 0.5) * 2 * interaction.magnet);
      y(((e.clientY - r.top) / r.height - 0.5) * 2 * interaction.magnet);
    });
    el.addEventListener("pointerleave", () => {
      gsap.to(el, { x: 0, y: 0, duration: duration.lg, ease: "spring", overwrite: true });
    });
  }
}

// cards tilt toward the cursor; the glow inside follows it
function tilt() {
  for (const el of document.querySelectorAll<HTMLElement>("[data-tilt]")) {
    gsap.set(el, { transformPerspective: 900 });
    const rx = gsap.quickTo(el, "rotationX", { duration: duration.md, ease: "out" });
    const ry = gsap.quickTo(el, "rotationY", { duration: duration.md, ease: "out" });
    const glow = el.querySelector<HTMLElement>(".card-glow");
    const gx = glow && gsap.quickTo(glow, "x", { duration: duration.sm, ease: "out" });
    const gy = glow && gsap.quickTo(glow, "y", { duration: duration.sm, ease: "out" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      // big cards tilt less, so the edges don't swing far
      const k = interaction.tilt * Math.min(1, 420 / r.width);
      rx((0.5 - py) * k);
      ry((px - 0.5) * k);
      gx?.(e.clientX - r.left);
      gy?.(e.clientY - r.top);
    });
    el.addEventListener("pointerleave", () => {
      rx(0);
      ry(0);
    });
  }
}
