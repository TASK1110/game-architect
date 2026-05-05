"use client";

import { CheckCircle2, Info, TriangleAlert, X, XCircle } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode
} from "react";
import {
  dictionaries,
  isLanguage,
  languageStorageKey
} from "@/lib/i18n/dictionaries";
import { useI18n } from "./use-i18n";

type ToastTone = "success" | "error" | "info";

type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
};

type Toast = ToastInput & {
  id: string;
  tone: ToastTone;
};

type ToastContextValue = {
  notify: (toast: ToastInput) => void;
  remove: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const toneClassNames: Record<ToastTone, string> = {
  success: "border-emerald-400/50 bg-emerald-400/10 text-emerald-200",
  error: "border-red-400/50 bg-red-400/10 text-red-200",
  info: "border-accent/50 bg-accent/10 text-accent"
};

const toneIcons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const { t } = useI18n();

  const remove = useCallback((id: string) => {
    setToasts((currentToasts) => currentToasts.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (toast: ToastInput) => {
      const id = crypto.randomUUID();
      const nextToast: Toast = {
        id,
        title: toast.title,
        description: toast.description,
        tone: toast.tone ?? "info"
      };

      setToasts((currentToasts) => [nextToast, ...currentToasts].slice(0, 4));
      window.setTimeout(() => remove(id), 4200);
    },
    [remove]
  );

  const value = useMemo(() => ({ notify, remove }), [notify, remove]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed right-4 top-4 z-50 flex w-[min(380px,calc(100vw-2rem))] flex-col gap-3">
        {toasts.map((toast) => {
          const Icon = toneIcons[toast.tone];

          return (
            <div
              key={toast.id}
              className={`rounded-lg border bg-panel/95 p-4 shadow-focus backdrop-blur-xl ${toneClassNames[toast.tone]}`}
              role={toast.tone === "error" ? "alert" : "status"}
            >
              <div className="flex items-start gap-3">
                <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-1 text-xs leading-5 text-muted">
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  className="grid size-7 shrink-0 place-items-center rounded-md text-muted transition hover:bg-white/10 hover:text-ink"
                  aria-label={t("toast.close")}
                  onClick={() => remove(toast.id)}
                  type="button"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider.");
  }

  return context;
}

export function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  const storedLanguage =
    typeof window === "undefined"
      ? "ja"
      : window.localStorage.getItem(languageStorageKey);
  const language = isLanguage(storedLanguage) ? storedLanguage : "ja";

  return dictionaries[language]["errors.unexpected"];
}

export function InlineAlert({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-amber-400/50 bg-amber-400/10 p-3 text-sm leading-6 text-amber-200">
      <div className="flex gap-2">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>{message}</p>
      </div>
    </div>
  );
}
