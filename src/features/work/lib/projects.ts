import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

/** Slugs are the contract with the dictionary: an entry with no `kind` fails typecheck. */
export type ProjectSlug = keyof Dictionary["work"]["projects"];

/**
 * Brand names are proper nouns, so they live here rather than in the dictionaries — a project is
 * called what it is called on both locales. The union requires at least one script; writing the
 * absent side as `?: undefined` rather than `?: string` makes it a discriminant TypeScript can
 * narrow on, which is what lets `nameLines` promise a non-empty result without a cast.
 */
export type ProjectName =
  | { latin: string; arabic?: string }
  | { latin?: undefined; arabic: string };

/** Laptop and dashboard shots are 16:9, phone shots 4:5; the frame takes its ratio from this. */
export type Shot = { src: string; device: keyof Dictionary["work"]["devices"] };

export type Project = {
  slug: ProjectSlug;
  /** In reading order. Pinned phones stack them in one frame and wipe from the first to the second. */
  shots: [Shot, ...Shot[]];
  tags: string[];
  name: ProjectName;
  /** Optional: a project without it renders as presentation rather than a dead link. */
  liveHref?: string;
};

/** One line of the name lockup, tagged with the script it is written in. */
export type NameLine = { text: string; lang: Locale };

/**
 * The reader's own script leads and the other sits beneath it; a project named in only one script
 * gets one line. Checking `latin === undefined` narrows the union to the Arabic-only member, so the
 * "at least one name" guarantee survives into the return type without a cast.
 */
export function nameLines(name: ProjectName, locale: Locale): [NameLine, ...NameLine[]] {
  if (name.latin === undefined) return [{ text: name.arabic, lang: "ar" }];
  const latin: NameLine = { text: name.latin, lang: "en" };

  if (name.arabic === undefined) return [latin];
  const arabic: NameLine = { text: name.arabic, lang: "ar" };

  return locale === "ar" ? [arabic, latin] : [latin, arabic];
}

// next/image caches by path for a month (see next.config.ts): replace a shot under a new filename.
const laptop = (name: string): Shot => ({ src: `/work/${name}-laptop.jpg`, device: "laptop" });
const phone = (name: string): Shot => ({ src: `/work/${name}-phone.jpg`, device: "phone" });

export const projects: Project[] = [
  {
    slug: "drphoto",
    shots: [laptop("drphoto"), phone("drphoto")],
    tags: ["Next.js", "Tailwind", "Bilingual"],
    name: { latin: "Dr.Photo" },
    liveHref: "https://www.dr-photograph.com/",
  },
  {
    slug: "alkham",
    shots: [laptop("alkham"), { src: "/work/alkham-dashboard.jpg", device: "dashboard" }],
    tags: ["Bilingual", "RTL", "Dashboard"],
    name: { latin: "Alkham", arabic: "الخام" },
  },
  {
    slug: "dhilal-alsharq",
    shots: [laptop("dhilal-alsharq"), phone("dhilal-alsharq")],
    tags: ["React", "Motion", "RTL"],
    name: { arabic: "ظلال الشرق" },
    liveHref: "https://shalal-sharq-dine.base44.app/",
  },
  {
    slug: "ghadarah",
    shots: [laptop("ghadarah"), phone("ghadarah")],
    tags: ["AR / EN / FR", "RTL"],
    name: { latin: "Ghadarah", arabic: "غضارة" },
    liveHref: "https://www.gnajd.com/ar",
  },
  {
    slug: "riwaq",
    shots: [laptop("riwaq"), phone("riwaq")],
    tags: ["Next.js", "Tailwind", "Motion"],
    name: { latin: "Riwaq" },
    liveHref: "https://cafe-landing-page-psi-roan.vercel.app/",
  },
  {
    slug: "kobonvip",
    shots: [laptop("kobonvip")],
    tags: ["Next.js", "Tailwind", "RTL"],
    name: { latin: "Kobon VIP", arabic: "كوبون VIP" },
    liveHref: "https://www.kobonvip.com/",
  },
];
