"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  ScrapbookNote,
  ScrapbookNoteInsert,
  ScrapbookNoteUpdate
} from "@/lib/supabase/types";
import { useI18n } from "./use-i18n";
import { getErrorMessage, useToast } from "./use-toast";

export function useScrapbookNotes(projectId: string | null) {
  const [notes, setNotes] = useState<ScrapbookNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { notify } = useToast();
  const { t } = useI18n();

  const refreshNotes = useCallback(async () => {
    if (!projectId) {
      setNotes([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: queryError } = await supabase
        .from("scrapbook_notes")
        .select("*")
        .eq("project_id", projectId)
        .order("updated_at", { ascending: false });

      if (queryError) {
        throw queryError;
      }

      setNotes(data ?? []);
    } catch (caughtError) {
      const message = getErrorMessage(caughtError);
      setError(message);
      notify({
        title: t("scrapbook.fetchFailed"),
        description: message,
        tone: "error"
      });
    } finally {
      setLoading(false);
    }
  }, [notify, projectId, t]);

  const createNote = useCallback(
    async (input: Omit<ScrapbookNoteInsert, "project_id">) => {
      if (!projectId) {
        throw new Error(t("scrapbook.selectProjectRequired"));
      }

      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: insertError } = await supabase
          .from("scrapbook_notes")
          .insert({ ...input, project_id: projectId })
          .select("*")
          .single();

        if (insertError) {
          throw insertError;
        }

        setNotes((currentNotes) => [data, ...currentNotes]);
        notify({ title: t("scrapbook.created"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("scrapbook.createFailed"),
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

  const updateNote = useCallback(
    async (noteId: string, updates: ScrapbookNoteUpdate) => {
      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: updateError } = await supabase
          .from("scrapbook_notes")
          .update(updates)
          .eq("id", noteId)
          .select("*")
          .single();

        if (updateError) {
          throw updateError;
        }

        setNotes((currentNotes) =>
          currentNotes.map((note) => (note.id === noteId ? data : note))
        );
        notify({ title: t("scrapbook.saved"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("scrapbook.saveFailed"),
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

  const deleteNote = useCallback(
    async (noteId: string) => {
      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { error: deleteError } = await supabase
          .from("scrapbook_notes")
          .delete()
          .eq("id", noteId);

        if (deleteError) {
          throw deleteError;
        }

        setNotes((currentNotes) => currentNotes.filter((note) => note.id !== noteId));
        notify({ title: t("scrapbook.deleted"), tone: "success" });
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("scrapbook.deleteFailed"),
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
    void refreshNotes();
  }, [refreshNotes]);

  return {
    notes,
    loading,
    saving,
    error,
    refreshNotes,
    createNote,
    updateNote,
    deleteNote
  };
}
