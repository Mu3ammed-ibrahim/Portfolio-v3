import { ScrollTrigger } from "@/lib/gsap";
import { INTRO_ID, whenIntroDone } from "@/lib/intro-gate";

const keyFor = (path: string) => `mo-scroll:${path}`;

// The EN/AR toggle remounts the layout without loading a page; only a real load restores.
let restored = false;

function savedPosition() {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (entry?.type !== "reload" && entry?.type !== "back_forward") return null;
  try {
    const saved = JSON.parse(sessionStorage.getItem(keyFor(location.pathname)) ?? "null");
    // At another width the same offset is a different place on the page.
    return saved?.width === window.innerWidth && saved.y > 0 ? (saved.y as number) : null;
  } catch {
    return null;
  }
}

function restore() {
  const y = savedPosition();
  // The intro locks the page while it covers it. Uncovered, a visitor who already scrolled wins.
  const covered = document.getElementById(INTRO_ID)?.dataset.intro === "play";
  const apply = () => window.scrollTo({ top: y ?? 0, behavior: "instant" });
  if (y !== null && (covered || window.scrollY <= 1)) {
    // Now, so the pinned gallery's scrub settles out of sight, and again as the intro lifts, in
    // case late fonts changed the page's height in between.
    apply();
    if (covered) whenIntroDone(apply);
  }
  // Back to the browser for in-app back/forward. Through ScrollTrigger, which caches the setting.
  ScrollTrigger.clearScrollMemory("auto");
}

/**
 * Returns visitors to where they were after a refresh. The browser's own restore can't: it glides
 * there under `scroll-behavior: smooth` and starts before the Work pin has added its scroll length,
 * so the pin's setup cuts it off near the top. Call it once the page's pins exist.
 */
export function rememberScroll() {
  if (!restored) {
    restored = true;
    restore();
  }

  const onPageHide = () => {
    try {
      const position = { y: Math.round(window.scrollY), width: window.innerWidth };
      sessionStorage.setItem(keyFor(location.pathname), JSON.stringify(position));
      // Stored with the history entry, so the next load of this page skips the browser's restore.
      history.scrollRestoration = "manual";
    } catch {
      // Storage is blocked: leave the browser's restore on.
    }
  };
  // Coming back from the back/forward cache keeps the page as it was, setting included.
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted) history.scrollRestoration = "auto";
  };
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("pageshow", onPageShow);
  return () => {
    window.removeEventListener("pagehide", onPageHide);
    window.removeEventListener("pageshow", onPageShow);
  };
}
