import { CompassToolIcon, ShieldCheckIcon, TrendUpIcon, UserFocusIcon } from "@phosphor-icons/react/dist/ssr";

type AboutPointsProps = { points: string[] };

// Paired with the dictionary's points by position.
const icons = [CompassToolIcon, UserFocusIcon, ShieldCheckIcon, TrendUpIcon];

export function AboutPoints({ points }: AboutPointsProps) {
  return (
    <ul className="flex flex-col">
      {points.map((point, index) => {
        const Icon = icons[index % icons.length];
        return (
          <li key={point} className="group/point relative text-[14px] text-ink">
            <div data-reveal={0.1 + index * 0.08} className="flex items-center gap-4 py-4">
              <Icon
                aria-hidden
                className="size-5 flex-none text-brand transition-transform duration-500 ease-out-expo group-hover/point:scale-125"
              />
              {point}
            </div>
            <span
              aria-hidden
              data-draw={0.1 + index * 0.08}
              className="absolute inset-x-0 bottom-0 h-px origin-left bg-divider in-[li:last-child]:hidden rtl:origin-right"
            />
          </li>
        );
      })}
    </ul>
  );
}
