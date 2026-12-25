// story.ts - the approach section. one step is current at a time and lights its path through the diagram.
// desktop: a static list driven by clicks, never by scroll, with the step's text under the diagram. phones: swipeable cards.
// with motion allowed, packets run along the lit edges

import type { Motion } from "./motion";
import { story as tokens } from "../motion/tokens";

const SVG_NS = "http://www.w3.org/2000/svg";

export default function mountStory(root: HTMLElement, motion: Motion | null) {
  const body = root.querySelector<HTMLElement>("[data-story-body]")!;
  const list = root.querySelector<HTMLElement>("[data-story-steps]")!;
  const steps = [...list.querySelectorAll<HTMLElement>(".story-step")];
  const caption = root.querySelector<HTMLElement>("[data-story-caption]")!;
  const svgs = [...root.querySelectorAll<SVGSVGElement>(".story-svg")];
  const mobile = matchMedia("(max-width: 960px)");

  let current = -1;
  let packets: { kill: () => void }[] = [];

  function runPackets(i: number) {
    packets.forEach((p) => p.kill());
    packets = [];
    if (!motion) return;
    const { gsap } = motion;
    const edges = steps[i].dataset.edges!.split(",");
    for (const svg of svgs) {
      if (!svg.getClientRects().length) continue;
      const layer = svg.querySelector("[data-packets]")!;
      edges.forEach((id, k) => {
        const path = svg.querySelector<SVGPathElement>(`[data-edge="${id}"]`);
        if (!path) return;
        const len = path.getTotalLength();
        const dot = document.createElementNS(SVG_NS, "circle");
        dot.setAttribute("r", "4");
        // hidden until its first update, or it waits out its delay at the svg origin
        dot.setAttribute("opacity", "0");
        dot.setAttribute("class", path.getAttribute("class")!.replace("sedge", "spacket"));
        layer.append(dot);
        const s = { t: 0 };
        const tw = gsap.to(s, {
          t: 1,
          duration: tokens.packetDuration,
          ease: "inOut",
          repeat: -1,
          repeatDelay: 0.35,
          // edges of one step play in sequence when they chain, together when they fan out
          delay: i === 3 ? k * 0.08 : k * tokens.packetDuration * 0.55,
          onUpdate: () => {
            const p = path.getPointAtLength(s.t * len);
            dot.setAttribute("cx", String(p.x));
            dot.setAttribute("cy", String(p.y));
            dot.setAttribute("opacity", String(Math.min(1, Math.sin(s.t * Math.PI) * 3)));
          },
        });
        packets.push({ kill: () => (tw.kill(), dot.remove()) });
      });
    }
  }

  function setStep(i: number) {
    if (i === current) return;
    current = i;
    steps.forEach((s, j) => {
      s.classList.toggle("is-active", j === i);
      s.querySelector("button")!.setAttribute("aria-pressed", String(j === i));
    });
    const nodes = new Set(steps[i].dataset.nodes!.split(","));
    const edges = new Set(steps[i].dataset.edges!.split(","));
    for (const svg of svgs) {
      svg.querySelectorAll<SVGElement>("[data-node]").forEach((el) => el.classList.toggle("is-on", nodes.has(el.dataset.node!)));
      svg.querySelectorAll<SVGElement>("[data-edge]").forEach((el) => el.classList.toggle("is-on", edges.has(el.dataset.edge!)));
    }
    caption.textContent = steps[i].querySelector(".story-body")!.textContent!.trim();
    runPackets(i);
  }

  body.classList.add("is-live");
  setStep(0);

  // phones: the card snapped into view is the current step
  const io = new IntersectionObserver(
    (entries) => {
      if (!mobile.matches) return;
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (hit) setStep(steps.indexOf(hit.target as HTMLElement));
    },
    { root: list, threshold: [0.6, 0.9] }
  );
  steps.forEach((s) => io.observe(s));

  steps.forEach((s, i) => {
    s.querySelector("button")!.addEventListener("click", () => {
      if (mobile.matches) {
        list.scrollTo({ left: s.offsetLeft - list.offsetLeft - parseFloat(getComputedStyle(list).paddingLeft), behavior: motion ? "smooth" : "auto" });
      }
      setStep(i);
    });
  });

  // pause the packets while the section is off screen
  if (!motion) return;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) runPackets(current);
    else packets.forEach((p) => p.kill());
  }).observe(root);
}
