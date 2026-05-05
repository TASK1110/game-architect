"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Project, ProjectInsert, ProjectUpdate } from "@/lib/supabase/types";
import { useI18n } from "./use-i18n";
import { getErrorMessage, useToast } from "./use-toast";

type CreateProjectInput = {
  title: string;
  genre: string;
  core_experience: string;
};

type ProjectContextValue = {
  projects: Project[];
  activeProject: Project | null;
  activeProjectId: string | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  selectProject: (projectId: string) => void;
  refreshProjects: () => Promise<void>;
  createProject: (input: CreateProjectInput) => Promise<Project>;
  updateProject: (projectId: string, updates: ProjectUpdate) => Promise<Project>;
};

const ProjectContext = createContext<ProjectContextValue | null>(null);
const SELECTED_PROJECT_KEY = "gamearchitect:selected-project-id";

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { notify } = useToast();
  const { t } = useI18n();

  const activeProject = useMemo(
    () => projects.find((project) => project.id === activeProjectId) ?? null,
    [activeProjectId, projects]
  );

  const selectProject = useCallback((projectId: string) => {
    setActiveProjectId(projectId);
    window.localStorage.setItem(SELECTED_PROJECT_KEY, projectId);
  }, []);

  const refreshProjects = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: queryError } = await supabase
        .from("projects")
        .select("*")
        .order("updated_at", { ascending: false });

      if (queryError) {
        throw queryError;
      }

      const loadedProjects = data ?? [];
      const storedProjectId = window.localStorage.getItem(SELECTED_PROJECT_KEY);
      const nextProjectId =
        loadedProjects.find((project) => project.id === storedProjectId)?.id ??
        loadedProjects[0]?.id ??
        null;

      setProjects(loadedProjects);
      setActiveProjectId(nextProjectId);

      if (nextProjectId) {
        window.localStorage.setItem(SELECTED_PROJECT_KEY, nextProjectId);
      }
    } catch (caughtError) {
      const message = getErrorMessage(caughtError);
      setError(message);
      notify({
        title: t("projects.fetchFailed"),
        description: message,
        tone: "error"
      });
    } finally {
      setLoading(false);
    }
  }, [notify, t]);

  const createProject = useCallback(
    async (input: CreateProjectInput) => {
      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser();

        if (userError) {
          throw userError;
        }

        if (!user) {
          throw new Error(t("projects.signInRequired"));
        }

        const insert: ProjectInsert = {
          owner_id: user.id,
          title: input.title,
          genre: input.genre,
          core_experience: input.core_experience
        };

        const { data, error: insertError } = await supabase
          .from("projects")
          .insert(insert)
          .select("*")
          .single();

        if (insertError) {
          throw insertError;
        }

        setProjects((currentProjects) => [data, ...currentProjects]);
        selectProject(data.id);
        notify({ title: t("projects.created"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("projects.createFailed"),
          description: message,
          tone: "error"
        });
        throw caughtError;
      } finally {
        setSaving(false);
      }
    },
    [notify, selectProject, t]
  );

  const updateProject = useCallback(
    async (projectId: string, updates: ProjectUpdate) => {
      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: updateError } = await supabase
          .from("projects")
          .update(updates)
          .eq("id", projectId)
          .select("*")
          .single();

        if (updateError) {
          throw updateError;
        }

        setProjects((currentProjects) =>
          currentProjects.map((project) =>
            project.id === projectId ? data : project
          )
        );
        notify({ title: t("projects.saved"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("projects.saveFailed"),
          description: message,
          tone: "error"
        });
        throw caughtError;
      } finally {
        setSaving(false);
      }
    },
    [notify, t]
  );

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);

  const value = useMemo(
    () => ({
      projects,
      activeProject,
      activeProjectId,
      loading,
      saving,
      error,
      selectProject,
      refreshProjects,
      createProject,
      updateProject
    }),
    [
      activeProject,
      activeProjectId,
      createProject,
      error,
      loading,
      projects,
      refreshProjects,
      saving,
      selectProject,
      updateProject
    ]
  );

  return (
    <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
  );
}

export function useProjects() {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error("useProjects must be used within ProjectsProvider.");
  }

  return context;
}
