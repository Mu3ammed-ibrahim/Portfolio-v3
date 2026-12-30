import { ActionLink } from "@/components/ActionLink";
import { RevealGroup } from "@/components/RevealGroup";
import { SectionHeading } from "@/components/SectionHeading";
import { ProjectCard } from "@/features/work/components/ProjectCard";
import { WorkCarousel } from "@/features/work/components/WorkCarousel";
import { projects } from "@/features/work/lib/projects";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { site } from "@/lib/site";

type WorkSectionProps = { t: Dictionary; locale: Locale };

export function WorkSection({ t, locale }: WorkSectionProps) {
  return (
    // overflow-clip, not hidden: a hidden box can still be scrolled by focus, which would jerk the
    // pinned track. While pinned (data-pinned, set by usePinnedTrack) the panel fills the viewport,
    // centred, with only the header's height kept clear on top; the negative scroll margin cancels the
    // page's header offset so nav links land exactly where the pin starts.
    <section
      id="work"
      className="group/work relative z-[1] overflow-clip data-pinned:-scroll-mt-18 data-pinned:flex data-pinned:min-h-svh data-pinned:items-center"
    >
      <RevealGroup className="wrap w-full pt-[calc(var(--cut)+56px)] pb-[calc(var(--cut)+48px)] group-data-pinned/work:pt-[76px] max-sm:group-data-pinned/work:pb-0">
        <WorkCarousel
          header={<SectionHeading stop={t.headingStop} eyebrow={t.work.rail}>{t.work.heading}</SectionHeading>}
          action={
            <ActionLink href={site.github} variant="outline" external>
              {t.work.viewAll}
            </ActionLink>
          }
          labels={{ prev: t.work.prev, next: t.work.next }}
          total={projects.length}
        >
          {projects.map((project, index) => (
            // Only the first project is on screen as the section enters; the rest arrive with the pan.
            <li key={project.slug} data-unveil={index === 0 ? 0.15 : undefined} className="snap-start">
              <ProjectCard project={project} t={t.work} locale={locale} />
            </li>
          ))}
        </WorkCarousel>
      </RevealGroup>
    </section>
  );
}
