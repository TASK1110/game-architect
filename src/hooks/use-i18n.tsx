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
import {
  dictionaries,
  isLanguage,
  languageStorageKey,
  type Language,
  type TranslationKey
} from "@/lib/i18n/dictionaries";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type TranslationParams = Record<string, string | number>;

type I18nContextValue = {
  language: Language;
  loading: boolean;
  saving: boolean;
  setLanguage: (language: Language) => void;
  saveLanguage: (language: Language) => Promise<void>;
  t: (key: TranslationKey, params?: TranslationParams) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function getStoredLanguage() {
  if (typeof window === "undefined") {
    return "ja";
  }

  const storedLanguage = window.localStorage.getItem(languageStorageKey);
  return isLanguage(storedLanguage) ? storedLanguage : "ja";
}

function interpolate(template: string, params?: TranslationParams) {
  if (!params) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("ja");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const setLanguage = useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    window.localStorage.setItem(languageStorageKey, nextLanguage);
    document.documentElement.lang = nextLanguage;
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadLanguage() {
      const localLanguage = getStoredLanguage();
      setLanguage(localLanguage);

      try {
        const supabase = getSupabaseBrowserClient();
        const {
          data: { user }
        } = await supabase.auth.getUser();

        if (!user || cancelled) {
          return;
        }

        const { data, error } = await supabase
          .from("profiles")
          .select("language")
          .eq("id", user.id)
          .maybeSingle();

        if (error) {
          throw error;
        }

        if (data?.language && isLanguage(data.language)) {
          setLanguage(data.language);
          return;
        }

        await supabase
          .from("profiles")
          .upsert({ id: user.id, language: localLanguage }, { onConflict: "id" });
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadLanguage().catch(() => {
      if (!cancelled) {
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [setLanguage]);

  const saveLanguage = useCallback(
    async (nextLanguage: Language) => {
      setLanguage(nextLanguage);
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
          return;
        }

        const { error } = await supabase
          .from("profiles")
          .upsert({ id: user.id, language: nextLanguage }, { onConflict: "id" });

        if (error) {
          throw error;
        }
      } finally {
        setSaving(false);
      }
    },
    [setLanguage]
  );

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) => {
      const template = dictionaries[language][key] ?? dictionaries.ja[key] ?? key;
      return interpolate(template, params);
    },
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      loading,
      saving,
      setLanguage,
      saveLanguage,
      t
    }),
    [language, loading, saveLanguage, saving, setLanguage, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error("useI18n must be used within I18nProvider.");
  }

  return context;
}
