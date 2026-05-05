"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";

const publicShellPaths = ["/login", "/auth"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isPublicShell = publicShellPaths.some((path) => pathname.startsWith(path));

  if (isPublicShell) {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <>
      <Sidebar />
      <main className="min-h-screen lg:pl-72">
        <div className="mx-auto flex w-full max-w-[1540px] flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>
    </>
  );
}
