import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { ProjectShot } from "@/features/work/components/ProjectShot";
import { nameLines, type Project } from "@/features/work/lib/projects";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

type ProjectCardProps = { project: Project; t: Dictionary["work"]; locale: Locale };

/**
 * One project per panel: its mockups at a shared height, then the caption. The name is the live link
 * and stretches over the whole panel via ::after; projects without one are plain presentation.
 */
export function ProjectCard({ project, t, locale }: ProjectCardProps) {
  const [primary, secondary] = nameLines(project.name, locale);

  return (
    <article className="group/card relative text-ink" data-cursor={project.liveHref ? t.live : undefined}>
      <div
        data-shots
        data-depth-scope
        className="grid gap-2 outline-offset-4 group-has-[a:focus-visible]/card:outline-2 group-has-[a:focus-visible]/card:outline-brand sm:flex"
      >
        {project.shots.map((shot) => (
          <ProjectShot
            key={shot.src}
            shot={shot}
            alt={`${primary.text}, ${t.devices[shot.device]}`}
            note={shot.device === "dashboard" ? t.sampleData : undefined}
          />
        ))}
      </div>

      {/* w-0 + min-w-full: the caption takes the shots' width and never sets the panel's own. */}
      <div className="mt-5 flex w-0 min-w-full flex-wrap items-center gap-x-10 gap-y-3 max-sm:in-data-pinned:mt-4">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
          {/* lang drives the display treatment; bdi orders mixed runs without flipping alignment. */}
          <h3 className="disp text-[clamp(26px,2.5vw,38px)] leading-none" lang={primary.lang}>
            {project.liveHref ? (
              <a
                href={project.liveHref}
                target="_blank"
                rel="noreferrer"
                className="outline-none! transition-colors duration-300 after:absolute after:inset-0 group-hover/card:text-brand"
              >
                <bdi>{primary.text}</bdi>
              </a>
            ) : (
              <bdi>{primary.text}</bdi>
            )}
          </h3>
          {secondary ? (
            <p className="disp text-[17px] leading-none text-ink-muted" lang={secondary.lang}>
              <bdi>{secondary.text}</bdi>
            </p>
          ) : null}
        </div>

        <p className="text-[14px] leading-snug text-ink-muted">{t.projects[project.slug]}</p>

        <ul className="flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <li key={tag} dir="ltr" className="meta border border-divider px-2 py-[5px] text-[10px] text-ink-muted">
              {tag}
            </li>
          ))}
        </ul>

        {project.liveHref ? (
          // Decorative twin of the name link, which already covers the panel.
          <span
            aria-hidden
            className="meta inline-flex items-center gap-2.5 text-[11px] font-bold text-brand max-sm:in-data-pinned:hidden"
          >
            {t.live}
            <ArrowUpRightIcon
              weight="bold"
              className="size-4 transition-transform duration-300 group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover/card:-translate-x-0.5"
            />
          </span>
        ) : null}
      </div>
    </article>
  );
}
