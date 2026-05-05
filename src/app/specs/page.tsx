"use client";

import {
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Flag,
  ImagePlus,
  ListChecks,
  ListTree,
  Megaphone,
  Pencil,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
  X
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SpecificationDeleteDialog } from "@/components/specification-delete-dialog";
import { useI18n } from "@/hooks/use-i18n";
import { useProjects } from "@/hooks/use-projects";
import { useSpecifications } from "@/hooks/use-specifications";
import { useTasks } from "@/hooks/use-tasks";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import type { Json, Specification, Task } from "@/lib/supabase/types";

type DesignDimension = {
  id: string;
  label: string;
  content: string;
};

type ScreenImagePreview = {
  name: string;
  dataUrl: string;
};

type BuzzabilityState = {
  checked: boolean;
  note: string;
};

const designDimensionTemplates: Array<{
  id: string;
  labelKey: TranslationKey;
  legacyKey: string;
}> = [
  { id: "input", labelKey: "specs.dimensionInput", legacyKey: "input" },
  { id: "logic", labelKey: "specs.dimensionLogic", legacyKey: "logic" },
  { id: "feedback", labelKey: "specs.dimensionFeedback", legacyKey: "feedback" },
  { id: "goal", labelKey: "specs.dimensionGoal", legacyKey: "goal" },
  { id: "emotion", labelKey: "specs.dimensionEmotion", legacyKey: "emotion" },
  { id: "vfx", labelKey: "specs.dimensionVfx", legacyKey: "vfx" },
  { id: "se", labelKey: "specs.dimensionSe", legacyKey: "se" },
  { id: "camera", labelKey: "specs.dimensionCamera", legacyKey: "camera" }
];

function statusLabelKey(
  status: "draft" | "review" | "approved" | "deprecated"
): TranslationKey {
  const labels = {
    draft: "specs.statusDraft",
    review: "specs.statusReview",
    approved: "specs.statusApproved",
    deprecated: "specs.statusDeprecated"
  } satisfies Record<typeof status, TranslationKey>;

  return labels[status];
}

function statusClassName(status: "draft" | "review" | "approved" | "deprecated") {
  const classNames = {
    draft: "status-badge status-badge-draft",
    review: "status-badge status-badge-review",
    approved: "status-badge status-badge-fixed",
    deprecated: "status-badge status-badge-obsolete"
  };

  return classNames[status];
}

function stringifyJsonField(value: Json | undefined, fallback: Json) {
  const nextValue = value ?? fallback;

  if (typeof nextValue === "string") {
    return nextValue;
  }

  return JSON.stringify(nextValue, null, 2);
}

function parseJsonField(value: string, fallback: Json) {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return fallback;
  }

  try {
    return JSON.parse(trimmedValue) as Json;
  } catch {
    return trimmedValue;
  }
}

function getJsonObject(value: Json | undefined) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, Json | undefined>;
  }

  return {};
}

function getDimensionText(dimensions: Record<string, Json | undefined>, key: string) {
  const value = dimensions[key];

  if (typeof value === "string") {
    return value;
  }

  if (value === undefined || value === null) {
    return "";
  }

  return JSON.stringify(value, null, 2);
}

function getScreenImagePreview(dimensions: Record<string, Json | undefined>) {
  const image = dimensions.screenImage;

  if (!image || typeof image !== "object" || Array.isArray(image)) {
    return null;
  }

  const imageObject = image as Record<string, Json | undefined>;

  if (
    typeof imageObject.name === "string" &&
    typeof imageObject.dataUrl === "string"
  ) {
    return {
      name: imageObject.name,
      dataUrl: imageObject.dataUrl
    } satisfies ScreenImagePreview;
  }

  return null;
}

function getBuzzabilityState(
  dimensions: Record<string, Json | undefined>
): BuzzabilityState {
  const buzzability = dimensions.buzzability;

  if (!buzzability || typeof buzzability !== "object" || Array.isArray(buzzability)) {
    return { checked: false, note: "" };
  }

  const buzzabilityObject = buzzability as Record<string, Json | undefined>;

  return {
    checked: buzzabilityObject.checked === true,
    note:
      typeof buzzabilityObject.note === "string" ? buzzabilityObject.note : ""
  };
}

function getSavedDimensionItems(value: Json | undefined) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return [];
    }

    const itemObject = item as Record<string, Json | undefined>;
    const label = typeof itemObject.label === "string" ? itemObject.label : "";
    const content =
      typeof itemObject.content === "string"
        ? itemObject.content
        : itemObject.content === undefined || itemObject.content === null
          ? ""
          : JSON.stringify(itemObject.content, null, 2);

    if (!label.trim() && !content.trim()) {
      return [];
    }

    return [
      {
        id:
          typeof itemObject.id === "string"
            ? itemObject.id
            : `saved-dimension-${index}`,
        label,
        content
      }
    ];
  });
}

function createPresetDimensions(t: (key: TranslationKey) => string) {
  return designDimensionTemplates.map((template) => ({
    id: template.id,
    label: t(template.labelKey),
    content: ""
  }));
}

function getDesignDimensionItems(
  dimensions: Record<string, Json | undefined>,
  presetDimensions: DesignDimension[]
) {
  const savedItems = getSavedDimensionItems(dimensions.items);
  const items =
    savedItems.length > 0
      ? savedItems
      : presetDimensions.map((dimension) => ({
          ...dimension,
          content:
            designDimensionTemplates.find((template) => template.id === dimension.id)
              ?.legacyKey
              ? getDimensionText(
                  dimensions,
                  designDimensionTemplates.find(
                    (template) => template.id === dimension.id
                  )?.legacyKey ?? dimension.id
                )
              : ""
        }));

  const ids = new Set(items.map((item) => item.id));
  const labels = new Set(items.map((item) => item.label.trim().toLowerCase()));
  const missingPresetItems = presetDimensions.filter(
    (preset) => !ids.has(preset.id) && !labels.has(preset.label.trim().toLowerCase())
  );

  return [...items, ...missingPresetItems];
}

function createNewDimension() {
  return {
    id: `custom-dimension-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    label: "",
    content: ""
  };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatMultiline(value: string) {
  return escapeHtml(value || "").replace(/\n/g, "<br />");
}

function safeFileName(value: string) {
  return value.trim().replace(/[\\/:*?"<>|]+/g, "-") || "specification";
}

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
  };
}

export default function SpecificationsEditorPage() {
  const router = useRouter();
  const { t } = useI18n();
  const { activeProject, activeProjectId, loading: projectLoading } = useProjects();
  const {
    specifications,
    loading,
    saving,
    createSpecification,
    updateSpecification,
    deleteSpecification
  } = useSpecifications(activeProjectId);
  const { tasks, createTask, updateTask, deleteTask, saving: taskSaving } = useTasks({
    projectId: activeProjectId
  });
  const [selectedSpecId, setSelectedSpecId] = useState<string | null>(null);
  const [appliedUrlSpecId, setAppliedUrlSpecId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("general");
  const [status, setStatus] = useState<"draft" | "review" | "approved" | "deprecated">(
    "draft"
  );
  const [content, setContent] = useState("");
  const [logicBreakdownText, setLogicBreakdownText] = useState("");
  const [parametersText, setParametersText] = useState("");
  const [rulesText, setRulesText] = useState("");
  const [designDimensions, setDesignDimensions] = useState<DesignDimension[]>([]);
  const [screenImagePreview, setScreenImagePreview] =
    useState<ScreenImagePreview | null>(null);
  const [buzzabilityChecked, setBuzzabilityChecked] = useState(false);
  const [buzzabilityNote, setBuzzabilityNote] = useState("");
  const [taskDraft, setTaskDraft] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskPriority, setTaskPriority] = useState("3");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState("");
  const [deleteTargetSpecification, setDeleteTargetSpecification] =
    useState<Specification | null>(null);

  const presetDimensions = useMemo(() => createPresetDimensions(t), [t]);

  const selectedSpec = useMemo(
    () =>
      specifications.find((specification) => specification.id === selectedSpecId) ??
      null,
    [selectedSpecId, specifications]
  );

  const filteredSpecifications = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return specifications;
    }

    return specifications.filter((specification) => {
      return (
        specification.title.toLowerCase().includes(normalizedQuery) ||
        specification.category.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [query, specifications]);

  const selectedSpecTasks = useMemo(() => {
    return tasks
      .filter((task) => task.specification_id === selectedSpec?.id)
      .slice(0, 8);
  }, [selectedSpec?.id, tasks]);

  function selectSpecification(specificationId: string) {
    setSelectedSpecId(specificationId);
    setAppliedUrlSpecId(specificationId);

    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("specification", specificationId);
    window.history.replaceState(
      null,
      "",
      `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`
    );
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const specificationId = params.get("specification");
    const hasSelectedSpec = selectedSpecId
      ? specifications.some((specification) => specification.id === selectedSpecId)
      : false;

    if (
      specificationId &&
      specificationId !== appliedUrlSpecId &&
      specifications.some((specification) => specification.id === specificationId)
    ) {
      selectSpecification(specificationId);
      return;
    }

    if ((!selectedSpecId || !hasSelectedSpec) && specifications[0]) {
      selectSpecification(specifications[0].id);
    }
  }, [appliedUrlSpecId, selectedSpecId, specifications]);

  useEffect(() => {
    setTitle(selectedSpec?.title ?? "");
    setCategory(selectedSpec?.category ?? "general");
    setStatus(selectedSpec?.status ?? "draft");
    setContent(selectedSpec?.content ?? "");
    setLogicBreakdownText(stringifyJsonField(selectedSpec?.logic_breakdown, []));
    setParametersText(stringifyJsonField(selectedSpec?.parameters, {}));
    setRulesText(stringifyJsonField(selectedSpec?.rules, []));
    const dimensions = getJsonObject(selectedSpec?.dimensions);
    setDesignDimensions(getDesignDimensionItems(dimensions, presetDimensions));
    setScreenImagePreview(getScreenImagePreview(dimensions));
    const buzzability = getBuzzabilityState(dimensions);
    setBuzzabilityChecked(buzzability.checked);
    setBuzzabilityNote(buzzability.note);
    setTaskDraft(selectedSpec?.content ? selectedSpec.content.split("\n")[0] ?? "" : "");
  }, [presetDimensions, selectedSpec]);

  async function handleCreateSpecification() {
    if (!activeProjectId) {
      return;
    }

    try {
      const specification = await createSpecification({
        title: t("specs.newSpecTitle"),
        category: "general",
        content: "",
        status: "draft",
        dimensions: {
          items: presetDimensions,
          buzzability: {
            checked: false,
            note: ""
          }
        }
      });
      selectSpecification(specification.id);
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleSaveSpecification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedSpec) {
      return;
    }

    try {
      const previousDimensions = getJsonObject(selectedSpec.dimensions);

      await updateSpecification(selectedSpec.id, {
        title: title.trim(),
        category: category.trim() || "general",
        status,
        content,
        logic_breakdown: parseJsonField(logicBreakdownText, []),
        parameters: parseJsonField(parametersText, {}),
        rules: parseJsonField(rulesText, []),
        dimensions: {
          ...previousDimensions,
          items: designDimensions.map((dimension) => ({
            id: dimension.id,
            label: dimension.label,
            content: dimension.content
          })),
          screenImage: screenImagePreview,
          buzzability: {
            checked: buzzabilityChecked,
            note: buzzabilityNote
          }
        }
      });
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleCreateTask() {
    if (!selectedSpec || !taskDraft.trim()) {
      return;
    }

    try {
      await createTask({
        title: taskDraft.trim(),
        description: t("specs.fromSpecDescription", { title: selectedSpec.title }),
        specification_id: selectedSpec.id,
        due_date: taskDueDate || null,
        priority: Number(taskPriority),
        status: "backlog",
        labels: ["from-spec"]
      });
      setTaskDraft("");
      setTaskDueDate("");
      setEditingTaskId(null);
      setEditingTaskTitle("");
    } catch {
      // Toast is handled by the hook.
    }
  }

  function startEditingTask(task: Task) {
    setEditingTaskId(task.id);
    setEditingTaskTitle(task.title);
  }

  function cancelEditingTask() {
    setEditingTaskId(null);
    setEditingTaskTitle("");
  }

  async function handleUpdateTaskTitle(task: Task) {
    const nextTitle = editingTaskTitle.trim();

    if (!nextTitle) {
      return;
    }

    if (nextTitle === task.title) {
      cancelEditingTask();
      return;
    }

    try {
      await updateTask(task.id, { title: nextTitle });
      cancelEditingTask();
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleDeleteTask(task: Task) {
    if (!window.confirm(t("specs.deleteTaskConfirm", { title: task.title }))) {
      return;
    }

    try {
      await deleteTask(task.id);

      if (editingTaskId === task.id) {
        cancelEditingTask();
      }
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleDeleteSpecification() {
    if (!deleteTargetSpecification) {
      return;
    }

    try {
      await deleteSpecification(deleteTargetSpecification.id);
      setDeleteTargetSpecification(null);
      setSelectedSpecId(null);
      setAppliedUrlSpecId(null);
      setEditingTaskId(null);
      setEditingTaskTitle("");
      router.push("/");
    } catch {
      // Toast is handled by the hook.
    }
  }

  function handleScreenImageChange(file: File | null) {
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setScreenImagePreview({
          name: file.name,
          dataUrl: reader.result
        });
      }
    };
    reader.readAsDataURL(file);
  }

  function updateDimension(
    dimensionId: string,
    field: "label" | "content",
    value: string
  ) {
    setDesignDimensions((currentDimensions) =>
      currentDimensions.map((dimension) =>
        dimension.id === dimensionId ? { ...dimension, [field]: value } : dimension
      )
    );
  }

  function addDimension() {
    setDesignDimensions((currentDimensions) => [
      ...currentDimensions,
      {
        ...createNewDimension(),
        label: t("specs.newDimensionLabel")
      }
    ]);
  }

  function removeDimension(dimensionId: string) {
    setDesignDimensions((currentDimensions) =>
      currentDimensions.filter((dimension) => dimension.id !== dimensionId)
    );
  }

  function handleExportPdf() {
    if (!selectedSpec || !activeProject) {
      return;
    }

    const printableWindow = window.open("", "_blank", "width=960,height=1200");

    if (!printableWindow) {
      return;
    }

    const dimensionHtml = designDimensions
      .filter((dimension) => dimension.label.trim() || dimension.content.trim())
      .map(
        (dimension) => `
          <section class="block">
            <h3>${escapeHtml(dimension.label || t("specs.untitledDimension"))}</h3>
            <p>${formatMultiline(dimension.content)}</p>
          </section>
        `
      )
      .join("");

    printableWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(safeFileName(title))}</title>
          <style>
            @page { margin: 18mm; }
            body {
              color: #111827;
              font-family: Arial, "Helvetica Neue", sans-serif;
              line-height: 1.6;
              margin: 0;
            }
            h1 { font-size: 28px; margin: 0 0 8px; }
            h2 { border-bottom: 1px solid #d1d5db; font-size: 18px; margin: 28px 0 12px; padding-bottom: 6px; }
            h3 { font-size: 14px; margin: 0 0 6px; }
            p { margin: 0; white-space: normal; }
            .meta { color: #4b5563; font-size: 12px; margin-top: 4px; }
            .image { border: 1px solid #d1d5db; border-radius: 8px; margin-top: 20px; overflow: hidden; text-align: center; }
            .image img { max-height: 420px; max-width: 100%; object-fit: contain; }
            .grid { display: grid; gap: 12px; grid-template-columns: repeat(3, 1fr); }
            .block { border: 1px solid #d1d5db; border-radius: 8px; padding: 12px; page-break-inside: avoid; }
            .dimensions { display: grid; gap: 12px; grid-template-columns: repeat(2, 1fr); }
            .full { grid-column: 1 / -1; }
            pre { white-space: pre-wrap; word-break: break-word; }
          </style>
        </head>
        <body>
          <h1>${escapeHtml(title || selectedSpec.title)}</h1>
          <p class="meta">${escapeHtml(activeProject.title)} / ${escapeHtml(category)} / ${escapeHtml(t(statusLabelKey(status)))}</p>
          ${
            screenImagePreview
              ? `<div class="image"><img src="${screenImagePreview.dataUrl}" alt="${escapeHtml(screenImagePreview.name)}" /></div>`
              : ""
          }
          <h2>${escapeHtml(t("specs.visualDesign"))}</h2>
          <div class="dimensions">${dimensionHtml}</div>
          <h2>${escapeHtml(t("specs.buzzabilityTitle"))}</h2>
          <section class="block full">
            <h3>${escapeHtml(
              buzzabilityChecked ? t("specs.buzzabilityChecked") : t("specs.buzzabilityNote")
            )}</h3>
            <p>${formatMultiline(buzzabilityNote)}</p>
          </section>
          <h2>${escapeHtml(t("specs.logicBreakdown"))} / ${escapeHtml(t("specs.parameters"))} / ${escapeHtml(t("specs.rules"))}</h2>
          <div class="grid">
            <section class="block"><h3>${escapeHtml(t("specs.logicBreakdown"))}</h3><pre>${escapeHtml(logicBreakdownText)}</pre></section>
            <section class="block"><h3>${escapeHtml(t("specs.parameters"))}</h3><pre>${escapeHtml(parametersText)}</pre></section>
            <section class="block"><h3>${escapeHtml(t("specs.rules"))}</h3><pre>${escapeHtml(rulesText)}</pre></section>
          </div>
          <h2>${escapeHtml(t("specs.body"))}</h2>
          <section class="block full"><p>${formatMultiline(content)}</p></section>
          <script>
            window.addEventListener("load", () => {
              window.document.title = ${JSON.stringify(safeFileName(title))};
              window.focus();
              window.print();
            });
          </script>
        </body>
      </html>
    `);
    printableWindow.document.close();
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
        <FileText className="mx-auto size-10 text-accent" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold text-ink">
          {t("common.noProjects")}
        </h1>
        <p className="mt-3 text-sm text-muted">
          {t("specs.noProjectDescription")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-28">
      <header className="flex flex-col gap-4 border-b border-line/60 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <FileText className="size-4" aria-hidden="true" />
            {t("specs.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-ink sm:text-4xl">
            {t("specs.title")}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            {t("specs.description", { project: activeProject.title })}
          </p>
        </div>
        <div className="grid gap-3 sm:flex">
          <button
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-line/70 bg-panel/80 px-4 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
            disabled={saving}
            onClick={handleCreateSpecification}
            type="button"
          >
            <Plus className="size-4" aria-hidden="true" />
            {t("specs.addSpec")}
          </button>
          <button
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={!selectedSpec || saving}
            form="specification-editor-form"
            type="submit"
          >
            <Save className="size-4" aria-hidden="true" />
            {saving ? t("common.saving") : t("common.save")}
          </button>
          <button
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-red-300/50 bg-red-400/10 px-4 text-sm font-semibold text-red-200 transition hover:bg-red-400 hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
            disabled={!selectedSpec || saving}
            onClick={() => selectedSpec && setDeleteTargetSpecification(selectedSpec)}
            type="button"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {t("specifications.deleteSpecification")}
          </button>
        </div>
      </header>

      <section className="grid min-h-[720px] gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="panel-ring rounded-lg bg-panel/80 p-4 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-accent">{t("specs.list")}</p>
              <h2 className="mt-1 text-lg font-semibold text-ink">
                {t("specs.tableOfContents")}
              </h2>
            </div>
            <ListTree className="size-5 text-accent" aria-hidden="true" />
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 py-2 text-muted">
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <input
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("specs.searchPlaceholder")}
              type="search"
              value={query}
            />
          </div>

          <div className="mt-5 space-y-2">
            {loading && (
              <p className="text-sm text-muted">{t("specs.loadingSpecs")}</p>
            )}
            {filteredSpecifications.map((specification) => {
              const active = specification.id === selectedSpec?.id;
              const progress = getSpecificationProgress(specification.id, tasks);

              return (
                <button
                  key={specification.id}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    active
                      ? "border-accent/50 bg-accent/10 shadow-focus"
                      : "border-line/50 bg-canvas/30 hover:border-accent/40 hover:bg-canvas/60"
                  }`}
                  onClick={() => selectSpecification(specification.id)}
                  type="button"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {specification.title}
                      </p>
                      <p className="mt-1 truncate text-xs text-muted">
                        {specification.category}
                      </p>
                    </div>
                    <ChevronRight
                      className={`mt-0.5 size-4 shrink-0 ${
                        active ? "text-accent" : "text-muted"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`${statusClassName(
                        specification.status
                      )} truncate`}
                    >
                      {t(statusLabelKey(specification.status))}
                    </span>
                    <span className="shrink-0 text-xs text-muted">
                      {progress.done}/{progress.total} {t("common.tasks")}
                    </span>
                  </div>
                  <div className="mt-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted">
                      <span>{t("specs.progress")}</span>
                      <span>{progress.percent}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/5 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-accent progress-fill"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
            {!loading && filteredSpecifications.length === 0 && (
              <p className="rounded-lg border border-line/60 bg-canvas/50 p-4 text-sm text-muted">
                {t("specs.noSpecs")}
              </p>
            )}
          </div>
        </aside>

        <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_360px]">
          <form
            id="specification-editor-form"
            className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur"
            onSubmit={handleSaveSpecification}
          >
            <div className="space-y-4 border-b border-line/60 pb-5">
              <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(140px,0.75fr)_minmax(130px,0.65fr)]">
                <label className="block min-w-0">
                  <span className="text-sm font-medium text-muted">
                    {t("specs.specTitle")}
                  </span>
                  <input
                    className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                    disabled={!selectedSpec}
                    onChange={(event) => setTitle(event.target.value)}
                    value={title}
                  />
                </label>
                <label className="block min-w-0">
                  <span className="text-sm font-medium text-muted">
                    {t("common.category")}
                  </span>
                  <input
                    className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                    disabled={!selectedSpec}
                    onChange={(event) => setCategory(event.target.value)}
                    value={category}
                  />
                </label>
                <label className="block min-w-0">
                  <span className="text-sm font-medium text-muted">
                    {t("common.status")}
                  </span>
                  <select
                    className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                    disabled={!selectedSpec}
                    onChange={(event) =>
                      setStatus(
                        event.target.value as
                          | "draft"
                          | "review"
                          | "approved"
                          | "deprecated"
                      )
                    }
                    value={status}
                  >
                    <option value="draft">{t("specs.statusDraft")}</option>
                    <option value="review">{t("specs.statusReview")}</option>
                    <option value="approved">{t("specs.statusApproved")}</option>
                    <option value="deprecated">{t("specs.statusDeprecated")}</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="grid size-10 place-items-center rounded-lg border border-accent/50 bg-accent/10 text-accent transition hover:bg-accent hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
                  aria-label={t("specs.exportPdf")}
                  disabled={!selectedSpec}
                  onClick={handleExportPdf}
                  title={t("specs.exportPdf")}
                  type="button"
                >
                  <Download className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <section className="mt-5 rounded-lg border border-line/60 bg-canvas/40 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <ImagePlus className="size-4 text-accent" aria-hidden="true" />
                    {t("specs.screenMockup")}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    {t("specs.screenMockupDescription")}
                  </p>
                </div>
                <label className="inline-flex h-10 w-fit cursor-pointer items-center justify-center gap-2 rounded-lg border border-line/70 px-4 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent">
                  <Upload className="size-4" aria-hidden="true" />
                  {t("specs.uploadImage")}
                  <input
                    accept="image/*"
                    className="sr-only"
                    disabled={!selectedSpec}
                    onChange={(event) =>
                      handleScreenImageChange(event.target.files?.[0] ?? null)
                    }
                    type="file"
                  />
                </label>
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-line/60 bg-panel/60">
                {screenImagePreview ? (
                  <div>
                    <img
                      alt={screenImagePreview.name}
                      className="max-h-[360px] w-full object-contain"
                      src={screenImagePreview.dataUrl}
                    />
                    <p className="border-t border-line/60 px-3 py-2 text-xs text-muted">
                      {t("specs.imageSelected", { name: screenImagePreview.name })}
                    </p>
                  </div>
                ) : (
                  <div className="grid min-h-56 place-items-center p-6 text-center">
                    <div>
                      <ImagePlus
                        className="mx-auto size-10 text-accent"
                        aria-hidden="true"
                      />
                      <p className="mt-3 text-sm font-semibold text-ink">
                        {t("specs.imagePlaceholderTitle")}
                      </p>
                      <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-muted">
                        {t("specs.imagePlaceholderDescription")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="mt-5 rounded-lg border border-line/60 bg-canvas/40 p-4">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Megaphone className="size-4 text-accent" aria-hidden="true" />
                    {t("specs.buzzabilityTitle")}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    {t("specs.buzzabilityDescription")}
                  </p>
                </div>
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-line/70 bg-panel/70 px-3 text-sm font-semibold text-ink transition hover:border-accent/60">
                  <input
                    className="size-4 accent-accent"
                    checked={buzzabilityChecked}
                    disabled={!selectedSpec}
                    onChange={(event) => setBuzzabilityChecked(event.target.checked)}
                    type="checkbox"
                  />
                  {t("specs.buzzabilityChecked")}
                </label>
              </div>
              <label className="mt-4 block">
                <span className="sr-only">{t("specs.buzzabilityNote")}</span>
                <textarea
                  className="min-h-28 w-full resize-none rounded-lg border border-line/60 bg-panel/60 p-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  disabled={!selectedSpec}
                  onChange={(event) => setBuzzabilityNote(event.target.value)}
                  placeholder={t("specs.buzzabilityPlaceholder")}
                  value={buzzabilityNote}
                />
              </label>
            </section>

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <label className="block rounded-lg border border-line/60 bg-canvas/50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <ListChecks className="size-4 text-accent" aria-hidden="true" />
                  {t("specs.logicBreakdown")}
                </p>
                <textarea
                  className="mt-3 min-h-36 w-full resize-none rounded-lg border border-line/60 bg-panel/60 p-3 text-xs leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  disabled={!selectedSpec}
                  onChange={(event) => setLogicBreakdownText(event.target.value)}
                  placeholder={t("specs.logicPlaceholder")}
                  value={logicBreakdownText}
                />
              </label>
              <label className="block rounded-lg border border-line/60 bg-canvas/50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Type className="size-4 text-accent" aria-hidden="true" />
                  {t("specs.parameters")}
                </p>
                <textarea
                  className="mt-3 min-h-36 w-full resize-none rounded-lg border border-line/60 bg-panel/60 p-3 text-xs leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  disabled={!selectedSpec}
                  onChange={(event) => setParametersText(event.target.value)}
                  placeholder={t("specs.parametersPlaceholder")}
                  value={parametersText}
                />
              </label>
              <label className="block rounded-lg border border-line/60 bg-canvas/50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Flag className="size-4 text-accent" aria-hidden="true" />
                  {t("specs.rules")}
                </p>
                <textarea
                  className="mt-3 min-h-36 w-full resize-none rounded-lg border border-line/60 bg-panel/60 p-3 text-xs leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  disabled={!selectedSpec}
                  onChange={(event) => setRulesText(event.target.value)}
                  placeholder={t("specs.rulesPlaceholder")}
                  value={rulesText}
                />
              </label>
            </div>

            <section className="mt-5 rounded-lg border border-accent/40 bg-accent/10 p-4">
              <div className="border-b border-accent/30 pb-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-accent">
                  <Sparkles className="size-4" aria-hidden="true" />
                  {t("specs.visualDesign")}
                </p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {t("specs.visualDesignDescription")}
                </p>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {designDimensions.map((dimension) => (
                  <div
                    key={dimension.id}
                    className="rounded-lg border border-line/60 bg-panel/70 p-3"
                  >
                    <div className="flex items-start gap-2">
                      <label className="min-w-0 flex-1">
                        <span className="sr-only">{t("specs.dimensionLabel")}</span>
                        <input
                          className="h-10 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm font-semibold text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                          disabled={!selectedSpec}
                          onChange={(event) =>
                            updateDimension(dimension.id, "label", event.target.value)
                          }
                          placeholder={t("specs.dimensionLabel")}
                          value={dimension.label}
                        />
                      </label>
                      <button
                        className="grid size-10 shrink-0 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-red-300 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-60"
                        aria-label={t("specs.deleteDimension")}
                        disabled={!selectedSpec}
                        onClick={() => removeDimension(dimension.id)}
                        type="button"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                    <label className="mt-3 block">
                      <span className="sr-only">{t("specs.dimensionContent")}</span>
                      <textarea
                        className="min-h-28 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                        disabled={!selectedSpec}
                        onChange={(event) =>
                          updateDimension(dimension.id, "content", event.target.value)
                        }
                        placeholder={t("specs.dimensionContent")}
                        value={dimension.content}
                      />
                    </label>
                  </div>
                ))}
              </div>
              <button
                className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line/70 bg-panel/70 px-4 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
                disabled={!selectedSpec}
                onClick={addDimension}
                type="button"
              >
                <Plus className="size-4" aria-hidden="true" />
                {t("specs.addDimension")}
              </button>
            </section>

            <label className="mt-5 block">
              <span className="text-sm font-medium text-muted">{t("specs.body")}</span>
              <textarea
                className="mt-2 min-h-[420px] w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-5 text-sm leading-7 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                disabled={!selectedSpec}
                onChange={(event) => setContent(event.target.value)}
                placeholder={t("specs.bodyPlaceholder")}
                value={content}
              />
            </label>
          </form>

          <aside className="space-y-5">
            <section className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-accent">
                    {t("specs.taskLink")}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-ink">
                    {t("specs.makeTask")}
                  </h2>
                </div>
                <CalendarPlus className="size-5 text-accent" aria-hidden="true" />
              </div>

              <label className="mt-5 block text-sm font-medium text-muted">
                {t("specs.taskItem")}
              </label>
              <textarea
                className="mt-2 min-h-28 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                disabled={!selectedSpec}
                onChange={(event) => setTaskDraft(event.target.value)}
                placeholder={t("specs.taskPlaceholder")}
                value={taskDraft}
              />

              <div className="mt-3 grid grid-cols-2 gap-2">
                <input
                  className="h-10 rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                  onChange={(event) => setTaskDueDate(event.target.value)}
                  type="date"
                  value={taskDueDate}
                />
                <select
                  className="h-10 rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                  onChange={(event) => setTaskPriority(event.target.value)}
                  value={taskPriority}
                >
                  <option value="1">High</option>
                  <option value="3">Medium</option>
                  <option value="5">Low</option>
                </select>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line/70 bg-canvas/50 px-3 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent"
                  onClick={() => {
                    const candidate = content
                      .split("\n")
                      .find((line) => line.includes("\u30bf\u30b9\u30af") || line.includes("TODO"));
                    setTaskDraft(candidate?.replace(/^[-*]\s*/, "") ?? content.slice(0, 80));
                  }}
                  type="button"
                >
                  <Wand2 className="size-4" aria-hidden="true" />
                  {t("specs.extractCandidate")}
                </button>
                <button
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={!selectedSpec || taskSaving}
                  onClick={handleCreateTask}
                  type="button"
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  {taskSaving ? t("specs.registering") : t("specs.registerTask")}
                </button>
              </div>

              <div className="mt-5 space-y-3">
                {selectedSpecTasks.length === 0 && (
                  <p className="rounded-lg border border-line/60 bg-canvas/50 p-4 text-sm text-muted">
                    {t("specs.noLinkedTasks")}
                  </p>
                )}
                {selectedSpecTasks.map((task) => {
                  const editing = editingTaskId === task.id;

                  return (
                    <div
                      key={task.id}
                      className="rounded-lg border border-line/60 bg-canvas/50 p-3"
                    >
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          {editing ? (
                            <input
                              className="h-10 w-full rounded-lg border border-line/60 bg-panel/70 px-3 text-sm font-semibold text-ink outline-none transition focus:border-accent/60"
                              autoFocus
                              disabled={taskSaving}
                              onChange={(event) =>
                                setEditingTaskTitle(event.target.value)
                              }
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.preventDefault();
                                  void handleUpdateTaskTitle(task);
                                }

                                if (event.key === "Escape") {
                                  cancelEditingTask();
                                }
                              }}
                              value={editingTaskTitle}
                            />
                          ) : (
                            <p className="text-sm font-semibold leading-6 text-ink">
                              {task.title}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-muted">
                            {task.due_date ?? t("common.dueDateUnset")} /{" "}
                            {t("common.priority")} {task.priority}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          {editing ? (
                            <>
                              <button
                                className="grid size-9 place-items-center rounded-lg border border-accent/50 bg-accent/10 text-accent transition hover:bg-accent hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
                                aria-label={t("specs.saveTask")}
                                disabled={taskSaving || !editingTaskTitle.trim()}
                                onClick={() => void handleUpdateTaskTitle(task)}
                                type="button"
                              >
                                <Save className="size-4" aria-hidden="true" />
                              </button>
                              <button
                                className="grid size-9 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
                                aria-label={t("common.cancel")}
                                disabled={taskSaving}
                                onClick={cancelEditingTask}
                                type="button"
                              >
                                <X className="size-4" aria-hidden="true" />
                              </button>
                            </>
                          ) : (
                            <button
                              className="grid size-9 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
                              aria-label={t("specs.editTask")}
                              disabled={taskSaving}
                              onClick={() => startEditingTask(task)}
                              type="button"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            className="grid size-9 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-red-300 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-60"
                            aria-label={t("specs.deleteTask")}
                            disabled={taskSaving}
                            onClick={() => void handleDeleteTask(task)}
                            type="button"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      </section>

      <aside className="fixed bottom-4 right-4 z-20 w-[min(360px,calc(100vw-2rem))] rounded-lg border border-accent/40 bg-panel/95 p-4 shadow-focus backdrop-blur-xl">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold text-accent">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t("common.coreExperience")}
          </p>
          <h2 className="mt-1 text-sm font-semibold text-ink">
            {activeProject.title}
          </h2>
          <p className="mt-2 text-xs leading-5 text-muted">
            {activeProject.core_experience || t("common.coreExperienceFallback")}
          </p>
        </div>
        <div className="mt-3 border-t border-line/60 pt-3 text-xs text-muted">
          {t("specs.returnToCoreHint")}
        </div>
      </aside>

      <SpecificationDeleteDialog
        open={deleteTargetSpecification !== null}
        saving={saving}
        specificationTitle={deleteTargetSpecification?.title ?? ""}
        onCancel={() => setDeleteTargetSpecification(null)}
        onConfirm={() => void handleDeleteSpecification()}
      />
    </div>
  );
}
