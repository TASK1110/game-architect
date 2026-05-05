"use client";

import { Gamepad2, Lightbulb, Save, Sparkles } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useI18n } from "@/hooks/use-i18n";
import { useProjects } from "@/hooks/use-projects";
import { InlineAlert } from "@/hooks/use-toast";

export default function ConceptsPage() {
  const { t } = useI18n();
  const { activeProject, loading, saving, error, updateProject } = useProjects();
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [coreExperience, setCoreExperience] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [worldStory, setWorldStory] = useState("");
  const [codename, setCodename] = useState("");
  const [pitch, setPitch] = useState("");
  const [platforms, setPlatforms] = useState("");

  useEffect(() => {
    setTitle(activeProject?.title ?? "");
    setGenre(activeProject?.genre ?? "");
    setCoreExperience(activeProject?.core_experience ?? "");
    setTargetAudience(activeProject?.target_audience ?? "");
    setWorldStory(activeProject?.world_story ?? "");
    setCodename(activeProject?.codename ?? "");
    setPitch(activeProject?.pitch ?? "");
    setPlatforms(activeProject?.target_platforms.join(", ") ?? "");
  }, [activeProject]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!activeProject) {
      return;
    }

    try {
      await updateProject(activeProject.id, {
        title: title.trim(),
        genre: genre.trim(),
        core_experience: coreExperience.trim(),
        target_audience: targetAudience.trim() || null,
        world_story: worldStory.trim() || null,
        codename: codename.trim() || null,
        pitch: pitch.trim() || null,
        target_platforms: platforms
          .split(",")
          .map((platform) => platform.trim())
          .filter(Boolean)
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
    return (
      <div className="panel-ring rounded-lg bg-panel/80 p-8 text-center backdrop-blur">
        <Gamepad2 className="mx-auto size-10 text-accent" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold text-ink">
          {t("common.noProjects")}
        </h1>
        <p className="mt-3 text-sm text-muted">
          {t("concepts.noProjectDescription")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-line/60 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Lightbulb className="size-4" aria-hidden="true" />
            {t("concepts.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-ink sm:text-4xl">
            {t("concepts.title")}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            {t("concepts.description")}
          </p>
        </div>
      </header>

      {error && <InlineAlert message={error} />}

      <form
        className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur"
        onSubmit={handleSave}
      >
        <div className="flex flex-col gap-4 border-b border-line/60 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium text-accent">
              {t("concepts.projectBrief")}
            </p>
            <h2 className="mt-2 text-xl font-semibold text-ink">{activeProject.title}</h2>
          </div>
          <button
            className="inline-flex h-11 w-fit items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={saving}
            type="submit"
          >
            <Save className="size-4" aria-hidden="true" />
            {saving ? t("common.saving") : t("common.save")}
          </button>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-muted">{t("common.title")}</span>
            <input
              className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-muted">
              {t("common.codename")}
            </span>
            <input
              className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
              onChange={(event) => setCodename(event.target.value)}
              value={codename}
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
          <label className="block">
            <span className="text-sm font-medium text-muted">
              {t("common.targetPlatforms")}
            </span>
            <input
              className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
              onChange={(event) => setPlatforms(event.target.value)}
              placeholder="PC, Steam, Switch"
              value={platforms}
            />
          </label>
          <label className="block lg:col-span-2">
            <span className="text-sm font-medium text-muted">
              {t("common.coreExperience")}
            </span>
            <span className="ml-2 text-xs text-muted/80">
              {t("concepts.defineInSpecs")}
            </span>
            <textarea
              className="mt-2 min-h-32 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm leading-6 text-ink outline-none transition focus:border-accent/60"
              onChange={(event) => setCoreExperience(event.target.value)}
              value={coreExperience}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-muted">
              {t("common.targetAudience")}
            </span>
            <span className="ml-2 text-xs text-muted/80">
              {t("concepts.defineInSpecs")}
            </span>
            <textarea
              className="mt-2 min-h-28 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
              onChange={(event) => setTargetAudience(event.target.value)}
              placeholder={t("concepts.targetPlaceholder")}
              value={targetAudience}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-muted">
              {t("common.worldStory")}
            </span>
            <span className="ml-2 text-xs text-muted/80">
              {t("concepts.defineInSpecs")}
            </span>
            <textarea
              className="mt-2 min-h-28 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
              onChange={(event) => setWorldStory(event.target.value)}
              placeholder={t("concepts.worldStoryPlaceholder")}
              value={worldStory}
            />
          </label>
          <label className="block lg:col-span-2">
            <span className="text-sm font-medium text-muted">{t("common.pitch")}</span>
            <span className="ml-2 text-xs text-muted/80">
              {t("concepts.defineInSpecs")}
            </span>
            <textarea
              className="mt-2 min-h-40 w-full resize-none rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm leading-6 text-ink outline-none transition focus:border-accent/60"
              onChange={(event) => setPitch(event.target.value)}
              value={pitch}
            />
          </label>
        </div>
      </form>

      <aside className="panel-ring rounded-lg border-accent/40 bg-accent/10 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-accent">
          <Sparkles className="size-4" aria-hidden="true" />
          Core Experience
        </p>
        <p className="mt-3 text-lg font-semibold leading-8 text-ink">
          {coreExperience || t("concepts.corePlaceholder")}
        </p>
      </aside>
    </div>
  );
}
