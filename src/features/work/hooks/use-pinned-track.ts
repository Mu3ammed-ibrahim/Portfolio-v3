import { useLenis } from "lenis/react";
import { useRef, type RefObject } from "react";
import { dragToScroll } from "@/features/work/lib/drag-to-scroll";
import { createTrackStage, type TrackStage } from "@/features/work/lib/track-stage";
import { MOTION_OK, MOTION_REDUCE, ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";

// Desktop and landscape arm. A height term is safe here: desktop chrome doesn't retract, so this
// query can't flip while someone is mid-pan. 650 because the panel's own bottom padding is what goes
// off-screen first, and a 1080p laptop at 125% scaling with a bookmarks bar is only ~696px tall.
const DESKTOP_PIN = `(min-width: 1024px) and (min-height: 650px) and ${MOTION_OK}`;
// Portrait phones pin too, but this arm deliberately carries no height term. Every iPhone straddles
// some pixel threshold between its small and large viewport (SE 548/647, mini 632/715, standard
// 665/750), so a `(min-height:)` here could flip the pin off the moment the address bar retracted,
// reverting the tween under the thumb. Width and orientation are the two things browser chrome
// cannot change. Landscape keeps the native swipe carousel: a pinned sideways pan in a 360px-tall
// viewport is unusable. 639.98px rather than range syntax, to match Tailwind's `max-sm:` everywhere.
const PHONE_PIN = `(max-width: 639.98px) and (orientation: portrait) and ${MOTION_OK}`;
// Shortest small viewport that still fits the narrowest card the layout allows. Measured once below
// rather than written into the query above, for the reason given there.
const PHONE_MIN_SVH = 640;

// Desktop panels are nearly a screen wide each, so the pan covers more ground than the wheel does.
const SCROLL_PER_PX = 0.75;
// Page scroll a phone card rests for while its laptop shot wipes to its phone shot.
const HOLD = 170;

// Diagonal wipe that uncovers the second shot, travelling with the reading direction. The slope
// matches the light in the mockups.
const wipe = (rtl: boolean, edge: number) => {
  const near = edge * 130 - 30;
  const far = edge * 130;
  return rtl
    ? `polygon(100% 0%, ${100 - far}% 0%, ${100 - near}% 100%, 100% 100%)`
    : `polygon(0% 0%, ${far}% 0%, ${near}% 100%, 0% 100%)`;
};

// window.innerHeight is the *large* viewport on iOS until the first scroll, so ask CSS for svh.
function smallViewportHeight() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;width:0;height:100svh;visibility:hidden";
  document.body.append(probe);
  const height = probe.offsetHeight;
  probe.remove();
  return height;
}

type Pan = {
  trigger: ScrollTrigger;
  /** Page scroll position at which a panel is parked. */
  scrollAt: (index: number) => number;
};

type HudRefs = { count: RefObject<HTMLElement | null>; bar: RefObject<HTMLElement | null> };

/**
 * Pins the Work section and drives the track sideways with vertical scroll, on desktop and on
 * portrait phones tall enough to fit a card. Everywhere else the track scrolls natively.
 * `step` moves by one project in either mode; `reveal` only acts while pinned.
 */
export function usePinnedTrack(track: RefObject<HTMLUListElement | null>, hud: HudRefs) {
  const lenis = useLenis();
  const pan = useRef<Pan | null>(null);
  const stage = useRef<TrackStage | null>(null);
  // Where our last programmatic glide is heading. Lenis's own targetScroll tracks the glide frame
  // by frame during scrollTo, so it can't answer "where will this end up".
  const destination = useRef(0);

  useGSAP(() => {
    const element = track.current;
    const section = element?.closest("section");
    if (!element || !section) return;

    const scene = createTrackStage(element, { count: hud.count.current, bar: hud.bar.current });
    stage.current = scene;

    // One pin, two gates. Returns the cleanup matchMedia runs when its arm stops matching.
    const pin = (arm: "desktop" | "phone") => {
      // Set before measuring: the flags switch the track to overflow-visible and trim the padding.
      element.scrollLeft = 0;
      element.dataset.pinned = "";
      section.dataset.pinned = "";
      scene.measure();

      const sign = scene.rtl ? 1 : -1;
      const phone = arm === "phone";
      const panels = Array.from(element.children);
      const render = () => {
        const travel = Math.abs(Number(gsap.getProperty(element, "x")));
        scene.report(travel);
        scene.light(travel);
      };

      // Durations are in pixels of page scroll, so the timeline reads as a scroll map.
      const timeline = gsap.timeline({ defaults: { ease: "none" }, onUpdate: render });
      if (phone) {
        panels.forEach((panel, index) => {
          timeline.addLabel(`panel-${index}`);
          const second = panel.querySelectorAll("[data-shot]")[1];
          if (second) {
            timeline.fromTo(
              second,
              { clipPath: wipe(scene.rtl, 0) },
              { clipPath: wipe(scene.rtl, 1), duration: HOLD },
              `+=${HOLD * 0.2}`,
            );
          }
          timeline.to({}, { duration: HOLD * 0.35 });
          if (index === panels.length - 1) return;
          timeline.to(element, {
            x: () => sign * scene.stopFor(index + 1),
            duration: Math.max(1, scene.stopFor(index + 1) - scene.stopFor(index)),
          });
        });
      } else {
        timeline.to(element, {
          x: () => sign * scene.distance(),
          duration: Math.max(1, scene.distance() * SCROLL_PER_PX),
        });
      }

      const length = () => (phone ? timeline.duration() : scene.distance() * SCROLL_PER_PX);
      const trigger = ScrollTrigger.create({
        animation: timeline,
        trigger: section,
        pin: true,
        start: "top top",
        end: () => `+=${length()}`,
        // A hard flick on a phone outruns a 1s scrub: the last card would still be easing as the
        // section unpins. Half the smoothing there; full on desktop, where Lenis smooths the input.
        scrub: phone ? 0.5 : 1,
        invalidateOnRefresh: true,
        // Everything below is measured with this pin's spacer in place, so it has to go first even
        // when a breakpoint change rebuilds it after the other sections' triggers.
        refreshPriority: 1,
        onRefreshInit: scene.measure,
        onRefresh: () => {
          scene.measure();
          render();
        },
      });
      render();

      const scrollAt = (index: number) => {
        const span = trigger.end - trigger.start;
        const progress = phone
          ? timeline.labels[`panel-${index}`] / timeline.duration()
          : scene.stopFor(index) / (scene.distance() || 1);
        return Math.round(trigger.start + span * progress);
      };
      pan.current = { trigger, scrollAt };
      const stopDrag = dragToScroll(
        element,
        sign,
        () => trigger,
        () => (trigger.end - trigger.start) / (scene.distance() || 1),
      );

      // matchMedia reverts the timeline and pin, but not these flags or the stage's inline styles.
      return () => {
        stopDrag();
        scene.reset();
        delete element.dataset.pinned;
        delete section.dataset.pinned;
        pan.current = null;
      };
    };

    const media = gsap.matchMedia();
    media.add(DESKTOP_PIN, () => pin("desktop"));
    // Shorter than that and there's no poster width that keeps the card's tag row on one line. Fall
    // back to the native swipe carousel rather than clip the panel.
    media.add(PHONE_PIN, () => (smallViewportHeight() < PHONE_MIN_SVH ? undefined : pin("phone")));

    const onNativeScroll = () => {
      if (pan.current) return;
      scene.measure();
      scene.report(Math.abs(element.scrollLeft));
    };
    if (!pan.current) onNativeScroll();
    element.addEventListener("scroll", onNativeScroll, { passive: true });

    // StrictMode double-invokes effects in dev; without this the second pass stacks a second pin.
    return () => {
      element.removeEventListener("scroll", onNativeScroll);
      media.kill();
    };
  });

  const glideTo = (target: number) => {
    destination.current = target;
    if (lenis) lenis.scrollTo(target);
    else window.scrollTo({ top: target, behavior: "smooth" });
  };

  // Stops are uneven (a two-laptop panel is wider), so stepping walks the list of stops.
  const step = (forward: boolean) => {
    const element = track.current;
    const scene = stage.current;
    const current = pan.current;
    if (!element || !scene) return;
    if (!current) scene.measure();

    const stops = Array.from({ length: scene.count() }, (_, index) =>
      current ? current.scrollAt(index) : scene.stopFor(index),
    );
    // Mid-glide, step from where the glide is heading rather than where it is, so quick repeat
    // clicks each move a full project instead of adding to a half-finished glide.
    const position = !current
      ? Math.abs(element.scrollLeft)
      : lenis?.isScrolling === "smooth"
        ? destination.current
        : (lenis?.scroll ?? window.scrollY);
    // Above the pin the first project is already on show, so "next" means the second.
    const from = Math.max(position, stops[0]);
    const target = forward
      ? stops.find((stop) => stop > from + 4)
      : stops.findLast((stop) => stop < from - 4);
    if (target === undefined) return;

    if (current) return glideTo(target);
    element.scrollTo({
      left: scene.rtl ? -target : target,
      behavior: window.matchMedia(MOTION_REDUCE).matches ? "auto" : "smooth",
    });
  };

  // Tabbing to an off-screen project scrolls the page to the point where it is parked in view.
  const reveal = (target: Element) => {
    const current = pan.current;
    const item = target.closest("li");
    if (!current || !item || !track.current) return;
    const rect = target.getBoundingClientRect();
    if (rect.left >= 0 && rect.right <= window.innerWidth) return;
    glideTo(current.scrollAt(Array.from(track.current.children).indexOf(item)));
  };

  return { step, reveal };
}
