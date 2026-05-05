"use client";

import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Filter,
  ListFilter,
  Milestone,
  Plus,
  Search,
  Target
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/hooks/use-i18n";
import { useProjects } from "@/hooks/use-projects";
import { useSpecifications } from "@/hooks/use-specifications";
import { useTasks } from "@/hooks/use-tasks";
import type { Language, TranslationKey } from "@/lib/i18n/dictionaries";
import type { Task } from "@/lib/supabase/types";

const localeMap: Record<Language, string> = {
  ja: "ja-JP",
  en: "en-US",
  ko: "ko-KR",
  "zh-CN": "zh-CN",
  "zh-TW": "zh-TW"
};

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getCalendarCells(monthDate: Date) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const cellCount = Math.ceil((startOffset + lastDay.getDate()) / 7) * 7;
  const todayKey = toDateKey(new Date());

  return Array.from({ length: cellCount }, (_, index) => {
    const date = new Date(year, month, index - startOffset + 1);

    return {
      date,
      key: toDateKey(date),
      inCurrentMonth: date.getMonth() === month,
      isToday: toDateKey(date) === todayKey
    };
  });
}

function priorityClassName(priority: number) {
  if (priority <= 2) {
    return "border-amber-400/50 bg-amber-400/10 text-amber-200";
  }

  if (priority <= 4) {
    return "border-accent/50 bg-accent/10 text-accent";
  }

  return "border-line/70 bg-canvas/50 text-muted";
}

type TaskWorkflowStatus = Extract<Task["status"], "backlog" | "in_progress" | "done">;

function normalizeSearchValue(value: string) {
  return value.normalize("NFKC").trim().toLocaleLowerCase();
}

function getWorkflowStatus(task: Task): TaskWorkflowStatus {
  if (task.status === "done") {
    return "done";
  }

  if (task.status === "in_progress") {
    return "in_progress";
  }

  return "backlog";
}

function workflowStatusLabelKey(status: TaskWorkflowStatus): TranslationKey {
  const labels = {
    backlog: "calendar.workflowBacklog",
    in_progress: "calendar.workflowActive",
    done: "calendar.workflowDone"
  } satisfies Record<TaskWorkflowStatus, TranslationKey>;

  return labels[status];
}

export default function CalendarTasksPage() {
  const { language, t } = useI18n();
  const { activeProject, activeProjectId, projects, selectProject, loading } =
    useProjects();
  const [monthDate, setMonthDate] = useState(new Date());
  const [selectedSpecificationId, setSelectedSpecificationId] = useState("all");
  const [query, setQuery] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState(toDateKey(new Date()));
  const [newTaskPriority, setNewTaskPriority] = useState("3");
  const [newTaskSpecificationId, setNewTaskSpecificationId] = useState("");
  const [showDoneTasks, setShowDoneTasks] = useState(false);

  const { specifications, loading: specificationsLoading } =
    useSpecifications(activeProjectId);
  const {
    tasks,
    loading: tasksLoading,
    saving: taskSaving,
    createTask,
    updateTask
  } = useTasks({
    projectId: activeProjectId,
    specificationId:
      selectedSpecificationId === "all" ? null : selectedSpecificationId
  });

  const searchedTasks = useMemo(() => {
    const normalizedQuery = normalizeSearchValue(query);

    if (!normalizedQuery) {
      return tasks;
    }

    return tasks.filter((task) =>
      normalizeSearchValue(task.title).includes(normalizedQuery)
    );
  }, [query, tasks]);

  const filteredTasks = useMemo(() => {
    if (showDoneTasks) {
      return searchedTasks;
    }

    return searchedTasks.filter((task) => getWorkflowStatus(task) !== "done");
  }, [searchedTasks, showDoneTasks]);

  const tasksByDate = useMemo(() => {
    return filteredTasks.reduce<Record<string, Task[]>>((grouped, task) => {
      if (!task.due_date) {
        return grouped;
      }

      grouped[task.due_date] = [...(grouped[task.due_date] ?? []), task];
      return grouped;
    }, {});
  }, [filteredTasks]);

  const specificationMap = useMemo(() => {
    return new Map(
      specifications.map((specification) => [specification.id, specification])
    );
  }, [specifications]);

  const weekdays = useMemo(
    () => [
      t("calendar.weekdayMonday"),
      t("calendar.weekdayTuesday"),
      t("calendar.weekdayWednesday"),
      t("calendar.weekdayThursday"),
      t("calendar.weekdayFriday"),
      t("calendar.weekdaySaturday"),
      t("calendar.weekdaySunday")
    ],
    [t]
  );
  const monthFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(localeMap[language], {
        year: "numeric",
        month: "long"
      }),
    [language]
  );
  const calendarCells = useMemo(() => getCalendarCells(monthDate), [monthDate]);
  const completedTasks = searchedTasks.filter(
    (task) => getWorkflowStatus(task) === "done"
  ).length;
  const inProgressTasks = filteredTasks.filter(
    (task) => getWorkflowStatus(task) === "in_progress"
  ).length;
  const highPriorityTasks = filteredTasks.filter((task) => task.priority <= 2).length;

  function moveMonth(offset: number) {
    setMonthDate((currentDate) => {
      return new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1);
    });
  }

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!activeProjectId || !newTaskTitle.trim()) {
      return;
    }

    try {
      await createTask({
        title: newTaskTitle.trim(),
        due_date: newTaskDueDate || null,
        priority: Number(newTaskPriority),
        status: "backlog",
        specification_id: newTaskSpecificationId || null,
        labels: []
      });
      setNewTaskTitle("");
      setNewTaskSpecificationId("");
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleTaskStatusChange(
    taskId: string,
    nextStatus: TaskWorkflowStatus
  ) {
    try {
      await updateTask(taskId, { status: nextStatus });
    } catch {
      // Toast is handled by the hook.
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
    return (
      <div className="panel-ring rounded-lg bg-panel/80 p-8 text-center backdrop-blur">
        <CalendarDays className="mx-auto size-10 text-accent" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold text-ink">
          {t("common.noProjects")}
        </h1>
        <p className="mt-3 text-sm text-muted">
          {t("calendar.noProjectDescription")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col gap-5">
      <header className="flex flex-col gap-4 border-b border-line/60 pb-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <CalendarDays className="size-4" aria-hidden="true" />
            {t("calendar.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-ink sm:text-4xl">
            {t("calendar.title")}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            {t("calendar.description", { project: activeProject.title })}
          </p>
        </div>
      </header>

      <section className="panel-ring rounded-lg bg-panel/80 p-4 backdrop-blur">
        <div className="grid gap-3 xl:grid-cols-[minmax(220px,1fr)_220px_260px_180px_180px]">
          <div className="flex items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 py-2 text-muted">
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <input
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("calendar.searchPlaceholder")}
              type="search"
              value={query}
            />
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 py-2 text-sm text-muted">
            <Target className="size-4 shrink-0 text-accent" aria-hidden="true" />
            <select
              className="min-w-0 flex-1 bg-transparent text-ink outline-none"
              onChange={(event) => {
                selectProject(event.target.value);
                setSelectedSpecificationId("all");
              }}
              value={activeProjectId ?? ""}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 py-2 text-sm text-muted">
            <FileText className="size-4 shrink-0 text-accent" aria-hidden="true" />
            <select
              className="min-w-0 flex-1 bg-transparent text-ink outline-none"
              disabled={specificationsLoading}
              onChange={(event) => setSelectedSpecificationId(event.target.value)}
              value={selectedSpecificationId}
            >
              <option value="all">{t("calendar.allSpecifications")}</option>
              {specifications.map((specification) => (
                <option key={specification.id} value={specification.id}>
                  {specification.title}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 py-2 text-sm text-muted">
            <Filter className="size-4 shrink-0 text-accent" aria-hidden="true" />
            <span className="truncate">
              {tasksLoading
                ? t("calendar.loadingShort")
                : t("common.itemsCount", { count: filteredTasks.length })}
            </span>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 py-2 text-sm text-muted transition hover:border-accent/60 hover:text-ink">
            <input
              className="size-4 rounded border-line/70 bg-canvas accent-accent"
              checked={showDoneTasks}
              onChange={(event) => setShowDoneTasks(event.target.checked)}
              type="checkbox"
            />
            <span className="truncate">
              {showDoneTasks
                ? t("calendar.showDoneTasks")
                : t("calendar.hideDoneTasks")}
            </span>
          </label>
        </div>
      </section>

      <form
        className="panel-ring rounded-lg bg-panel/80 p-4 backdrop-blur"
        onSubmit={handleCreateTask}
      >
        <div className="grid gap-3 xl:grid-cols-[minmax(260px,1fr)_220px_180px_180px_150px]">
          <input
            className="h-11 rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
            onChange={(event) => setNewTaskTitle(event.target.value)}
            placeholder={t("calendar.newTask")}
            required
            value={newTaskTitle}
          />
          <select
            className="h-11 rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
            onChange={(event) => setNewTaskSpecificationId(event.target.value)}
            value={newTaskSpecificationId}
          >
            <option value="">{t("common.specUnset")}</option>
            {specifications.map((specification) => (
              <option key={specification.id} value={specification.id}>
                {specification.title}
              </option>
            ))}
          </select>
          <input
            className="h-11 rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
            onChange={(event) => setNewTaskDueDate(event.target.value)}
            type="date"
            value={newTaskDueDate}
          />
          <select
            className="h-11 rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
            onChange={(event) => setNewTaskPriority(event.target.value)}
            value={newTaskPriority}
          >
            <option value="1">{t("common.priorityHigh")}</option>
            <option value="3">{t("common.priorityMedium")}</option>
            <option value="5">{t("common.priorityLow")}</option>
          </select>
          <button
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={taskSaving}
            type="submit"
          >
            <Plus className="size-4" aria-hidden="true" />
            {taskSaving ? t("common.saving") : t("common.add")}
          </button>
        </div>
      </form>

      <section className="panel-ring flex min-h-[760px] flex-1 flex-col rounded-lg bg-panel/80 backdrop-blur">
        <div className="flex flex-col gap-4 border-b border-line/60 p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-3">
            <button
              className="grid size-10 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-accent/60 hover:text-accent"
              aria-label={t("calendar.previousMonth")}
              onClick={() => moveMonth(-1)}
              type="button"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold tracking-normal text-ink">
                {monthFormatter.format(monthDate)}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {activeProject.core_experience || t("common.coreExperienceFallback")}
              </p>
            </div>
            <button
              className="grid size-10 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-accent/60 hover:text-accent"
              aria-label={t("calendar.nextMonth")}
              onClick={() => moveMonth(1)}
              type="button"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-400/10 px-3 py-1 text-amber-200">
              <Milestone className="size-3.5" aria-hidden="true" />
              {t("common.priorityHigh")}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/50 bg-accent/10 px-3 py-1 text-accent">
              <Target className="size-3.5" aria-hidden="true" />
              {t("common.priorityMedium")}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-line/70 bg-canvas/50 px-3 py-1 text-muted">
              <Clock3 className="size-3.5" aria-hidden="true" />
              {t("common.priorityLow")}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-line/60 text-center text-xs font-semibold text-muted">
          {weekdays.map((weekday) => (
            <div
              key={weekday}
              className="border-r border-line/50 px-2 py-3 last:border-r-0"
            >
              {weekday}
            </div>
          ))}
        </div>

        <div className="grid flex-1 grid-cols-7 auto-rows-fr">
          {calendarCells.map((cell) => {
            const dayTasks = tasksByDate[cell.key] ?? [];

            return (
              <div
                key={cell.key}
                className={`min-h-32 border-r border-t border-line/50 p-2 last:border-r-0 ${
                  cell.inCurrentMonth ? "bg-canvas/20" : "bg-canvas/5 text-muted"
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className={`grid size-7 place-items-center rounded-lg text-sm font-semibold ${
                      cell.isToday
                        ? "bg-accent text-black"
                        : cell.inCurrentMonth
                          ? "text-ink"
                          : "text-muted"
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                  {dayTasks.length > 0 && (
                    <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-medium text-muted dark:bg-white/10">
                      {dayTasks.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  {dayTasks.slice(0, 4).map((task) => {
                    const specification = task.specification_id
                      ? specificationMap.get(task.specification_id)
                      : null;
                    const href = task.specification_id
                      ? `/specs?specification=${task.specification_id}`
                      : "/specs";

                    return (
                      <div
                        key={task.id}
                        className={`rounded-md border px-2 py-1.5 text-left text-xs font-semibold leading-5 transition hover:border-accent/70 hover:bg-accent/10 ${priorityClassName(
                          task.priority
                        )}`}
                        title={`${task.title} / ${
                          specification?.title ?? t("common.specUnset")
                        }`}
                      >
                        <Link className="block" href={href}>
                          <span className="flex items-start gap-1.5">
                            <ListFilter
                              className="mt-0.5 size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="min-w-0">
                              <span className="line-clamp-2">{task.title}</span>
                              <span className="mt-0.5 block truncate text-[11px] font-medium opacity-75">
                                {specification?.title ?? t("common.specUnset")} /{" "}
                                {t(workflowStatusLabelKey(getWorkflowStatus(task)))}
                              </span>
                            </span>
                          </span>
                        </Link>
                        <label className="mt-1 block">
                          <span className="sr-only">{t("calendar.taskStatus")}</span>
                          <select
                            className="h-7 w-full rounded-md border border-current/20 bg-black/10 px-1 text-[11px] font-medium outline-none transition focus:border-accent/70"
                            disabled={taskSaving}
                            onChange={(event) =>
                              void handleTaskStatusChange(
                                task.id,
                                event.target.value as TaskWorkflowStatus
                              )
                            }
                            value={getWorkflowStatus(task)}
                          >
                            <option value="backlog">
                              {t("calendar.workflowBacklog")}
                            </option>
                            <option value="in_progress">
                              {t("calendar.workflowActive")}
                            </option>
                            <option value="done">{t("calendar.workflowDone")}</option>
                          </select>
                        </label>
                      </div>
                    );
                  })}

                  {dayTasks.length > 4 && (
                    <button
                      className="w-full rounded-md border border-line/60 bg-canvas/50 px-2 py-1 text-left text-xs font-medium text-muted transition hover:border-accent/60 hover:text-accent"
                      type="button"
                    >
                      {t("calendar.showMore", { count: dayTasks.length - 4 })}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="panel-ring rounded-lg bg-panel/80 p-4 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <CheckCircle2 className="size-4 text-accent" aria-hidden="true" />
            {t("calendar.monthCompleted")}
          </p>
          <p className="mt-2 text-2xl font-semibold text-ink">{completedTasks}</p>
        </div>
        <div className="panel-ring rounded-lg bg-panel/80 p-4 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Clock3 className="size-4 text-accent" aria-hidden="true" />
            {t("calendar.inProgress")}
          </p>
          <p className="mt-2 text-2xl font-semibold text-ink">{inProgressTasks}</p>
        </div>
        <div className="panel-ring rounded-lg bg-panel/80 p-4 backdrop-blur">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Milestone className="size-4 text-accent" aria-hidden="true" />
            {t("calendar.highPriority")}
          </p>
          <p className="mt-2 text-2xl font-semibold text-ink">{highPriorityTasks}</p>
        </div>
      </section>
    </div>
  );
}
