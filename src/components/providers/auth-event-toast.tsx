"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useI18n } from "@/hooks/use-i18n";
import { useToast } from "@/hooks/use-toast";

export function AuthEventToast() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { notify } = useToast();
  const { t } = useI18n();

  useEffect(() => {
    const authEvent = searchParams.get("auth");

    if (authEvent === "oauth") {
      notify({
        title: t("auth.googleCompleted"),
        description: t("auth.googleCompletedDescription"),
        tone: "success"
      });
      router.replace(window.location.pathname);
    }

    if (authEvent === "email_change") {
      notify({
        title: t("auth.emailChangeCompleted"),
        description: t("auth.emailChangeCompletedDescription"),
        tone: "success"
      });
      router.replace(window.location.pathname);
    }
  }, [notify, router, searchParams, t]);

  return null;
}
