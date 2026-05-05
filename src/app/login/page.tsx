"use client";

import {
  ArrowRight,
  CheckCircle2,
  Gamepad2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useI18n } from "@/hooks/use-i18n";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getErrorMessage, useToast } from "@/hooks/use-toast";
import { getAuthCallbackUrl } from "@/lib/auth/redirect";
import { clearLocalAuthState } from "@/lib/auth/session";

type AuthMode = "login" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const { notify } = useToast();
  const { t } = useI18n();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [redirectPath, setRedirectPath] = useState("/");
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authErrorNotice, setAuthErrorNotice] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    const authError = params.get("auth_error");
    const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

    setRedirectPath(safeNext);

    if (authError) {
      notify({
        title: t("auth.linkFailed"),
        description: authError,
        tone: "error"
      });
      window.history.replaceState(null, "", "/login");
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        router.replace(safeNext);
      } else {
        clearLocalAuthState();
        setCheckingSession(false);
      }
    });
  }, [notify, router, t]);

  async function handleGoogleLogin() {
    if (loading) {
      return;
    }

    setLoading(true);
    setAuthNotice(null);
    setAuthErrorNotice(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const redirectTo = getAuthCallbackUrl(redirectPath);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            access_type: "offline",
            prompt: "consent"
          }
        }
      });

      if (error) {
        throw error;
      }
    } catch (caughtError) {
      setLoading(false);
      notify({
        title: t("login.googleFailed"),
        description: getErrorMessage(caughtError),
        tone: "error"
      });
    }
  }

  async function handleEmailAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) {
      return;
    }

    setLoading(true);
    setAuthNotice(null);
    setAuthErrorNotice(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const normalizedEmail = email.trim().toLowerCase();
      const authResult =
        mode === "login"
          ? await supabase.auth.signInWithPassword({
              email: normalizedEmail,
              password
            })
          : await supabase.auth.signUp({
              email: normalizedEmail,
              password,
              options: {
                emailRedirectTo: getAuthCallbackUrl(redirectPath)
              }
            });

      if (mode === "signup") {
        console.info("[GameArchitect auth] signUp response", {
          error: authResult.error,
          hasSession: Boolean(authResult.data.session),
          userId: authResult.data.user?.id ?? null,
          email: authResult.data.user?.email ?? normalizedEmail,
          identitiesCount: authResult.data.user?.identities?.length ?? null
        });
      }

      if (authResult.error) {
        if (mode === "signup") {
          console.error("[GameArchitect auth] signUp error", authResult.error);
        }
        throw authResult.error;
      }

      if (
        mode === "signup" &&
        Array.isArray(authResult.data.user?.identities) &&
        authResult.data.user.identities.length === 0
      ) {
        console.warn(
          "[GameArchitect auth] signUp returned a user with no identities. The email may already be registered or confirmation delivery may have been suppressed.",
          authResult.data.user
        );
        setAuthErrorNotice(t("login.signupMaybeExisting"));
        notify({
          title: t("login.signupFailed"),
          description: t("login.signupMaybeExisting"),
          tone: "error"
        });
        setLoading(false);
        return;
      }

      if (mode === "signup" && !authResult.data.session) {
        setAuthNotice(t("login.confirmationInline"));
        notify({
          title: t("login.confirmationSent"),
          description: t("login.confirmationDescription"),
          tone: "success"
        });
        setLoading(false);
        return;
      }

      if (mode === "signup" && authResult.data.session) {
        await supabase.auth.signOut();
        clearLocalAuthState();
        notify({
          title: t("login.confirmEmailRequired"),
          description: t("login.confirmEmailRequiredDescription"),
          tone: "error"
        });
        setLoading(false);
        return;
      }

      notify({ title: t("login.loggedIn"), tone: "success" });
      router.replace(redirectPath);
      router.refresh();
    } catch (caughtError) {
      if (mode === "signup") {
        console.error("[GameArchitect auth] signUp failed", caughtError);
      }
      setAuthErrorNotice(getErrorMessage(caughtError));
      notify({
        title: mode === "login" ? t("login.loginFailed") : t("login.signupFailed"),
        description: getErrorMessage(caughtError),
        tone: "error"
      });
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="flex items-center gap-3 text-muted">
          <Loader2 className="size-5 animate-spin text-accent" aria-hidden="true" />
          {t("login.checkingSession")}
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,0.65fr)]">
      <section className="hidden border-r border-line/60 bg-panel/55 p-10 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-lg bg-accent text-sm font-black text-black">
            GA
          </div>
          <div>
            <p className="text-lg font-semibold text-ink">GameArchitect</p>
            <p className="text-sm text-muted">{t("app.tagline")}</p>
          </div>
        </div>

        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-sm font-semibold text-accent">
            <Sparkles className="size-4" aria-hidden="true" />
            {t("login.heroEyebrow")}
          </p>
          <h1 className="mt-5 text-5xl font-semibold tracking-normal text-ink">
            {t("login.heroTitle")}
          </h1>
          <p className="mt-5 text-base leading-8 text-muted">
            {t("login.heroDescription")}
          </p>
        </div>

        <div className="grid gap-3 text-sm text-muted">
          <p className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-accent" aria-hidden="true" />
            {t("login.authProtected")}
          </p>
          <p className="flex items-center gap-2">
            <Gamepad2 className="size-4 text-accent" aria-hidden="true" />
            {t("login.redirectAfterLogin")}
          </p>
        </div>
      </section>

      <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
        <div className="panel-ring w-full max-w-md rounded-lg bg-panel/90 p-6 shadow-focus backdrop-blur">
          <div className="text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-lg bg-accent text-black">
              <KeyRound className="size-6" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-2xl font-semibold text-ink">
              {mode === "login" ? t("login.login") : t("login.signup")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {t("login.description")}
            </p>
          </div>

          <button
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-line/70 bg-canvas/50 px-4 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
            disabled={loading}
            onClick={handleGoogleLogin}
            type="button"
          >
            <span className="grid size-5 place-items-center rounded-full bg-white text-xs font-black text-black">
              G
            </span>
            {t("login.google")}
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line/70" />
            {t("login.or")}
            <span className="h-px flex-1 bg-line/70" />
          </div>

          <form className="space-y-4" onSubmit={handleEmailAuth}>
            {authNotice && (
              <div className="rounded-lg border border-emerald-400/50 bg-emerald-400/10 p-3 text-sm leading-6 text-emerald-100">
                <div className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p>{authNotice}</p>
                </div>
              </div>
            )}

            {authErrorNotice && (
              <div className="rounded-lg border border-red-400/50 bg-red-400/10 p-3 text-sm leading-6 text-red-100">
                {authErrorNotice}
              </div>
            )}

            <label className="block">
              <span className="text-sm font-medium text-muted">{t("common.email")}</span>
              <span className="mt-2 flex h-12 items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 transition focus-within:border-accent/60">
                <Mail className="size-4 shrink-0 text-accent" aria-hidden="true" />
                <input
                  className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
                  onChange={(event) => {
                    setAuthNotice(null);
                    setAuthErrorNotice(null);
                    setEmail(event.target.value);
                  }}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={email}
                />
              </span>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-muted">
                {t("common.password")}
              </span>
              <span className="mt-2 flex h-12 items-center gap-2 rounded-lg border border-line/60 bg-canvas/50 px-3 transition focus-within:border-accent/60">
                <Lock className="size-4 shrink-0 text-accent" aria-hidden="true" />
                <input
                  className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
                  minLength={6}
                  onChange={(event) => {
                    setAuthNotice(null);
                    setAuthErrorNotice(null);
                    setPassword(event.target.value);
                  }}
                  placeholder={t("login.passwordPlaceholder")}
                  required
                  type="password"
                  value={password}
                />
              </span>
            </label>

            <button
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={loading}
              type="submit"
            >
              {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {mode === "login" ? t("login.emailLogin") : t("login.emailSignup")}
              {!loading && <ArrowRight className="size-4" aria-hidden="true" />}
            </button>
          </form>

          <button
            className="mt-5 w-full text-center text-sm font-semibold text-accent transition hover:text-ink"
            disabled={loading}
            onClick={() => {
              setAuthNotice(null);
              setAuthErrorNotice(null);
              setMode((currentMode) =>
                currentMode === "login" ? "signup" : "login"
              );
            }}
            type="button"
          >
            {mode === "login"
              ? t("login.switchToSignup")
              : t("login.switchToLogin")}
          </button>
        </div>
      </main>
    </div>
  );
}
