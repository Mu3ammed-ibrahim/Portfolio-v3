import { RevealGroup } from "@/components/RevealGroup";
import { SectionBand } from "@/components/SectionBand";
import { stack } from "@/features/stack/lib/stack";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

type StackSectionProps = { t: Dictionary };

export function StackSection({ t }: StackSectionProps) {
  return (
    <SectionBand id="stack">
      <RevealGroup className="wrap flex flex-col gap-8 py-18 lg:flex-row lg:items-center lg:gap-14 lg:py-14">
        <div data-outro="start" className="flex-none">
          <h2 data-split className="disp text-[clamp(30px,2.4vw,36px)] rtl:text-[clamp(26px,2vw,30px)]">
            {t.stack.heading}
            <span className="text-brand">{t.headingStop}</span>
          </h2>
        </div>
        {/* Brand names read left-to-right in both languages */}
        <div data-outro="end" className="flex-1">
          <ul
            dir="ltr"
            data-cascade="0.1"
            className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between"
          >
            {stack.map(({ name, icon }) => (
              <li
                key={name}
                className="group/tool flex items-center gap-2.5 text-[13px] font-semibold text-ink-muted transition-colors duration-300 hover:text-ink"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden
                  className="size-5 flex-none fill-current transition-[scale,color] duration-500 ease-out-expo group-hover/tool:scale-125 group-hover/tool:text-brand"
                >
                  <path d={icon.path} />
                </svg>
                {name}
              </li>
            ))}
          </ul>
        </div>
      </RevealGroup>
    </SectionBand>
  );
}
