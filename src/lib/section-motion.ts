import { EASE_OUT, REVEAL_START, gsap } from "@/lib/gsap";
import { scrubWords, splitReveal } from "@/lib/text-motion";

/**
 * How sections arrive and leave. Markup opts in with data attributes, so sections stay server
 * components and each one picks the entrance that suits what it holds.
 *
 * Intros play once, on their own clock. A numeric value is a delay in seconds, for staggering:
 *   data-reveal   rises and fades in                 data-split   heading rises from a line mask
 *   data-unveil   uncovered by a diagonal edge       data-scrub   heading brightens word by word
 *   data-draw     a rule drawn from the reading side data-cascade children rise in sequence
 *   data-slide    a panel pushed in from the reading side
 *
 * Outros are tied to scroll and reverse with it, so nothing is lost by scrolling back:
 *   data-outro="lift | start | end | recede"
 *   data-uncover  content that settles into place from behind the section above
 *
 * Never put an intro and an outro on one element: both own its transform and opacity.
 */

const all = (root: ParentNode, selector: string) => gsap.utils.toArray<HTMLElement>(root.querySelectorAll(selector));
const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";
const delayOf = (value: string | undefined) => Number(value) || 0;
const onEnter = (trigger: Element) => ({ trigger, start: REVEAL_START, once: true });

// Same slope as the site's diagonal bands: the high corner sits at the reading end.
const diagonal = (rtl: boolean, edge: number, slope = 14) => {
  const low = edge * (100 + slope);
  const high = low - slope;
  const [left, right] = rtl ? [high, low] : [low, high];
  return `polygon(0% ${left}%, 100% ${right}%, 100% 101%, 0% 101%)`;
};

export function buildIntros(root: HTMLElement) {
  const rtl = isRtl(root);

  all(root, "[data-reveal]").forEach((item) => {
    gsap.from(item, {
      opacity: 0,
      y: 28,
      duration: 0.9,
      ease: EASE_OUT,
      delay: delayOf(item.dataset.reveal),
      scrollTrigger: onEnter(item),
    });
  });

  all(root, "[data-unveil]").forEach((item) => {
    gsap.fromTo(
      item,
      { clipPath: diagonal(rtl, 1), y: 40 },
      {
        clipPath: diagonal(rtl, 0),
        y: 0,
        duration: 1.2,
        ease: EASE_OUT,
        delay: delayOf(item.dataset.unveil),
        scrollTrigger: onEnter(item),
        // A leftover clip would crop focus rings and anything that later grows past the box.
        clearProps: "clipPath,transform",
      },
    );
  });

  all(root, "[data-draw]").forEach((item) => {
    gsap.from(item, {
      scaleX: 0,
      duration: 1.2,
      ease: EASE_OUT,
      delay: delayOf(item.dataset.draw),
      scrollTrigger: onEnter(item),
    });
  });

  all(root, "[data-cascade]").forEach((list) => {
    gsap.from(list.children, {
      opacity: 0,
      y: 22,
      duration: 0.8,
      ease: EASE_OUT,
      stagger: { amount: Math.min(0.5, list.children.length * 0.07) },
      delay: delayOf(list.dataset.cascade),
      scrollTrigger: onEnter(list),
      clearProps: "opacity,transform",
    });
  });

  all(root, "[data-slide]").forEach((panel) => {
    gsap.from(panel, {
      xPercent: rtl ? 70 : -70,
      duration: 1.3,
      ease: EASE_OUT,
      scrollTrigger: onEnter(root),
    });
  });

  all(root, "[data-split]").forEach(splitReveal);
  all(root, "[data-scrub]").forEach(scrubWords);

  // Slow, scrubbed depth that doesn't affect layout.
  all(root, "[data-scroll-transform]").forEach((item) => {
    const y = Number(item.dataset.scrollY) || 0;
    const scale = Number(item.dataset.scrollScale) || 1;
    if (y === 0 && scale === 1) return;
    gsap.fromTo(
      item,
      { y, scale },
      {
        y: -y,
        scale: 1,
        ease: "none",
        scrollTrigger: { trigger: item, start: "top bottom", end: "bottom top", scrub: 0.8, invalidateOnRefresh: true },
      },
    );
  });

  // Band wedges sit in the section's backdrop, outside the reveal scope, and grow from their corner.
  const section = root.closest("section");
  if (section) {
    all(section, "[data-wedge]").forEach((wedge) => {
      const start = wedge.dataset.wedge === "start";
      gsap.from(wedge, {
        scale: 0,
        transformOrigin: start === rtl ? "100% 100%" : "0% 100%",
        ease: "none",
        scrollTrigger: { trigger: wedge, start: "top 105%", end: "bottom 70%", scrub: 0.8 },
      });
    });
  }

  all(root, "[data-uncover]").forEach((item) => {
    gsap.from(item, {
      yPercent: -28,
      opacity: 0.2,
      ease: "none",
      // The parent, because this element's own box is what moves.
      scrollTrigger: { trigger: item.parentElement, start: "top bottom", end: "clamp(bottom bottom)", scrub: true },
    });
  });
}

const HEADER = 64;
// Where in-page links park a section; an outro must not have begun there.
const ANCHOR = 72;
// Leaving begins once a section's end has risen past this share of the viewport.
const LEAVE_AT = 0.7;

type OutroRange = { start?: string; end?: string };

export function buildOutros(section: HTMLElement, range: OutroRange = {}) {
  const items = all(section, "[data-outro]");
  if (items.length === 0) return;

  const forward = isRtl(section) ? -1 : 1;
  const exits: Record<string, gsap.TweenVars> = {
    lift: { y: -72 },
    start: { x: -72 * forward },
    end: { x: 72 * forward },
    recede: { scale: 0.93, y: -28 },
  };

  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      // A short section is already past LEAVE_AT when a nav link lands on it, so it waits until it
      // is scrolled on from there.
      start: () =>
        range.start ??
        (section.offsetHeight < window.innerHeight * LEAVE_AT - ANCHOR ? `top ${ANCHOR}px` : `bottom ${LEAVE_AT * 100}%`),
      end: range.end ?? `bottom ${HEADER}px`,
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });

  items.forEach((item) => {
    const exit = exits[item.dataset.outro ?? "lift"] ?? exits.lift;
    // The move leads and the fade trails it, so text stays readable for most of the way out.
    timeline
      .fromTo(item, { x: 0, y: 0, scale: 1 }, { ...exit, ease: "power1.in", duration: 1, immediateRender: false }, 0)
      .fromTo(item, { opacity: 1 }, { opacity: 0, ease: "power2.in", duration: 1, immediateRender: false }, 0);
  });
}
