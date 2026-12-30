"use client";

import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import { ScrollTrigger } from "@/lib/gsap";

type FaqItemProps = { index: number; question: string; answer: string };

// Opening an answer pushes Contact down, and ScrollTrigger doesn't notice on its own: without the
// refresh, Contact's reveals fire hundreds of pixels early.
//
// One refresh re-measures every trigger on the page and re-runs each invalidateOnRefresh callback,
// including the Work pin's width reads. Coalescing into a single frame means opening three answers
// costs one pass rather than three. Module-level on purpose: the burst spans sibling items.
let pendingRefresh = 0;
const remeasure = () => {
  if (pendingRefresh) return;
  pendingRefresh = requestAnimationFrame(() => {
    pendingRefresh = 0;
    ScrollTrigger.refresh();
  });
};

// Native <details>: keyboard, screen readers and find-in-page work without extra code.
export function FaqItem({ index, question, answer }: FaqItemProps) {
  return (
    <details
      onToggle={remeasure}
      // Where the browser can animate the panel's height, the layout is only final once it has.
      onTransitionEnd={(event) => {
        if (event.nativeEvent.pseudoElement === "::details-content") remeasure();
      }}
      className="group/faq smooth-details relative"
    >
      <summary
        data-reveal
        className="flex cursor-pointer list-none items-center gap-5 py-6 [&::-webkit-details-marker]:hidden"
      >
        <span
          aria-hidden
          className="disp font-latin w-9 shrink-0 text-[30px] text-transparent [-webkit-text-stroke:1px_var(--divider)]"
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <h3 className="disp text-[22px] leading-[1.05] transition-colors duration-300 group-hover/faq:text-brand rtl:text-lg rtl:leading-snug">
          {question}
        </h3>
        <PlusIcon
          aria-hidden
          className="ms-auto size-6 shrink-0 text-brand transition-transform duration-500 ease-out-expo group-open/faq:rotate-45"
        />
      </summary>
      <p className="max-w-[60ch] ps-14 pe-10 pb-7 text-[14.5px] leading-[1.75] text-ink-muted">{answer}</p>
      <span
        aria-hidden
        data-draw
        className="absolute inset-x-0 bottom-0 h-px origin-left bg-divider rtl:origin-right"
      />
    </details>
  );
}
