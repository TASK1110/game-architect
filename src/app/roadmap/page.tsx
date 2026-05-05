"use client";

import { clsx } from "clsx";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleDot,
  Compass,
  FileText,
  Flag,
  Plus,
  Rocket,
  Sparkles,
  Trash2,
  Trophy,
  type LucideIcon
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { SpecificationDeleteDialog } from "@/components/specification-delete-dialog";
import { useDebugIssues } from "@/hooks/use-debug-issues";
import { useI18n } from "@/hooks/use-i18n";
import { useProjects } from "@/hooks/use-projects";
import { useSpecifications } from "@/hooks/use-specifications";
import { useTasks } from "@/hooks/use-tasks";
import { InlineAlert } from "@/hooks/use-toast";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import type { Specification, Task } from "@/lib/supabase/types";

const roadmapWidth = 1120;
const nodesPerRow = 4;
const roadmapTop = 130;
const rowHeight = 220;
const horizontalPadding = 145;

type RoadmapPoint = {
  x: number;
  y: number;
};

type SpecificationProgress = {
  total: number;
  done: number;
  percent: number;
};

type StatusMeta = {
  labelKey: TranslationKey;
  Icon: LucideIcon;
  color: string;
  className: string;
};

function getSpecificationProgress(specificationId: string, tasks: Task[]) {
  const relatedTasks = tasks.filter((task) => task.specification_id === specificationId);
  const doneTasks = relatedTasks.filter((task) => task.status === "done");
  const percent =
    relatedTasks.length > 0
      ? Math.round((doneTasks.length / relatedTasks.length) * 100)
      : 0;

  return {
    total: relatedTasks.length,
    done: doneTasks.length,
    percent
  } satisfies SpecificationProgress;
}

function getStatusMeta(status: Specification["status"]): StatusMeta {
  const meta = {
    draft: {
      labelKey: "roadmap.statusPlanning",
      Icon: Compass,
      color: "#94a3b8",
      className: "status-badge status-badge-draft"
    },
    review: {
      labelKey: "roadmap.statusDeveloping",
      Icon: Rocket,
      color: "#f59e0b",
      className: "status-badge status-badge-review"
    },
    approved: {
      labelKey: "roadmap.statusCompleted",
      Icon: CheckCircle2,
      color: "#45f3b6",
      className: "status-badge status-badge-fixed"
    },
    deprecated: {
      labelKey: "roadmap.statusParked",
      Icon: CircleDot,
      color: "#fb7185",
      className: "status-badge status-badge-obsolete"
    }
  } satisfies Record<Specification["status"], StatusMeta>;

  return meta[status];
}

function sortSpecifications(specifications: Specification[]) {
  return [...specifications].sort((left, right) => {
    if (left.sort_order !== right.sort_order) {
      return left.sort_order - right.sort_order;
    }

    return right.updated_at.localeCompare(left.updated_at);
  });
}

function getRoadmapGeometry(count: number) {
  const rows = Math.max(1, Math.ceil(Math.max(count, 1) / nodesPerRow));
  const height = roadmapTop * 2 + (rows - 1) * rowHeight;
  const points = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / nodesPerRow);
    const indexInRow = index % nodesPerRow;
    const rowItemCount = Math.min(nodesPerRow, count - row * nodesPerRow);
    const ratio = rowItemCount <= 1 ? 0.5 : indexInRow / (rowItemCount - 1);
    const visualRatio = row % 2 === 0 ? ratio : 1 - ratio;

    return {
      x: horizontalPadding + visualRatio * (roadmapWidth - horizontalPadding * 2),
      y: roadmapTop + row * rowHeight
    } satisfies RoadmapPoint;
  });

  return { height, points };
}

function getPathData(points: RoadmapPoint[]) {
  if (points.length === 0) {
    return "";
  }

  return points.slice(1).reduce((path, point, index) => {
    const previousPoint = points[index];
    const sameRow = previousPoint.y === point.y;

    if (sameRow) {
      const middleX = (previousPoint.x + point.x) / 2;
      return `${path} C ${middleX} ${previousPoint.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`;
    }

    return `${path} C ${previousPoint.x} ${previousPoint.y + 90}, ${point.x} ${
      point.y - 90
    }, ${point.x} ${point.y}`;
  }, `M ${points[0].x} ${points[0].y}`);
}

function getNodeProgressStyle(progress: number, color: string) {
  return {
    background: `conic-gradient(${color} ${progress * 3.6}deg, rgba(148, 163, 184, 0.22) 0deg)`
  };
}

export default function RoadmapPage() {
  const { t } = useI18n();
  const { activeProject, activeProjectId, loading: projectLoading } = useProjects();
  const {
    specifications,
    loading: specificationsLoading,
    saving,
    error: specificationsError,
    createSpecification,
    reorderSpecifications,
    deleteSpecification
  } = useSpecifications(activeProjectId);
  const { tasks, loading: tasksLoading, error: tasksError } = useTasks({
    projectId: activeProjectId
  });
  const {
    issues,
    loading: issuesLoading,
    error: issuesError
  } = useDebugIssues({
    projectId: activeProjectId
  });
  const [newStepTitle, setNewStepTitle] = useState("");
  const [deleteTargetSpecification, setDeleteTargetSpecification] =
    useState<Specification | null>(null);

  const orderedSpecifications = useMemo(
    () =>
      sortSpecifications(
        specifications.filter(
          (specification) => specification.status !== "deprecated"
        )
      ),
    [specifications]
  );
  const roadmapSpecificationIds = useMemo(
    () => new Set(orderedSpecifications.map((specification) => specification.id)),
    [orderedSpecifications]
  );
  const roadmapTasks = useMemo(
    () =>
      tasks.filter(
        (task) =>
          task.specification_id && roadmapSpecificationIds.has(task.specification_id)
      ),
    [roadmapSpecificationIds, tasks]
  );
  const geometry = useMemo(
    () => getRoadmapGeometry(orderedSpecifications.length),
    [orderedSpecifications.length]
  );
  const pathData = useMemo(() => getPathData(geometry.points), [geometry.points]);
  const progressBySpecification = useMemo(() => {
    return new Map(
      orderedSpecifications.map((specification) => [
        specification.id,
        getSpecificationProgress(specification.id, roadmapTasks)
      ])
    );
  }, [orderedSpecifications, roadmapTasks]);
  const highUnresolvedIssuesBySpecification = useMemo(() => {
    return issues.reduce<Record<string, number>>((grouped, issue) => {
      if (
        issue.specification_id &&
        issue.priority === "high" &&
        issue.status !== "fixed"
      ) {
        grouped[issue.specification_id] =
          (grouped[issue.specification_id] ?? 0) + 1;
      }

      return grouped;
    }, {});
  }, [issues]);
  const masterProgress = useMemo(() => {
    if (orderedSpecifications.length === 0) {
      return 0;
    }

    const total = orderedSpecifications.reduce((sum, specification) => {
      return sum + (progressBySpecification.get(specification.id)?.percent ?? 0);
    }, 0);

    return Math.round(total / orderedSpecifications.length);
  }, [orderedSpecifications, progressBySpecification]);
  const totalTasks = roadmapTasks.length;
  const completedTasks = roadmapTasks.filter((task) => task.status === "done").length;
  const loading =
    projectLoading || specificationsLoading || tasksLoading || issuesLoading;

  async function handleCreateStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!newStepTitle.trim()) {
      return;
    }

    try {
      await createSpecification({
        title: newStepTitle.trim(),
        category: "roadmap",
        content: "",
        status: "draft",
        sort_order: orderedSpecifications.length * 10
      });
      setNewStepTitle("");
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleMoveStep(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= orderedSpecifications.length) {
      return;
    }

    const nextOrder = [...orderedSpecifications];
    [nextOrder[index], nextOrder[nextIndex]] = [nextOrder[nextIndex], nextOrder[index]];

    try {
      await reorderSpecifications(nextOrder.map((specification) => specification.id));
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleDeleteStep() {
    if (!deleteTargetSpecification) {
      return;
    }

    try {
      await deleteSpecification(deleteTargetSpecification.id);
      setDeleteTargetSpecification(null);
    } catch {
      // Toast is handled by the hook.
    }
  }

  if (projectLoading) {
    return (
      <div className="panel-ring rounded-lg bg-panel/80 p-8 text-muted">
        {t("common.loadingProjects")}
      </div>
    );
  }

  if (!activeProject) {
    return (
      <div className="panel-ring rounded-lg bg-panel/80 p-8 text-center backdrop-blur">
        <Flag className="mx-auto size-10 text-accent" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold text-ink">
          {t("common.noProjects")}
        </h1>
        <p className="mt-3 text-sm text-muted">
          {t("roadmap.noProjectDescription")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-line/60 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Flag className="size-4" aria-hidden="true" />
            {t("roadmap.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-ink sm:text-4xl">
            {t("roadmap.title")}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            {t("roadmap.description", { project: activeProject.title })}
          </p>
        </div>
      </header>

      {(specificationsError || tasksError || issuesError) && (
        <InlineAlert
          message={specificationsError ?? tasksError ?? issuesError ?? ""}
        />
      )}

      <section className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-accent">
                  <Trophy className="size-4" aria-hidden="true" />
                  {t("roadmap.masterProgress")}
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-ink">
                  {masterProgress}%
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-muted sm:min-w-64">
                <span className="rounded-lg border border-line/60 bg-canvas/40 px-3 py-2">
                  {t("roadmap.specCount", {
                    count: orderedSpecifications.length
                  })}
                </span>
                <span className="rounded-lg border border-line/60 bg-canvas/40 px-3 py-2">
                  {t("roadmap.taskCount", {
                    done: completedTasks,
                    total: totalTasks
                  })}
                </span>
              </div>
            </div>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-ink/5 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-accent progress-fill"
                style={{ width: `${masterProgress}%` }}
              />
            </div>
          </div>

          <form
            className="rounded-lg border border-line/60 bg-canvas/40 p-4"
            onSubmit={handleCreateStep}
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Plus className="size-4 text-accent" aria-hidden="true" />
              {t("roadmap.addStep")}
            </p>
            <div className="mt-3 flex gap-2">
              <input
                className="h-11 min-w-0 flex-1 rounded-lg border border-line/60 bg-panel/70 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                disabled={saving}
                onChange={(event) => setNewStepTitle(event.target.value)}
                placeholder={t("roadmap.newStepPlaceholder")}
                value={newStepTitle}
              />
              <button
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={saving || !newStepTitle.trim()}
                type="submit"
              >
                <Plus className="size-4" aria-hidden="true" />
                {t("common.add")}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="panel-ring overflow-hidden rounded-lg bg-panel/80 backdrop-blur">
        <div className="flex flex-col gap-3 border-b border-line/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-accent">
              {t("roadmap.pathTitle")}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-ink">
              {activeProject.core_experience || t("common.coreExperienceFallback")}
            </h2>
          </div>
          {loading && <p className="text-sm text-muted">{t("common.loading")}</p>}
        </div>

        {orderedSpecifications.length === 0 ? (
          <div className="grid min-h-96 place-items-center p-8 text-center">
            <div>
              <Flag className="mx-auto size-12 text-accent" aria-hidden="true" />
              <h2 className="mt-4 text-2xl font-semibold text-ink">
                {t("roadmap.noSpecsTitle")}
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
                {t("roadmap.noSpecsDescription")}
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div
              className="relative min-w-[980px] overflow-hidden bg-canvas/20"
              style={{ aspectRatio: `${roadmapWidth} / ${geometry.height}` }}
            >
              <svg
                className="absolute inset-0 size-full"
                aria-hidden="true"
                preserveAspectRatio="xMidYMid meet"
                viewBox={`0 0 ${roadmapWidth} ${geometry.height}`}
              >
                <defs>
                  <linearGradient id="roadmapPathGradient" x1="0%" x2="100%" y1="0%" y2="0%">
                    <stop offset="0%" stopColor="#45f3b6" stopOpacity="0.35" />
                    <stop offset="45%" stopColor="#6ee7f9" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#facc15" stopOpacity="0.42" />
                  </linearGradient>
                  <filter id="roadmapGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="10" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <path
                  d={pathData}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.18)"
                  strokeLinecap="round"
                  strokeWidth="42"
                />
                <path
                  d={pathData}
                  fill="none"
                  filter="url(#roadmapGlow)"
                  stroke="url(#roadmapPathGradient)"
                  strokeDasharray="18 22"
                  strokeLinecap="round"
                  strokeWidth="10"
                />
              </svg>

              <div className="absolute left-8 top-8 rounded-full border border-line/60 bg-panel/85 px-4 py-2 text-xs font-semibold text-muted">
                {t("roadmap.start")}
              </div>
              <div className="absolute bottom-8 right-8 rounded-full border border-accent/50 bg-accent/10 px-4 py-2 text-xs font-semibold text-accent">
                {t("roadmap.finish")}
              </div>

              {orderedSpecifications.map((specification, index) => {
                const point = geometry.points[index];
                const progress =
                  progressBySpecification.get(specification.id) ??
                  getSpecificationProgress(specification.id, roadmapTasks);
                const statusMeta = getStatusMeta(specification.status);
                const StatusIcon = statusMeta.Icon;
                const complete = progress.percent >= 100;
                const highIssueCount =
                  highUnresolvedIssuesBySpecification[specification.id] ?? 0;

                return (
                  <Link
                    key={specification.id}
                    className={clsx(
                      "group absolute w-56 -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-panel/95 p-3 text-left shadow-focus backdrop-blur transition hover:scale-[1.02] hover:border-accent/70",
                      highIssueCount > 0
                        ? "border-red-300/80 shadow-[0_0_34px_rgba(248,113,113,0.28)]"
                        : complete
                        ? "border-accent/60 shadow-[0_0_34px_rgba(69,243,182,0.28)]"
                        : "border-line/70"
                    )}
                    href={`/specs?specification=${specification.id}`}
                    style={{
                      left: `${(point.x / roadmapWidth) * 100}%`,
                      top: `${(point.y / geometry.height) * 100}%`
                    }}
                  >
                    {complete && (
                      <span className="pointer-events-none absolute inset-0">
                        {Array.from({ length: 8 }, (_, particleIndex) => {
                          const angle = (particleIndex / 8) * Math.PI * 2;
                          const x = 50 + Math.cos(angle) * 48;
                          const y = 50 + Math.sin(angle) * 48;

                          return (
                            <span
                              key={particleIndex}
                              className="absolute size-1.5 rounded-full bg-accent opacity-80 animate-ping"
                              style={{
                                left: `${x}%`,
                                top: `${y}%`,
                                animationDelay: `${particleIndex * 120}ms`
                              }}
                            />
                          );
                        })}
                      </span>
                    )}
                    {highIssueCount > 0 && (
                      <span className="absolute -right-2 -top-2 inline-flex items-center gap-1 rounded-full border border-red-300/70 bg-red-400 px-2 py-1 text-[11px] font-bold text-black shadow-focus">
                        <AlertTriangle className="size-3.5" aria-hidden="true" />
                        {highIssueCount}
                      </span>
                    )}
                    <div className="flex items-start gap-3">
                      <div
                        className="grid size-16 shrink-0 place-items-center rounded-full p-1"
                        style={getNodeProgressStyle(progress.percent, statusMeta.color)}
                      >
                        <div className="grid size-full place-items-center rounded-full bg-panel text-ink">
                          {complete ? (
                            <CheckCircle2 className="size-7 text-accent" aria-hidden="true" />
                          ) : highIssueCount > 0 ? (
                            <AlertTriangle className="size-7 text-red-200" aria-hidden="true" />
                          ) : (
                            <StatusIcon className="size-7" aria-hidden="true" />
                          )}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`${statusMeta.className} min-w-0 truncate`}
                          >
                            {t(statusMeta.labelKey)}
                          </span>
                          <span className="shrink-0 text-xs font-semibold text-accent">
                            {progress.percent}%
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-sm font-semibold leading-5 text-ink">
                          {specification.title}
                        </p>
                        <p className="mt-1 truncate text-xs text-muted">
                          {progress.done}/{progress.total} {t("common.tasks")}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-accent">
              <Sparkles className="size-4" aria-hidden="true" />
              {t("roadmap.flowControl")}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-ink">
              {t("roadmap.flowControlTitle")}
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-6 text-muted">
            {t("roadmap.flowControlDescription")}
          </p>
        </div>

        <div className="mt-5 grid gap-3">
          {orderedSpecifications.map((specification, index) => {
            const progress =
              progressBySpecification.get(specification.id) ??
              getSpecificationProgress(specification.id, roadmapTasks);
                const statusMeta = getStatusMeta(specification.status);
                const StatusIcon = statusMeta.Icon;
                const highIssueCount =
                  highUnresolvedIssuesBySpecification[specification.id] ?? 0;

                return (
              <div
                key={specification.id}
                className="grid gap-3 rounded-lg border border-line/60 bg-canvas/40 p-3 md:grid-cols-[minmax(0,1fr)_auto]"
              >
                <Link
                  className="flex min-w-0 items-center gap-3 rounded-lg transition hover:text-accent"
                  href={`/specs?specification=${specification.id}`}
                >
                  <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-line/60 bg-panel/70 text-accent">
                    <StatusIcon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {index + 1}. {specification.title}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted">
                      {t(statusMeta.labelKey)} / {progress.percent}% /{" "}
                      {progress.done}/{progress.total} {t("common.tasks")}
                      {highIssueCount > 0 &&
                        ` / ${t("roadmap.highIssueCount", {
                          count: highIssueCount
                        })}`}
                    </p>
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    className="grid size-10 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={t("roadmap.moveUp")}
                    disabled={saving || index === 0}
                    onClick={() => void handleMoveStep(index, -1)}
                    type="button"
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    className="grid size-10 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={t("roadmap.moveDown")}
                    disabled={saving || index === orderedSpecifications.length - 1}
                    onClick={() => void handleMoveStep(index, 1)}
                    type="button"
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    className="grid size-10 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-rose-300/70 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={t("roadmap.deleteStep")}
                    disabled={saving}
                    onClick={() => setDeleteTargetSpecification(specification)}
                    type="button"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                  <Link
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line/70 px-3 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent"
                    href={`/specs?specification=${specification.id}`}
                  >
                    <FileText className="size-4" aria-hidden="true" />
                    {t("roadmap.openSpec")}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <SpecificationDeleteDialog
        open={deleteTargetSpecification !== null}
        saving={saving}
        specificationTitle={deleteTargetSpecification?.title ?? ""}
        onCancel={() => setDeleteTargetSpecification(null)}
        onConfirm={() => void handleDeleteStep()}
      />
    </div>
  );
}
