"use client";

import { AlertTriangle, Trash2, X } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

type SpecificationDeleteDialogProps = {
  open: boolean;
  saving: boolean;
  specificationTitle: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function SpecificationDeleteDialog({
  open,
  saving,
  specificationTitle,
  onCancel,
  onConfirm
}: SpecificationDeleteDialogProps) {
  const { t } = useI18n();

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 px-4 backdrop-blur-sm">
      <section className="panel-ring w-full max-w-lg rounded-lg bg-panel p-5 shadow-focus">
        <div className="flex items-start justify-between gap-4 border-b border-line/60 pb-4">
          <div className="flex min-w-0 gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-lg border border-red-300/50 bg-red-400/10 text-red-200">
              <AlertTriangle className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-red-200">
                {t("specifications.deleteDialogEyebrow")}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-ink">
                {t("specifications.deleteDialogTitle")}
              </h2>
            </div>
          </div>
          <button
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-line/70 text-muted transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
            aria-label={t("common.close")}
            disabled={saving}
            onClick={onCancel}
            type="button"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-5 text-sm leading-6 text-muted">
          {t("specifications.deleteDialogDescription")}
        </p>
        <p className="mt-4 rounded-lg border border-line/60 bg-canvas/50 p-3 text-sm font-semibold leading-6 text-ink">
          {t("specifications.deleteTarget", { title: specificationTitle })}
        </p>

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            className="h-11 rounded-lg border border-line/70 px-4 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
            disabled={saving}
            onClick={onCancel}
            type="button"
          >
            {t("common.cancel")}
          </button>
          <button
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-red-400 px-4 text-sm font-semibold text-black transition hover:bg-red-300 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={saving}
            onClick={onConfirm}
            type="button"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {saving
              ? t("common.saving")
              : t("specifications.confirmDeleteAction")}
          </button>
        </div>
      </section>
    </div>
  );
}
