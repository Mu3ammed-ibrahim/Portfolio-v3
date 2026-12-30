import { useRef } from "react";
import { MOTION_OK, gsap, useGSAP } from "@/lib/gsap";
import { onIdle } from "@/lib/idle";
import { buildIntros, buildOutros } from "@/lib/section-motion";

/**
 * Plays the intros of the returned scope's descendants and the outros of the section around it; the
 * data attributes are listed in lib/section-motion.ts.
 * Nothing is hidden in CSS: with JS off or reduced motion on, content is simply visible.
 */
export function useReveal<T extends HTMLElement>() {
  const scope = useRef<T>(null);

  useGSAP(
    () => {
      // matchMedia reverts these tweens and splits (restoring the markup) if reduced motion turns on.
      gsap.matchMedia().add(MOTION_OK, (context) => {
        // Built in hydration, every section's splits and ScrollTrigger measurements land in one long
        // task. Waiting for the swap fonts lets SplitText measure final line breaks once instead of
        // re-splitting, and each section then builds in its own idle slot. context.add files the
        // late tweens and splits under this context, so they still revert with it.
        let cancelIdle = () => {};
        let cancelled = false;
        void document.fonts.ready.then(() => {
          if (cancelled) return;
          cancelIdle = onIdle(() =>
            context.add(() => {
              if (!scope.current) return;
              buildIntros(scope.current);
              const section = scope.current.closest("section");
              if (section) buildOutros(section);
            }),
          );
        });
        return () => {
          cancelled = true;
          cancelIdle();
        };
      });
    },
    { scope },
  );

  return scope;
}
