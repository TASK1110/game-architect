"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Task, TaskInsert, TaskUpdate } from "@/lib/supabase/types";
import { useI18n } from "./use-i18n";
import { getErrorMessage, useToast } from "./use-toast";

type UseTasksOptions = {
  projectId: string | null;
  specificationId?: string | null;
};

export function useTasks({ projectId, specificationId }: UseTasksOptions) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { notify } = useToast();
  const { t } = useI18n();

  const refreshTasks = useCallback(async () => {
    if (!projectId) {
      setTasks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      let query = supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .order("due_date", { ascending: true, nullsFirst: false })
        .order("updated_at", { ascending: false });

      if (specificationId && specificationId !== "all") {
        query = query.eq("specification_id", specificationId);
      }

      const { data, error: queryError } = await query;

      if (queryError) {
        throw queryError;
      }

      setTasks(data ?? []);
    } catch (caughtError) {
      const message = getErrorMessage(caughtError);
      setError(message);
      notify({
        title: t("tasks.fetchFailed"),
        description: message,
        tone: "error"
      });
    } finally {
      setLoading(false);
    }
  }, [notify, projectId, specificationId, t]);

  const createTask = useCallback(
    async (input: Omit<TaskInsert, "project_id">) => {
      if (!projectId) {
        throw new Error(t("tasks.selectProjectRequired"));
      }

      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: insertError } = await supabase
          .from("tasks")
          .insert({ ...input, project_id: projectId })
          .select("*")
          .single();

        if (insertError) {
          throw insertError;
        }

        setTasks((currentTasks) => [data, ...currentTasks]);
        notify({ title: t("tasks.created"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("tasks.createFailed"),
          description: message,
          tone: "error"
        });
        throw caughtError;
      } finally {
        setSaving(false);
      }
    },
    [notify, projectId, t]
  );

  const updateTask = useCallback(
    async (taskId: string, updates: TaskUpdate) => {
      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: updateError } = await supabase
          .from("tasks")
          .update(updates)
          .eq("id", taskId)
          .select("*")
          .single();

        if (updateError) {
          throw updateError;
        }

        setTasks((currentTasks) =>
          currentTasks.map((task) => (task.id === taskId ? data : task))
        );
        notify({ title: t("tasks.saved"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("tasks.saveFailed"),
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

  const deleteTask = useCallback(
    async (taskId: string) => {
      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { error: deleteError } = await supabase
          .from("tasks")
          .delete()
          .eq("id", taskId);

        if (deleteError) {
          throw deleteError;
        }

        setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskId));
        notify({ title: t("tasks.deleted"), tone: "success" });
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("tasks.deleteFailed"),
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
    void refreshTasks();
  }, [refreshTasks]);

  return {
    tasks,
    loading,
    saving,
    error,
    refreshTasks,
    createTask,
    updateTask,
    deleteTask
  };
}
