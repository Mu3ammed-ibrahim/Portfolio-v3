import Image from "next/image";
import type { Shot } from "@/features/work/lib/projects";
import { cn } from "@/lib/utils";

type ProjectShotProps = {
  shot: Shot;
  alt: string;
  /** Shown only where the crop cuts off the label printed in the artwork itself. */
  note?: string;
};

// The laptop frame is up to 1052px wide on desktop. On a pinned phone it is cropped to 4:5 around
// the screen, so the image is drawn wider than its frame. calc() keeps Next from reading a bare vw
// token and flooring the candidate list with it.
const sizes = {
  wide: "(min-width: 1024px) min(1060px, 69vw), (min-width: 640px) calc(69vw - 60px), calc(120vw + 1px)",
  tall: "(min-width: 1024px) min(480px, 31vw), (min-width: 640px) calc(31vw - 30px), calc(85vw - 41px)",
};

/**
 * One mockup in its frame. The nested layers each own one transform: [data-shot-media] is panned by
 * the track stage, [data-depth] follows the pointer, and the image itself zooms on hover.
 */
export function ProjectShot({ shot, alt, note }: ProjectShotProps) {
  const tall = shot.device === "phone";
  // The dashboard artwork carries a "Sample data" label by its edge, which the overscan that makes
  // room for drifting would crop. It holds still instead.
  const still = shot.device === "dashboard";

  return (
    <div
      data-shot
      className={cn(
        "relative flex-none overflow-hidden bg-surface sm:h-(--shot)",
        tall ? "aspect-4/5" : "aspect-video",
        "max-sm:in-data-pinned:col-start-1 max-sm:in-data-pinned:row-start-1 max-sm:in-data-pinned:aspect-4/5",
      )}
    >
      <div data-shot-media={still ? undefined : ""} className="absolute inset-0">
        <div data-depth={still ? undefined : 8} className={cn("absolute", still ? "inset-0" : "-inset-[2%]")}>
          <Image
            src={shot.src}
            alt={alt}
            fill
            sizes={tall ? sizes.tall : sizes.wide}
            className={cn(
              "object-cover transition-transform duration-1000 ease-out-expo group-hover/card:scale-[1.025]",
              // The laptop's screen sits right of centre in the scene.
              !tall && "max-sm:in-data-pinned:object-[83%_center]",
            )}
          />
        </div>
      </div>
      {/* The dark the light sweeps away: clear for its first third, solid by its last. Only the
          pinned track moves it, so it stays out of the way everywhere else. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden in-data-pinned:block rtl:-scale-x-100">
        <div
          data-shot-shade
          className="absolute inset-y-0 left-0 w-[300%] bg-[linear-gradient(105deg,transparent_36%,color-mix(in_srgb,var(--ground)_94%,transparent)_60%)]"
        />
      </div>
      {note ? (
        <p className="meta absolute start-3 bottom-3 hidden bg-ground/85 px-2 py-1 text-[10px] text-ink max-sm:in-data-pinned:block">
          {note}
        </p>
      ) : null}
    </div>
  );
}
