"use client";

import { clsx } from "clsx";
import {
  BookOpenText,
  Bug,
  CalendarCheck2,
  FileText,
  Gamepad2,
  Home,
  Lightbulb,
  Map,
  Plus,
  Route,
  Search,
  Settings2,
  type LucideIcon
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/hooks/use-i18n";
import { useProjects } from "@/hooks/use-projects";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

type NavItem = {
  href: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
};

const navItems: NavItem[] = [
  { href: "/", labelKey: "nav.dashboard", icon: Home },
  { href: "/guide", labelKey: "nav.guide", icon: Map },
  { href: "/concepts", labelKey: "nav.concepts", icon: Lightbulb },
  { href: "/specs", labelKey: "nav.specs", icon: FileText },
  { href: "/roadmap", labelKey: "nav.roadmap", icon: Route },
  { href: "/calendar-tasks", labelKey: "nav.calendarTasks", icon: CalendarCheck2 },
  { href: "/debug", labelKey: "nav.debug", icon: Bug },
  { href: "/scrapbook", labelKey: "nav.scrapbook", icon: BookOpenText },
  { href: "/settings", labelKey: "nav.settings", icon: Settings2 }
];

function isActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === href;
  }

  return pathname.startsWith(href);
}

function NavLink({ item, compact = false }: { item: NavItem; compact?: boolean }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const active = isActive(pathname, item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={clsx(
        "group inline-flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-semibold transition",
        compact && "min-w-fit flex-1 justify-center px-3",
        active
          ? "border-accent/50 bg-accent/10 text-accent"
          : "border-transparent text-muted hover:border-line/70 hover:bg-ink/5 hover:text-ink dark:hover:bg-white/10"
      )}
    >
      <Icon
        className={clsx("size-4 shrink-0", active ? "text-accent" : "text-muted")}
        aria-hidden="true"
      />
      <span className="whitespace-nowrap">{t(item.labelKey)}</span>
    </Link>
  );
}

export function Sidebar() {
  const { t } = useI18n();
  const {
    projects,
    activeProject,
    activeProjectId,
    loading,
    saving,
    selectProject,
    createProject
  } = useProjects();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [coreExperience, setCoreExperience] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      await createProject({
        title: title.trim(),
        genre: genre.trim(),
        core_experience: coreExperience.trim()
      });
      setTitle("");
      setGenre("");
      setCoreExperience("");
      setModalOpen(false);
    } catch {
      // Toast is handled by the project hook.
    }
  }

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-line/60 bg-panel/90 px-4 py-5 backdrop-blur-xl lg:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="grid size-11 place-items-center rounded-lg bg-accent text-sm font-black text-black">
            GA
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-ink">GameArchitect</p>
            <p className="truncate text-xs text-muted">{t("app.tagline")}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 py-2 text-muted">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate text-sm">{t("common.search")}</span>
          <kbd className="ml-auto rounded border border-line/70 px-1.5 py-0.5 text-[10px] text-muted">
            /
          </kbd>
        </div>

        <nav className="mt-6 flex flex-1 flex-col gap-1">
          {navItems.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>

        <div className="space-y-3 rounded-lg border border-line/60 bg-canvas/50 p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">
                {activeProject?.title ?? t("common.projectNotSelected")}
              </p>
              <p className="truncate text-xs text-muted">
                {activeProject?.genre || t("common.activeProject")}
              </p>
            </div>
            <Link
              href="/settings"
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-accent/60 hover:text-accent"
              aria-label={t("common.projectSettings")}
            >
              <Settings2 className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <label className="block">
            <span className="sr-only">{t("common.selectProject")}</span>
            <select
              className="h-10 w-full rounded-lg border border-line/60 bg-panel px-3 text-sm font-medium text-ink outline-none transition focus:border-accent/60 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={loading || projects.length === 0}
              onChange={(event) => selectProject(event.target.value)}
              value={activeProjectId ?? ""}
            >
              {projects.length === 0 && (
                <option value="">{t("common.noProjects")}</option>
              )}
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
          </label>

          <button
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-ink px-3 text-sm font-semibold text-canvas transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black"
            disabled={saving}
            onClick={() => setModalOpen(true)}
            type="button"
          >
            <Plus className="size-4" aria-hidden="true" />
            {saving ? t("common.saving") : t("common.addProject")}
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line/60 bg-panel/90 backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-xs font-black text-black">
              GA
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">GameArchitect</p>
              <p className="truncate text-xs text-muted">
                {activeProject?.title ?? t("common.projectNotSelected")}
              </p>
            </div>
          </div>
          <button
            className="grid size-10 shrink-0 place-items-center rounded-lg border border-line/60 text-accent"
            aria-label={t("common.addProject")}
            onClick={() => setModalOpen(true)}
            type="button"
          >
            <Gamepad2 className="size-5" aria-hidden="true" />
          </button>
        </div>
        <nav className="flex gap-2 overflow-x-auto px-3 pb-3">
          {navItems.map((item) => (
            <NavLink key={item.href} item={item} compact />
          ))}
        </nav>
      </header>

      {modalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-4 backdrop-blur-sm">
          <form
            className="panel-ring w-full max-w-lg rounded-lg bg-panel p-5 shadow-focus"
            onSubmit={handleSubmit}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line/60 pb-4">
              <div>
                <p className="text-sm font-medium text-accent">{t("common.newProject")}</p>
                <h2 className="mt-1 text-xl font-semibold text-ink">
                  {t("common.addProject")}
                </h2>
              </div>
              <button
                className="rounded-lg border border-line/70 px-3 py-2 text-sm font-semibold text-muted transition hover:border-accent/60 hover:text-accent"
                onClick={() => setModalOpen(false)}
                type="button"
              >
                {t("common.close")}
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <label className="block">
                <span className="text-sm font-medium text-muted">{t("common.title")}</span>
                <input
                  className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Neon Forge"
                  required
                  value={title}
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-muted">{t("common.genre")}</span>
                <input
                  className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  onChange={(event) => setGenre(event.target.value)}
                  placeholder={t("common.genrePlaceholder")}
                  required
                  value={genre}
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-muted">
                  {t("common.coreExperience")}
                </span>
                <textarea
                  className="mt-2 min-h-28 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  onChange={(event) => setCoreExperience(event.target.value)}
                  placeholder={t("common.coreExperiencePlaceholder")}
                  required
                  value={coreExperience}
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                className="h-11 rounded-lg border border-line/70 px-4 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent"
                onClick={() => setModalOpen(false)}
                type="button"
              >
                {t("common.cancel")}
              </button>
              <button
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={saving}
                type="submit"
              >
                <Plus className="size-4" aria-hidden="true" />
                {saving ? t("common.saving") : t("common.save")}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
