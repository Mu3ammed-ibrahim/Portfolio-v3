"use client";

import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { useRef, type ReactNode } from "react";
import { usePinnedTrack } from "@/features/work/hooks/use-pinned-track";

type WorkCarouselProps = {
  header: ReactNode;
  action: ReactNode;
  labels: { prev: string; next: string };
  total: number;
  children: ReactNode;
};

const buttonClass =
  "grid size-12 place-items-center border border-ink/35 text-ink transition-colors duration-300 hover:border-brand hover:text-brand active:scale-[0.98]";

/**
 * On desktop and portrait phones the section pins and vertical scroll drives the track sideways (see
 * usePinnedTrack). Everywhere else it's a native scroll-snap track, so touch, trackpad and keyboard
 * scrolling all work without JS. The buttons step it by one project either way.
 */
export function WorkCarousel({ header, action, labels, total, children }: WorkCarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const { step, reveal } = usePinnedTrack(track, { count, bar });

  return (
    <>
      <div data-outro="lift">
        <div className="flex flex-wrap items-end justify-between gap-6 max-sm:in-data-pinned:flex-nowrap">
          {header}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {/* The stage writes the current number straight to the DOM, once per project. */}
            <p aria-hidden dir="ltr" className="disp font-latin text-[26px] leading-none tabular-nums">
              <span ref={count}>01</span>
              <span className="text-ink-muted"> / {String(total).padStart(2, "0")}</span>
            </p>
            {/* Pinned on a phone these go: page scroll is the horizontal control there, and the same
                GitHub link already sits in the hero and the footer. */}
            <div className="flex flex-wrap items-center gap-3 max-sm:in-data-pinned:hidden">
              {action}
              {/* Held together so wrapping can never split prev from next. */}
              <div className="flex items-center gap-3">
                <button type="button" aria-label={labels.prev} onClick={() => step(false)} className={buttonClass}>
                  <CaretLeftIcon aria-hidden weight="bold" className="size-4 rtl:-scale-x-100" />
                </button>
                <button type="button" aria-label={labels.next} onClick={() => step(true)} className={buttonClass}>
                  <CaretRightIcon aria-hidden weight="bold" className="size-4 rtl:-scale-x-100" />
                </button>
              </div>
            </div>
          </div>
        </div>
        <span
          aria-hidden
          data-draw
          className="mt-6 mb-7 block h-px origin-left bg-divider rtl:origin-right max-sm:in-data-pinned:mt-5 max-sm:in-data-pinned:mb-5"
        >
          <span ref={bar} className="block h-full origin-left transform-[scaleX(0)] bg-brand rtl:origin-right" />
        </span>
      </div>

      <div data-outro="recede">
        <ul
          ref={track}
          // Horizontal swipes on the track stay native so scroll-snap keeps working under Lenis.
          data-lenis-prevent-horizontal
          onFocus={(event) => reveal(event.target)}
          // --shot is the height every mockup shares. A 16:9 and a 4:5 side by side are 2.578 times as
          // wide as they are tall, so capping the height by that ratio frames one project per screen.
          className="grid snap-x snap-mandatory auto-cols-[85%] grid-flow-col gap-6 overflow-x-auto overscroll-x-contain pb-6 [--shot:min(480px,calc((100vw-104px)/2.578))] [scrollbar-color:var(--brand)_transparent] [scrollbar-width:thin] data-pinned:snap-none data-pinned:overflow-visible max-sm:data-pinned:auto-cols-[clamp(252px,calc((100svh-330px)*0.8),82%)] max-sm:data-pinned:[touch-action:pan-y_pinch-zoom] max-sm:data-pinned:pb-0 sm:auto-cols-max lg:gap-10 lg:data-pinned:pb-0 lg:data-pinned:[--shot:max(260px,min(calc(100svh-345px),calc((100vw-104px)/2.578),calc((50vw+576px)/2.578)))]"
        >
          {children}
        </ul>
      </div>
    </>
  );
}
