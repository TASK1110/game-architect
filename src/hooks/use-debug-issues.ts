"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  DebugIssue,
  DebugIssueInsert,
  DebugIssueUpdate
} from "@/lib/supabase/types";
import { useI18n } from "./use-i18n";
import { getErrorMessage, useToast } from "./use-toast";

type UseDebugIssuesOptions = {
  projectId: string | null;
  specificationId?: string | null;
};

export function useDebugIssues({
  projectId,
  specificationId
}: UseDebugIssuesOptions) {
  const [issues, setIssues] = useState<DebugIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { notify } = useToast();
  const { t } = useI18n();

  const refreshIssues = useCallback(async () => {
    if (!projectId) {
      setIssues([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      let query = supabase
        .from("debug_issues")
        .select("*")
        .eq("project_id", projectId)
        .order("priority", { ascending: true })
        .order("updated_at", { ascending: false });

      if (specificationId && specificationId !== "all") {
        query = query.eq("specification_id", specificationId);
      }

      const { data, error: queryError } = await query;

      if (queryError) {
        throw queryError;
      }

      setIssues(data ?? []);
    } catch (caughtError) {
      const message = getErrorMessage(caughtError);
      setError(message);
      notify({
        title: t("debug.fetchFailed"),
        description: message,
        tone: "error"
      });
    } finally {
      setLoading(false);
    }
  }, [notify, projectId, specificationId, t]);

  const createIssue = useCallback(
    async (input: Omit<DebugIssueInsert, "project_id">) => {
      if (!projectId) {
        throw new Error(t("debug.selectProjectRequired"));
      }

      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: insertError } = await supabase
          .from("debug_issues")
          .insert({ ...input, project_id: projectId })
          .select("*")
          .single();

        if (insertError) {
          throw insertError;
        }

        setIssues((currentIssues) => [data, ...currentIssues]);
        notify({ title: t("debug.created"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("debug.createFailed"),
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

  const updateIssue = useCallback(
    async (issueId: string, updates: DebugIssueUpdate) => {
      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: updateError } = await supabase
          .from("debug_issues")
          .update(updates)
          .eq("id", issueId)
          .select("*")
          .single();

        if (updateError) {
          throw updateError;
        }

        setIssues((currentIssues) =>
          currentIssues.map((issue) => (issue.id === issueId ? data : issue))
        );
        notify({ title: t("debug.saved"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("debug.saveFailed"),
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

  const deleteIssue = useCallback(
    async (issueId: string) => {
      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { error: deleteError } = await supabase
          .from("debug_issues")
          .delete()
          .eq("id", issueId);

        if (deleteError) {
          throw deleteError;
        }

        setIssues((currentIssues) =>
          currentIssues.filter((issue) => issue.id !== issueId)
        );
        notify({ title: t("debug.deleted"), tone: "success" });
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("debug.deleteFailed"),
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
    void refreshIssues();
  }, [refreshIssues]);

  return {
    issues,
    loading,
    saving,
    error,
    refreshIssues,
    createIssue,
    updateIssue,
    deleteIssue
  };
}
