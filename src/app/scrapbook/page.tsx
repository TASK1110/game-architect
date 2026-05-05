"use client";

import {
  ArrowUpRight,
  BookOpenText,
  CheckCircle2,
  FilePlus2,
  Lightbulb,
  Plus,
  Route,
  Trash2
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useI18n } from "@/hooks/use-i18n";
import { useProjects } from "@/hooks/use-projects";
import { useScrapbookNotes } from "@/hooks/use-scrapbook-notes";
import { useSpecifications } from "@/hooks/use-specifications";
import { InlineAlert } from "@/hooks/use-toast";
import type { ScrapbookNote } from "@/lib/supabase/types";

function getSpecificationTitle(content: string) {
  return (
    content
      .split("\n")
      .map((line) => line.replace(/^[-*]\s*/, "").trim())
      .find(Boolean)
      ?.slice(0, 80) ?? "Scrapbook idea"
  );
}

export default function ScrapbookPage() {
  const { t } = useI18n();
  const { activeProject, activeProjectId, loading: projectLoading } = useProjects();
  const {
    specifications,
    createSpecification,
    saving: specificationSaving
  } = useSpecifications(activeProjectId);
  const {
    notes,
    loading: notesLoading,
    saving: noteSaving,
    error,
    createNote,
    updateNote,
    deleteNote
  } = useScrapbookNotes(activeProjectId);
  const [content, setContent] = useState("");
  const [promotedSpecification, setPromotedSpecification] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const draftNotes = useMemo(
    () => notes.filter((note) => note.status === "draft"),
    [notes]
  );
  const promotedNotes = useMemo(
    () => notes.filter((note) => note.status === "promoted"),
    [notes]
  );
  const saving = noteSaving || specificationSaving;

  async function handleCreateNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!content.trim()) {
      return;
    }

    try {
      await createNote({ content: content.trim(), status: "draft" });
      setContent("");
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handlePromoteNote(note: ScrapbookNote) {
    try {
      const specification = await createSpecification({
        title: getSpecificationTitle(note.content),
        category: "scrapbook",
        content: note.content,
        status: "draft",
        sort_order: specifications.length * 10
      });
      await updateNote(note.id, {
        status: "promoted",
        promoted_specification_id: specification.id
      });
      setPromotedSpecification({
        id: specification.id,
        title: specification.title
      });
    } catch {
      // Toast is handled by the hook.
    }
  }

  async function handleDeleteNote(note: ScrapbookNote) {
    if (!window.confirm(t("scrapbook.deleteConfirm"))) {
      return;
    }

    try {
      await deleteNote(note.id);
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
        <BookOpenText className="mx-auto size-10 text-accent" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold text-ink">
          {t("common.noProjects")}
        </h1>
        <p className="mt-3 text-sm text-muted">
          {t("scrapbook.noProjectDescription")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-line/60 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <BookOpenText className="size-4" aria-hidden="true" />
            {t("scrapbook.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-ink sm:text-4xl">
            {t("scrapbook.title")}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            {t("scrapbook.description", { project: activeProject.title })}
          </p>
        </div>
      </header>

      {error && <InlineAlert message={error} />}

      {promotedSpecification && (
        <section className="animate-promote-fade rounded-lg border border-accent/50 bg-accent/10 p-4 shadow-focus">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-accent">
                <Route className="size-4" aria-hidden="true" />
                {t("scrapbook.roadmapAddedTitle")}
              </p>
              <p className="mt-2 text-sm leading-6 text-muted">
                {t("scrapbook.roadmapAddedDescription", {
                  title: promotedSpecification.title
                })}
              </p>
            </div>
            <Link
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90"
              href="/roadmap"
            >
              {t("scrapbook.openRoadmap")}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <section className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
        <form
          className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur"
          onSubmit={handleCreateNote}
        >
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Lightbulb className="size-4" aria-hidden="true" />
            {t("scrapbook.quickCapture")}
          </p>
          <h2 className="mt-2 text-xl font-semibold text-ink">
            {t("scrapbook.quickCaptureTitle")}
          </h2>
          <textarea
            className="mt-5 min-h-64 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-4 text-sm leading-7 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
            onChange={(event) => setContent(event.target.value)}
            placeholder={t("scrapbook.placeholder")}
            value={content}
          />
          <button
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={saving || !content.trim()}
            type="submit"
          >
            <Plus className="size-4" aria-hidden="true" />
            {saving ? t("common.saving") : t("scrapbook.addNote")}
          </button>
        </form>

        <div className="space-y-5">
          <section className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
            <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-4">
              <div>
                <p className="text-sm font-medium text-accent">
                  {t("scrapbook.inbox")}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-ink">
                  {t("scrapbook.draftIdeas", { count: draftNotes.length })}
                </h2>
              </div>
              {notesLoading && <p className="text-sm text-muted">{t("common.loading")}</p>}
            </div>

            <div className="mt-5 grid gap-3">
              {draftNotes.length === 0 && (
                <p className="rounded-lg border border-line/60 bg-canvas/50 p-4 text-sm text-muted">
                  {t("scrapbook.noDrafts")}
                </p>
              )}
              {draftNotes.map((note) => (
                <article
                  key={note.id}
                  className="rounded-lg border border-line/60 bg-canvas/50 p-4"
                >
                  <p className="whitespace-pre-wrap text-sm leading-7 text-ink">
                    {note.content}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={saving}
                      onClick={() => void handlePromoteNote(note)}
                      type="button"
                    >
                      <FilePlus2 className="size-4" aria-hidden="true" />
                      {t("scrapbook.promoteToSpec")}
                    </button>
                    <button
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line/70 px-3 text-sm font-semibold text-muted transition hover:border-red-300 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={saving}
                      onClick={() => void handleDeleteNote(note)}
                      type="button"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      {t("scrapbook.deleteNote")}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
            <p className="flex items-center gap-2 text-sm font-medium text-accent">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              {t("scrapbook.promoted")}
            </p>
            <div className="mt-4 grid gap-2">
              {promotedNotes.length === 0 && (
                <p className="rounded-lg border border-line/60 bg-canvas/50 p-4 text-sm text-muted">
                  {t("scrapbook.noPromoted")}
                </p>
              )}
              {promotedNotes.slice(0, 6).map((note) => (
                <div
                  key={note.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border border-line/60 bg-canvas/50 p-3 ${
                    note.promoted_specification_id === promotedSpecification?.id
                      ? "animate-promote-fade border-accent/50 bg-accent/10"
                      : ""
                  }`}
                >
                  <p className="min-w-0 truncate text-sm text-muted">
                    {getSpecificationTitle(note.content)}
                  </p>
                  {note.promoted_specification_id && (
                    <Link
                      className="grid size-9 shrink-0 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-accent/60 hover:text-accent"
                      href={`/specs?specification=${note.promoted_specification_id}`}
                      aria-label={t("scrapbook.openSpec")}
                    >
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
