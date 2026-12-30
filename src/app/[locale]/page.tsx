import { notFound } from "next/navigation";
import { AboutSection } from "@/features/about/components/AboutSection";
import { ContactSection } from "@/features/contact/components/ContactSection";
import { FaqSection } from "@/features/faq/components/FaqSection";
import { Hero } from "@/features/hero/components/Hero";
import { ServicesSection } from "@/features/services/components/ServicesSection";
import { PointerEffects } from "@/features/site-shell/components/PointerEffects";
import { SiteFooter } from "@/features/site-shell/components/SiteFooter";
import { SiteHeader } from "@/features/site-shell/components/SiteHeader";
import { StackSection } from "@/features/stack/components/StackSection";
import { StatsSection } from "@/features/stats/components/StatsSection";
import { WorkSection } from "@/features/work/components/WorkSection";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { SpeedInsights } from "@vercel/speed-insights/next"

export default async function PortfolioPage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <>
      <SiteHeader t={t} locale={locale} />
      <SpeedInsights/>
      <PointerEffects />
      <main>
        <Hero t={t} />
        <AboutSection t={t} />
        <ServicesSection t={t} />
        <StackSection t={t} />
        <WorkSection t={t} locale={locale} />
        <StatsSection t={t} />
        <FaqSection t={t} />
        <ContactSection t={t} />
      </main>
      <SiteFooter t={t} locale={locale} />
    </>
  );
}
