"use client";

import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  Gamepad2,
  Lightbulb,
  Save,
  Sparkles,
  Target
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/hooks/use-i18n";
import { useProjects } from "@/hooks/use-projects";
import { useSpecifications } from "@/hooks/use-specifications";
import { useTasks } from "@/hooks/use-tasks";
import { InlineAlert } from "@/hooks/use-toast";
import type { Specification, Task } from "@/lib/supabase/types";

function EmptyProjectState() {
  const { t } = useI18n();

  return (
    <div className="panel-ring rounded-lg bg-panel/80 p-8 text-center backdrop-blur">
      <Gamepad2 className="mx-auto size-10 text-accent" aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-semibold text-ink">
        {t("dashboard.emptyTitle")}
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted">
        {t("dashboard.emptyDescription")}
      </p>
    </div>
  );
}

function getSpecificationProgress(specificationId: string, tasks: Task[]) {
  const relatedTasks = tasks.filter((task) => task.specification_id === specificationId);
  const doneTasks = relatedTasks.filter((task) => task.status === "done");

  return relatedTasks.length === 0
    ? 0
    : Math.round((doneTasks.length / relatedTasks.length) * 100);
}

function specificationStatusLabelKey(status: Specification["status"]) {
  const labels = {
    draft: "specs.statusDraft",
    review: "specs.statusReview",
    approved: "specs.statusApproved",
    deprecated: "specs.statusDeprecated"
  } as const;

  return labels[status];
}

export default function DashboardPage() {
  const { t } = useI18n();
  const { activeProject, activeProjectId, loading, saving, error, updateProject } =
    useProjects();
  const {
    specifications,
    loading: specificationsLoading
  } = useSpecifications(activeProjectId);
  const { tasks, loading: tasksLoading } = useTasks({ projectId: activeProjectId });
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [coreExperience, setCoreExperience] = useState("");

  useEffect(() => {
    setTitle(activeProject?.title ?? "");
    setGenre(activeProject?.genre ?? "");
    setCoreExperience(activeProject?.core_experience ?? "");
  }, [activeProject]);

  const deprecatedSpecificationIds = useMemo(
    () =>
      new Set(
        specifications
          .filter((specification) => specification.status === "deprecated")
          .map((specification) => specification.id)
      ),
    [specifications]
  );
  const visibleSpecifications = useMemo(
    () =>
      specifications.filter(
        (specification) => specification.status !== "deprecated"
      ),
    [specifications]
  );
  const fixedSpecifications = useMemo(
    () =>
      visibleSpecifications.filter(
        (specification) => specification.status === "approved"
      ),
    [visibleSpecifications]
  );
  const reviewSpecifications = useMemo(
    () =>
      visibleSpecifications.filter(
        (specification) => specification.status === "review"
      ),
    [visibleSpecifications]
  );
  const dashboardTasks = useMemo(
    () =>
      tasks.filter(
        (task) =>
          !task.specification_id ||
          !deprecatedSpecificationIds.has(task.specification_id)
      ),
    [deprecatedSpecificationIds, tasks]
  );
  const completedTasks = dashboardTasks.filter((task) => task.status === "done").length;
  const blockedTasks = dashboardTasks.filter((task) => task.status === "blocked").length;
  const completionRate =
    dashboardTasks.length === 0
      ? 0
      : Math.round((completedTasks / dashboardTasks.length) * 100);
  const completedFixedSpecs = fixedSpecifications.filter((specification) => {
    return getSpecificationProgress(specification.id, dashboardTasks) === 100;
  }).length;
  const specificationCompletionRate =
    fixedSpecifications.length === 0
      ? 0
      : Math.round((completedFixedSpecs / fixedSpecifications.length) * 100);

  const nextTasks = useMemo(() => {
    return dashboardTasks
      .filter((task) => task.status !== "done")
      .sort((a, b) => {
        const left = a.due_date ?? "9999-12-31";
        const right = b.due_date ?? "9999-12-31";
        return left.localeCompare(right) || a.priority - b.priority;
      })
      .slice(0, 5);
  }, [dashboardTasks]);

  const recentSpecifications = useMemo(
    () => visibleSpecifications.slice(0, 4),
    [visibleSpecifications]
  );

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!activeProject) {
      return;
    }

    try {
      await updateProject(activeProject.id, {
        title: title.trim(),
        genre: genre.trim(),
        core_experience: coreExperience.trim()
      });
    } catch {
      // Toast is handled by the project hook.
    }
  }

  if (loading) {
    return (
      <div className="panel-ring rounded-lg bg-panel/80 p-8 text-muted">
        {t("common.loadingProjects")}
      </div>
    );
  }

  if (!activeProject) {
    return <EmptyProjectState />;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-line/60 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Sparkles className="size-4" aria-hidden="true" />
            {t("dashboard.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-ink sm:text-4xl">
            {t("dashboard.title")}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            {t("dashboard.description")}
          </p>
        </div>
        <form onSubmit={handleSave}>
          <button
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={saving}
            type="submit"
          >
            <Save className="size-4" aria-hidden="true" />
            {saving ? t("common.saving") : t("dashboard.saveBasic")}
          </button>
        </form>
      </header>

      {error && <InlineAlert message={error} />}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <Gamepad2 className="size-4 text-accent" aria-hidden="true" />
            {t("dashboard.selectedProject")}
          </p>
          <p className="mt-3 truncate text-2xl font-semibold text-ink">
            {activeProject.title}
          </p>
          <p className="mt-2 text-sm text-muted">
            {activeProject.genre || t("common.genreUnset")}
          </p>
        </div>
        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <FileText className="size-4 text-accent" aria-hidden="true" />
            {t("dashboard.confirmedSpecs")}
          </p>
          <p className="mt-3 text-3xl font-semibold text-ink">
            {specificationsLoading ? "..." : fixedSpecifications.length}
          </p>
          <p className="mt-2 text-sm text-muted">
            {t("dashboard.reviewSpecCount", {
              count: reviewSpecifications.length
            })}
          </p>
        </div>
        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <CheckCircle2 className="size-4 text-accent" aria-hidden="true" />
            {t("dashboard.specCompletion")}
          </p>
          <p className="mt-3 text-3xl font-semibold text-ink">
            {specificationsLoading || tasksLoading
              ? "..."
              : `${specificationCompletionRate}%`}
          </p>
          <p className="mt-2 text-sm text-muted">
            {t("dashboard.completedSpecCount", {
              completed: completedFixedSpecs,
              total: fixedSpecifications.length
            })}
          </p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink/5 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-accent progress-fill"
              style={{ width: `${specificationCompletionRate}%` }}
            />
          </div>
        </div>
        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <Target className="size-4 text-accent" aria-hidden="true" />
            {t("dashboard.taskCompletion")}
          </p>
          <p className="mt-3 text-3xl font-semibold text-ink">
            {tasksLoading ? "..." : `${completionRate}%`}
          </p>
          <p className="mt-2 text-sm text-muted">
            {t("dashboard.completedCount", {
              completed: completedTasks,
              total: dashboardTasks.length
            })}
          </p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink/5 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-accent progress-fill"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>
      </section>

      <section className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-accent">
              <Clock3 className="size-4" aria-hidden="true" />
              {t("dashboard.statusStrictness")}
            </p>
            <h2 className="mt-2 text-xl font-semibold text-ink">
              {t("dashboard.fixedOnlyProgress")}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
              {t("dashboard.statusStrictnessDescription")}
            </p>
          </div>
          <div className="grid gap-2 text-sm sm:grid-cols-3 lg:min-w-[520px]">
            <span className="status-badge status-badge-fixed justify-center px-3 py-2 text-sm">
              {t("dashboard.fixedSpecCount", {
                count: fixedSpecifications.length
              })}
            </span>
            <span className="status-badge status-badge-review justify-center px-3 py-2 text-sm">
              {t("dashboard.reviewSpecCount", {
                count: reviewSpecifications.length
              })}
            </span>
            <span className="status-badge status-badge-draft justify-center px-3 py-2 text-sm">
              {t("dashboard.blockedCount", { count: blockedTasks })}
            </span>
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <form
          className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur"
          onSubmit={handleSave}
        >
          <div className="border-b border-line/60 pb-5">
            <p className="text-sm font-medium text-accent">
              {t("dashboard.projectConcept")}
            </p>
            <h2 className="mt-2 text-xl font-semibold text-ink">
              {t("dashboard.projectBasic")}
            </h2>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-muted">{t("common.title")}</span>
              <input
                className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                onChange={(event) => setTitle(event.target.value)}
                value={title}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-muted">{t("common.genre")}</span>
              <input
                className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                onChange={(event) => setGenre(event.target.value)}
                value={genre}
              />
            </label>
            <label className="block md:col-span-2">
              <span className="text-sm font-medium text-muted">
                {t("common.coreExperience")}
              </span>
              <textarea
                className="mt-2 min-h-32 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm leading-6 text-ink outline-none transition focus:border-accent/60"
                onChange={(event) => setCoreExperience(event.target.value)}
                value={coreExperience}
              />
            </label>
          </div>
        </form>

        <aside className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Target className="size-4" aria-hidden="true" />
            {t("dashboard.nextTasks")}
          </p>
          <h2 className="mt-2 text-xl font-semibold text-ink">
            {t("dashboard.nextTasks")}
          </h2>
          <div className="mt-5 space-y-3">
            {nextTasks.length === 0 && (
              <p className="rounded-lg border border-line/60 bg-canvas/50 p-4 text-sm text-muted">
                {t("dashboard.noIncompleteTasks")}
              </p>
            )}
            {nextTasks.map((task) => (
              <div
                key={task.id}
                className="rounded-lg border border-line/60 bg-canvas/50 p-3"
              >
                <p className="text-sm font-semibold text-ink">{task.title}</p>
                <p className="mt-1 text-xs text-muted">
                  {task.due_date ?? t("common.dueDateUnset")} /{" "}
                  {t("common.priority")} {task.priority}
                </p>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <ClipboardList className="size-4" aria-hidden="true" />
            Specifications
          </p>
          <h2 className="mt-2 text-xl font-semibold text-ink">
            {t("dashboard.recentSpecs")}
          </h2>
          <div className="mt-5 space-y-3">
            {recentSpecifications.map((specification) => (
              <div
                key={specification.id}
                className="rounded-lg border border-line/60 bg-canvas/50 p-3"
              >
                <p className="text-sm font-semibold text-ink">{specification.title}</p>
                <p className="mt-1 text-xs text-muted">
                  {specification.category} /{" "}
                  {t(specificationStatusLabelKey(specification.status))}
                </p>
              </div>
            ))}
            {recentSpecifications.length === 0 && (
              <p className="rounded-lg border border-line/60 bg-canvas/50 p-4 text-sm text-muted">
                {t("dashboard.noSpecs")}
              </p>
            )}
          </div>
        </div>

        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Lightbulb className="size-4" aria-hidden="true" />
            Core Experience
          </p>
          <h2 className="mt-2 text-xl font-semibold text-ink">
            {t("dashboard.returnToCore")}
          </h2>
          <p className="mt-5 rounded-lg border border-accent/40 bg-accent/10 p-4 text-sm leading-7 text-ink">
            {activeProject.core_experience || t("dashboard.coreInputPrompt")}
          </p>
        </div>
      </section>
    </div>
  );
}
