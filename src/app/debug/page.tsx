"use client";

import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  FileText,
  Flame,
  Plus,
  Search,
  ShieldAlert,
  Trash2
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useDebugIssues } from "@/hooks/use-debug-issues";
import { useI18n } from "@/hooks/use-i18n";
import { useProjects } from "@/hooks/use-projects";
import { useSpecifications } from "@/hooks/use-specifications";
import { InlineAlert } from "@/hooks/use-toast";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import type { DebugIssue, DebugIssuePriority, DebugIssueStatus } from "@/lib/supabase/types";

function priorityLabelKey(priority: DebugIssuePriority): TranslationKey {
  const labels = {
    low: "debug.priorityLow",
    mid: "debug.priorityMid",
    high: "debug.priorityHigh"
  } satisfies Record<DebugIssuePriority, TranslationKey>;

  return labels[priority];
}

function statusLabelKey(status: DebugIssueStatus): TranslationKey {
  const labels = {
    backlog: "debug.statusBacklog",
    investigating: "debug.statusInvestigating",
    fixed: "debug.statusFixed"
  } satisfies Record<DebugIssueStatus, TranslationKey>;

  return labels[status];
}

function priorityClassName(priority: DebugIssuePriority) {
  if (priority === "high") {
    return "border-red-300/60 bg-red-400/10 text-red-200";
  }

  if (priority === "mid") {
    return "border-amber-300/50 bg-amber-400/10 text-amber-200";
  }

  return "border-line/70 bg-canvas/50 text-muted";
}

export default function DebugCenterPage() {
  const { t } = useI18n();
  const { activeProject, activeProjectId, loading: projectLoading } = useProjects();
  const { specifications, loading: specificationsLoading } =
    useSpecifications(activeProjectId);
  const {
    issues,
    loading: issuesLoading,
    saving,
    error,
    createIssue,
    updateIssue,
    deleteIssue
  } = useDebugIssues({ projectId: activeProjectId });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [specificationId, setSpecificationId] = useState("");
  const [priority, setPriority] = useState<DebugIssuePriority>("mid");
  const [status, setStatus] = useState<DebugIssueStatus>("backlog");
  const [query, setQuery] = useState("");

  const specificationMap = useMemo(
    () => new Map(specifications.map((specification) => [specification.id, specification])),
    [specifications]
  );
  const activeSpecifications = useMemo(
    () =>
      specifications.filter(
        (specification) => specification.status !== "deprecated"
      ),
    [specifications]
  );
  const filteredIssues = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();

    if (!normalizedQuery) {
      return issues;
    }

    return issues.filter((issue) => {
      const specificationTitle = issue.specification_id
        ? specificationMap.get(issue.specification_id)?.title ?? ""
        : "";

      return (
        issue.title.toLocaleLowerCase().includes(normalizedQuery) ||
        issue.description.toLocaleLowerCase().includes(normalizedQuery) ||
        specificationTitle.toLocaleLowerCase().includes(normalizedQuery)
      );
    });
  }, [issues, query, specificationMap]);
  const unresolvedIssues = filteredIssues.filter((issue) => issue.status !== "fixed");
  const fixedIssues = filteredIssues.filter((issue) => issue.status === "fixed");
  const highUnresolvedIssues = issues.filter(
    (issue) => issue.priority === "high" && issue.status !== "fixed"
  );

  async function handleCreateIssue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim()) {
      return;
    }

    try {
      await createIssue({
        title: title.trim(),
        description: description.trim(),
        specification_id: specificationId || null,
        priority,
        status
      });
      setTitle("");
      setDescription("");
      setSpecificationId("");
      setPriority("mid");
      setStatus("backlog");
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleUpdateIssue(
    issue: DebugIssue,
    updates: Partial<Pick<DebugIssue, "priority" | "status" | "specification_id">>
  ) {
    try {
      await updateIssue(issue.id, updates);
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleDeleteIssue(issue: DebugIssue) {
    if (!window.confirm(t("debug.deleteConfirm", { title: issue.title }))) {
      return;
    }

    try {
      await deleteIssue(issue.id);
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
        <Bug className="mx-auto size-10 text-accent" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold text-ink">
          {t("common.noProjects")}
        </h1>
        <p className="mt-3 text-sm text-muted">
          {t("debug.noProjectDescription")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-line/60 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Bug className="size-4" aria-hidden="true" />
            {t("debug.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-ink sm:text-4xl">
            {t("debug.title")}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            {t("debug.description", { project: activeProject.title })}
          </p>
        </div>
      </header>

      {error && <InlineAlert message={error} />}

      <section className="grid gap-4 md:grid-cols-3">
        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <ShieldAlert className="size-4 text-accent" aria-hidden="true" />
            {t("debug.unresolved")}
          </p>
          <p className="mt-3 text-3xl font-semibold text-ink">
            {issuesLoading ? "..." : unresolvedIssues.length}
          </p>
        </div>
        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <Flame className="size-4 text-red-200" aria-hidden="true" />
            {t("debug.highUnresolved")}
          </p>
          <p className="mt-3 text-3xl font-semibold text-ink">
            {issuesLoading ? "..." : highUnresolvedIssues.length}
          </p>
        </div>
        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <CheckCircle2 className="size-4 text-accent" aria-hidden="true" />
            {t("debug.fixed")}
          </p>
          <p className="mt-3 text-3xl font-semibold text-ink">
            {issuesLoading ? "..." : fixedIssues.length}
          </p>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
        <form
          className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur"
          onSubmit={handleCreateIssue}
        >
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Plus className="size-4" aria-hidden="true" />
            {t("debug.addIssue")}
          </p>
          <div className="mt-5 space-y-4">
            <input
              className="h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("debug.titlePlaceholder")}
              required
              value={title}
            />
            <textarea
              className="min-h-28 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t("debug.descriptionPlaceholder")}
              value={description}
            />
            <select
              className="h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
              disabled={specificationsLoading}
              onChange={(event) => setSpecificationId(event.target.value)}
              value={specificationId}
            >
              <option value="">{t("debug.specOptional")}</option>
              {activeSpecifications.map((specification) => (
                <option key={specification.id} value={specification.id}>
                  {specification.title}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <select
                className="h-11 rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                onChange={(event) =>
                  setPriority(event.target.value as DebugIssuePriority)
                }
                value={priority}
              >
                <option value="low">{t("debug.priorityLow")}</option>
                <option value="mid">{t("debug.priorityMid")}</option>
                <option value="high">{t("debug.priorityHigh")}</option>
              </select>
              <select
                className="h-11 rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                onChange={(event) =>
                  setStatus(event.target.value as DebugIssueStatus)
                }
                value={status}
              >
                <option value="backlog">{t("debug.statusBacklog")}</option>
                <option value="investigating">
                  {t("debug.statusInvestigating")}
                </option>
                <option value="fixed">{t("debug.statusFixed")}</option>
              </select>
            </div>
            <button
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={saving}
              type="submit"
            >
              <Plus className="size-4" aria-hidden="true" />
              {saving ? t("common.saving") : t("debug.registerIssue")}
            </button>
          </div>
        </form>

        <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
          <div className="flex flex-col gap-3 border-b border-line/60 pb-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-medium text-accent">
                {t("debug.issueList")}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-ink">
                {t("debug.currentIssues")}
              </h2>
            </div>
            <label className="flex h-11 items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 text-muted md:w-72">
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <input
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("debug.searchPlaceholder")}
                type="search"
                value={query}
              />
            </label>
          </div>

          <div className="mt-5 space-y-3">
            {filteredIssues.length === 0 && (
              <p className="rounded-lg border border-line/60 bg-canvas/50 p-4 text-sm text-muted">
                {t("debug.noIssues")}
              </p>
            )}
            {filteredIssues.map((issue) => {
              const specification = issue.specification_id
                ? specificationMap.get(issue.specification_id)
                : null;

              return (
                <article
                  key={issue.id}
                  className="rounded-lg border border-line/60 bg-canvas/50 p-4"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${priorityClassName(
                            issue.priority
                          )}`}
                        >
                          {t(priorityLabelKey(issue.priority))}
                        </span>
                        <span className="rounded-full border border-line/70 bg-panel/70 px-2.5 py-1 text-xs font-semibold text-muted">
                          {t(statusLabelKey(issue.status))}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-semibold text-ink">
                        {issue.title}
                      </h3>
                      {issue.description && (
                        <p className="mt-2 text-sm leading-6 text-muted">
                          {issue.description}
                        </p>
                      )}
                      <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                        <FileText className="size-3.5" aria-hidden="true" />
                        {specification?.title ?? t("common.specUnset")}
                      </p>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-3 lg:w-[410px]">
                      <select
                        className="h-10 rounded-lg border border-line/60 bg-panel/70 px-2 text-xs text-ink outline-none transition focus:border-accent/60"
                        disabled={saving}
                        onChange={(event) =>
                          void handleUpdateIssue(issue, {
                            priority: event.target.value as DebugIssuePriority
                          })
                        }
                        value={issue.priority}
                      >
                        <option value="low">{t("debug.priorityLow")}</option>
                        <option value="mid">{t("debug.priorityMid")}</option>
                        <option value="high">{t("debug.priorityHigh")}</option>
                      </select>
                      <select
                        className="h-10 rounded-lg border border-line/60 bg-panel/70 px-2 text-xs text-ink outline-none transition focus:border-accent/60"
                        disabled={saving}
                        onChange={(event) =>
                          void handleUpdateIssue(issue, {
                            status: event.target.value as DebugIssueStatus
                          })
                        }
                        value={issue.status}
                      >
                        <option value="backlog">{t("debug.statusBacklog")}</option>
                        <option value="investigating">
                          {t("debug.statusInvestigating")}
                        </option>
                        <option value="fixed">{t("debug.statusFixed")}</option>
                      </select>
                      <button
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line/70 px-3 text-xs font-semibold text-muted transition hover:border-red-300 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={saving}
                        onClick={() => void handleDeleteIssue(issue)}
                        type="button"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        {t("debug.deleteIssue")}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
