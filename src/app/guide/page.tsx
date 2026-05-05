"use client";

import {
  ArrowRight,
  BookOpenText,
  Bug,
  CalendarCheck2,
  Compass,
  FileText,
  Gauge,
  Lightbulb,
  Route,
  Sparkles,
  type LucideIcon
} from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/hooks/use-i18n";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

type GuideStep = {
  href: string;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  Icon: LucideIcon;
  accentClassName: string;
};

const guideSteps: GuideStep[] = [
  {
    href: "/scrapbook",
    titleKey: "guide.stepScrapbookTitle",
    descriptionKey: "guide.stepScrapbookDescription",
    Icon: BookOpenText,
    accentClassName: "border-cyan-300/45 bg-cyan-400/10 text-cyan-200"
  },
  {
    href: "/concepts",
    titleKey: "guide.stepConceptTitle",
    descriptionKey: "guide.stepConceptDescription",
    Icon: Lightbulb,
    accentClassName: "border-yellow-300/45 bg-yellow-400/10 text-yellow-200"
  },
  {
    href: "/roadmap",
    titleKey: "guide.stepRoadmapTitle",
    descriptionKey: "guide.stepRoadmapDescription",
    Icon: Route,
    accentClassName: "border-emerald-300/45 bg-emerald-400/10 text-emerald-200"
  },
  {
    href: "/specs",
    titleKey: "guide.stepSpecsTitle",
    descriptionKey: "guide.stepSpecsDescription",
    Icon: FileText,
    accentClassName: "border-sky-300/45 bg-sky-400/10 text-sky-200"
  },
  {
    href: "/calendar-tasks",
    titleKey: "guide.stepCalendarTitle",
    descriptionKey: "guide.stepCalendarDescription",
    Icon: CalendarCheck2,
    accentClassName: "border-violet-300/45 bg-violet-400/10 text-violet-200"
  },
  {
    href: "/debug",
    titleKey: "guide.stepDebugTitle",
    descriptionKey: "guide.stepDebugDescription",
    Icon: Bug,
    accentClassName: "border-red-300/45 bg-red-400/10 text-red-200"
  },
  {
    href: "/",
    titleKey: "guide.stepDashboardTitle",
    descriptionKey: "guide.stepDashboardDescription",
    Icon: Gauge,
    accentClassName: "border-accent/45 bg-accent/10 text-accent"
  }
];

export default function GuidePage() {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-line/60 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Compass className="size-4" aria-hidden="true" />
            {t("guide.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-ink sm:text-4xl">
            {t("guide.title")}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            {t("guide.description")}
          </p>
        </div>
      </header>

      <section className="panel-ring overflow-hidden rounded-lg bg-panel/80 backdrop-blur">
        <div className="grid gap-6 p-5 xl:grid-cols-[360px_minmax(0,1fr)] xl:p-6">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-accent">
              <Sparkles className="size-4" aria-hidden="true" />
              {t("guide.workflowTitle")}
            </p>
            <p className="mt-4 text-sm leading-7 text-muted">
              {t("guide.workflowDescription")}
            </p>
          </div>

          <div className="relative">
            <div
              className="absolute left-5 top-6 hidden h-[calc(100%-3rem)] w-px bg-line/70 md:block"
              aria-hidden="true"
            />
            <div className="grid gap-3">
              {guideSteps.map((step, index) => {
                const Icon = step.Icon;

                return (
                  <article
                    key={step.href}
                    className="relative grid gap-3 rounded-lg border border-line/60 bg-canvas/35 p-4 transition hover:border-accent/40 hover:bg-canvas/55 md:grid-cols-[56px_minmax(0,1fr)_auto]"
                  >
                    <div
                      className={`grid size-11 place-items-center rounded-lg border ${step.accentClassName}`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-line/60 bg-panel/70 px-2 py-1 text-[11px] font-semibold text-muted">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <h2 className="text-base font-semibold text-ink">
                          {t(step.titleKey)}
                        </h2>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-muted">
                        {t(step.descriptionKey)}
                      </p>
                    </div>
                    <Link
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line/70 px-3 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent"
                      href={step.href}
                    >
                      {t("guide.openStep")}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
