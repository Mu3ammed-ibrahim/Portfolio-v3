"use client";

import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { EASE_OUT, MOTION_OK, gsap, useGSAP } from "@/lib/gsap";

type Mover = { x: gsap.QuickToFunc; y: gsap.QuickToFunc };

const PRECISE_POINTER = `(hover: hover) and (pointer: fine) and ${MOTION_OK}`;
// How far a magnetic control leans toward the pointer. Small, so its edge never slips from under it.
const PULL = 0.18;

const closest = (event: PointerEvent, selector: string) =>
  event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;

/**
 * Everything that answers the mouse, from one set of listeners. Touch and reduced motion never run
 * it, and nothing here is needed to use the page. Markup opts in:
 *   data-magnetic      the control leans toward the pointer
 *   data-depth-scope   [data-depth="px"] layers inside drift by up to that much
 *   data-spotlight     receives --mx / --my for a light that follows the pointer
 *   data-cursor="…"    shows a label beside the pointer
 */
export function PointerEffects() {
  const tag = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(PRECISE_POINTER, () => {
      const box = tag.current;
      const text = label.current;
      if (!box || !text) return;

      const movers = new WeakMap<HTMLElement, Mover>();
      const moverFor = (element: HTMLElement, duration: number) => {
        let mover = movers.get(element);
        if (!mover) {
          mover = {
            x: gsap.quickTo(element, "x", { duration, ease: "power3.out" }),
            y: gsap.quickTo(element, "y", { duration, ease: "power3.out" }),
          };
          movers.set(element, mover);
        }
        return mover;
      };
      const settle = (element: HTMLElement, duration: number) => {
        const mover = moverFor(element, duration);
        mover.x(0);
        mover.y(0);
      };

      let magnet: HTMLElement | null = null;
      let scene: HTMLElement | null = null;
      let labelled: HTMLElement | null = null;
      const layers = (scope: HTMLElement) => scope.querySelectorAll<HTMLElement>("[data-depth]");

      gsap.set(box, { autoAlpha: 0, clipPath: "inset(0% 100% 0% 0%)" });
      const follow = moverFor(box, 0.35);
      // Kept clear of the right edge, where the label would run off screen.
      const tagX = (clientX: number) => Math.min(clientX, window.innerWidth - box.offsetWidth - 12);

      // Runs on pointerover too: scrolling changes what sits under a still pointer.
      const track = (event: PointerEvent) => {
        const nextMagnet = closest(event, "[data-magnetic]");
        if (magnet && magnet !== nextMagnet) settle(magnet, 0.5);
        magnet = nextMagnet;

        const nextScene = closest(event, "[data-depth-scope]");
        if (scene && scene !== nextScene) layers(scene).forEach((layer) => settle(layer, 1));
        scene = nextScene;

        const nextLabelled = closest(event, "[data-cursor]");
        if (nextLabelled === labelled) return;
        if (nextLabelled) {
          text.textContent = nextLabelled.dataset.cursor ?? "";
          // Appear at the pointer instead of flying in from the last place it was used.
          if (!labelled) {
            const x = tagX(event.clientX);
            follow.x(x, x);
            follow.y(event.clientY, event.clientY);
          }
          gsap.to(box, { autoAlpha: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, ease: EASE_OUT, overwrite: "auto" });
        } else {
          gsap.to(box, { autoAlpha: 0, clipPath: "inset(0% 100% 0% 0%)", duration: 0.25, ease: EASE_OUT, overwrite: "auto" });
        }
        labelled = nextLabelled;
      };

      const onMove = (event: PointerEvent) => {
        track(event);
        const { clientX, clientY } = event;
        follow.x(tagX(clientX));
        follow.y(clientY);

        if (magnet) {
          const rect = magnet.getBoundingClientRect();
          const mover = moverFor(magnet, 0.5);
          // The rect already includes the current lean; take it out so the pull doesn't feed itself.
          const x = Number(gsap.getProperty(magnet, "x"));
          const y = Number(gsap.getProperty(magnet, "y"));
          mover.x((clientX - (rect.left - x + rect.width / 2)) * PULL);
          mover.y((clientY - (rect.top - y + rect.height / 2)) * PULL);
        }
        if (scene) {
          const rect = scene.getBoundingClientRect();
          const x = ((clientX - rect.left) / rect.width) * 2 - 1;
          const y = ((clientY - rect.top) / rect.height) * 2 - 1;
          layers(scene).forEach((layer) => {
            const amount = Number(layer.dataset.depth);
            const mover = moverFor(layer, 1);
            mover.x(-x * amount);
            mover.y(-y * amount);
          });
        }
        const lit = closest(event, "[data-spotlight]");
        if (lit) {
          const rect = lit.getBoundingClientRect();
          lit.style.setProperty("--mx", `${clientX - rect.left}px`);
          lit.style.setProperty("--my", `${clientY - rect.top}px`);
        }
      };

      const onLeave = () => {
        if (magnet) settle(magnet, 0.5);
        if (scene) layers(scene).forEach((layer) => settle(layer, 1));
        gsap.to(box, { autoAlpha: 0, duration: 0.2, overwrite: "auto" });
        magnet = scene = labelled = null;
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerover", track, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      return () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerover", track);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      };
    });
  });

  return (
    <div
      ref={tag}
      aria-hidden
      // Placed physically (left/top), because it follows clientX in both reading directions.
      className="pointer-events-none invisible fixed pointer-coarse:hidden top-0 left-0 z-40"
    >
      <span className="meta mt-5 ml-5 flex items-center gap-2.5 bg-brand px-4 py-3 text-[11px] font-bold whitespace-nowrap text-ground">
        <span ref={label} />
        <ArrowUpRightIcon weight="bold" className="size-4 rtl:-scale-x-100" />
      </span>
    </div>
  );
}
