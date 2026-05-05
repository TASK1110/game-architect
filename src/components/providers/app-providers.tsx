"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AuthEventToast } from "./auth-event-toast";
import { I18nProvider } from "@/hooks/use-i18n";
import { ProjectsProvider } from "@/hooks/use-projects";
import { ToastProvider } from "@/hooks/use-toast";

export function AppProviders({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const publicPaths = ["/login", "/auth"];
  const isPublicPath = publicPaths.some((path) => pathname.startsWith(path));

  if (isPublicPath) {
    return (
      <I18nProvider>
        <ToastProvider>{children}</ToastProvider>
      </I18nProvider>
    );
  }

  return (
    <I18nProvider>
      <ToastProvider>
        <ProjectsProvider>
          <Suspense fallback={null}>
            <AuthEventToast />
          </Suspense>
          {children}
        </ProjectsProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
