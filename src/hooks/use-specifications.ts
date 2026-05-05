"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  Specification,
  SpecificationInsert,
  SpecificationUpdate
} from "@/lib/supabase/types";
import { useI18n } from "./use-i18n";
import { getErrorMessage, useToast } from "./use-toast";

export function useSpecifications(projectId: string | null) {
  const [specifications, setSpecifications] = useState<Specification[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { notify } = useToast();
  const { t } = useI18n();

  const refreshSpecifications = useCallback(async () => {
    if (!projectId) {
      setSpecifications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: queryError } = await supabase
        .from("specifications")
        .select("*")
        .eq("project_id", projectId)
        .order("sort_order", { ascending: true })
        .order("updated_at", { ascending: false });

      if (queryError) {
        throw queryError;
      }

      setSpecifications(data ?? []);
    } catch (caughtError) {
      const message = getErrorMessage(caughtError);
      setError(message);
      notify({
        title: t("specifications.fetchFailed"),
        description: message,
        tone: "error"
      });
    } finally {
      setLoading(false);
    }
  }, [notify, projectId, t]);

  const createSpecification = useCallback(
    async (input: Omit<SpecificationInsert, "project_id">) => {
      if (!projectId) {
        throw new Error(t("specifications.selectProjectRequired"));
      }

      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: insertError } = await supabase
          .from("specifications")
          .insert({ ...input, project_id: projectId })
          .select("*")
          .single();

        if (insertError) {
          throw insertError;
        }

        setSpecifications((currentSpecifications) => [
          ...currentSpecifications,
          data
        ]);
        notify({ title: t("specifications.created"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("specifications.createFailed"),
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

  const updateSpecification = useCallback(
    async (specificationId: string, updates: SpecificationUpdate) => {
      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: updateError } = await supabase
          .from("specifications")
          .update(updates)
          .eq("id", specificationId)
          .select("*")
          .single();

        if (updateError) {
          throw updateError;
        }

        setSpecifications((currentSpecifications) =>
          currentSpecifications.map((specification) =>
            specification.id === specificationId ? data : specification
          )
        );
        notify({ title: t("specifications.saved"), tone: "success" });

        return data;
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("specifications.saveFailed"),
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

  const reorderSpecifications = useCallback(
    async (orderedSpecificationIds: string[]) => {
      if (!projectId) {
        throw new Error(t("specifications.selectProjectRequired"));
      }

      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const updates = await Promise.all(
          orderedSpecificationIds.map((specificationId, index) =>
            supabase
              .from("specifications")
              .update({ sort_order: index * 10 })
              .eq("id", specificationId)
              .eq("project_id", projectId)
              .select("*")
              .single()
          )
        );
        const failedUpdate = updates.find((result) => result.error);

        if (failedUpdate?.error) {
          throw failedUpdate.error;
        }

        const updatedSpecifications = updates.flatMap((result) =>
          result.data ? [result.data] : []
        );
        const updatedMap = new Map(
          updatedSpecifications.map((specification) => [
            specification.id,
            specification
          ])
        );

        setSpecifications((currentSpecifications) =>
          currentSpecifications
            .map((specification) => updatedMap.get(specification.id) ?? specification)
            .sort((left, right) => {
              if (left.sort_order !== right.sort_order) {
                return left.sort_order - right.sort_order;
              }

              return right.updated_at.localeCompare(left.updated_at);
            })
        );
        notify({ title: t("specifications.saved"), tone: "success" });
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("specifications.saveFailed"),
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

  const deleteSpecification = useCallback(
    async (specificationId: string) => {
      if (!projectId) {
        throw new Error(t("specifications.selectProjectRequired"));
      }

      setSaving(true);

      try {
        const supabase = getSupabaseBrowserClient();
        const { error: taskDeleteError } = await supabase
          .from("tasks")
          .delete()
          .eq("project_id", projectId)
          .eq("specification_id", specificationId);

        if (taskDeleteError) {
          throw taskDeleteError;
        }

        const { error: deleteError } = await supabase
          .from("specifications")
          .delete()
          .eq("id", specificationId)
          .eq("project_id", projectId);

        if (deleteError) {
          throw deleteError;
        }

        setSpecifications((currentSpecifications) =>
          currentSpecifications.filter(
            (specification) => specification.id !== specificationId
          )
        );
        notify({ title: t("specifications.deleted"), tone: "success" });
      } catch (caughtError) {
        const message = getErrorMessage(caughtError);
        notify({
          title: t("specifications.deleteFailed"),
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

  useEffect(() => {
    void refreshSpecifications();
  }, [refreshSpecifications]);

  return {
    specifications,
    loading,
    saving,
    error,
    refreshSpecifications,
    createSpecification,
    updateSpecification,
    reorderSpecifications,
    deleteSpecification
  };
}
