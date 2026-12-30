import { gsap } from "@/lib/gsap";

type Shot = { start: number; width: number; media: HTMLElement | null; shade: HTMLElement | null };
type Panel = { start: number; width: number; frame: HTMLElement | null; shots: Shot[] };

export type TrackHud = { count: HTMLElement | null; bar: HTMLElement | null };

const clamp01 = gsap.utils.clamp(0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);

// The media layer is drawn this much larger than its frame, which is what gives it room to drift.
const OVERSCAN = 1.08;
const DRIFT = 3.6;

/**
 * The mockups are all lit by one beam crossing a dark room, and the track plays on that: a shot
 * arrives dark, light sweeps over it from the reading side as it comes into view, and it dims again
 * as it leaves. Everything is derived from one number, how far the track has travelled, in
 * reading-direction pixels, so LTR and RTL share the maths and panning back plays it in reverse.
 */
export function createTrackStage(track: HTMLElement, hud: TrackHud) {
  const rtl = getComputedStyle(track).direction === "rtl";
  let panels: Panel[] = [];
  let viewport = 0;
  let inset = 0;
  let active = -1;

  const measure = () => {
    const box = track.getBoundingClientRect();
    const x = Number(gsap.getProperty(track, "x")) || 0;
    const scrolled = Math.abs(track.scrollLeft);
    // Relative to the track's own reading-start edge, so the current pan never skews a measurement.
    const place = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return { start: (rtl ? box.right - rect.right : rect.left - box.left) + scrolled, width: rect.width };
    };
    viewport = document.documentElement.clientWidth;
    inset = rtl ? viewport - box.right + x : box.left - x;
    panels = Array.from(track.children, (item) => ({
      ...place(item),
      frame: item.querySelector<HTMLElement>("[data-shots]"),
      shots: Array.from(item.querySelectorAll<HTMLElement>("[data-shot]"), (shot) => ({
        ...place(shot),
        media: shot.querySelector<HTMLElement>("[data-shot-media]"),
        shade: shot.querySelector<HTMLElement>("[data-shot-shade]"),
      })),
    }));
  };

  const distance = () => Math.max(0, track.scrollWidth - track.clientWidth);

  /** Counter and progress line; the only part that runs when the track scrolls natively. */
  const report = (travel: number) => {
    const middle = travel - inset + viewport / 2;
    const index = Math.max(0, panels.findLastIndex((panel) => panel.start <= middle));
    if (index !== active) {
      active = index;
      if (hud.count) hud.count.textContent = String(index + 1).padStart(2, "0");
    }
    const total = distance();
    if (hud.bar) hud.bar.style.transform = `scaleX(${total ? clamp01(travel / total) : 1})`;
  };

  const light = (travel: number) => {
    const toward = rtl ? 1 : -1;
    for (const panel of panels) {
      const left = inset + panel.start - travel;
      if (panel.frame) {
        const remaining = clamp01((left + panel.width) / (Math.min(panel.width, viewport) * 0.6));
        panel.frame.style.opacity = String(0.15 + 0.85 * smooth(remaining));
      }
      for (const shot of panel.shots) {
        const from = inset + shot.start - travel;
        const entered = (viewport - from) / Math.min(shot.width, viewport);
        const lit = smooth(clamp01((entered - 0.12) / 0.7));
        if (shot.shade) shot.shade.style.transform = `translateX(${(lit - 1) * 66.667}%)`;
        if (shot.media) {
          const offCentre = gsap.utils.clamp(-1, 1, (from + shot.width / 2 - viewport / 2) / viewport);
          shot.media.style.transform = `translateX(${offCentre * DRIFT * toward}%) scale(${OVERSCAN})`;
        }
      }
    }
  };

  const reset = () => {
    for (const panel of panels) {
      panel.frame?.style.removeProperty("opacity");
      for (const shot of panel.shots) {
        shot.shade?.style.removeProperty("transform");
        shot.media?.style.removeProperty("transform");
      }
    }
  };

  /** Where the track has to travel for a panel to sit at the reading edge. */
  const stopFor = (index: number) => Math.min(panels[index]?.start ?? 0, distance());

  return { rtl, measure, distance, report, light, reset, stopFor, count: () => panels.length };
}

export type TrackStage = ReturnType<typeof createTrackStage>;
