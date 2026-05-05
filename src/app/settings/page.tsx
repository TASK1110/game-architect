"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Globe2,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
  UserRound
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { useI18n } from "@/hooks/use-i18n";
import { getErrorMessage, useToast } from "@/hooks/use-toast";
import { getAuthCallbackUrl } from "@/lib/auth/redirect";
import { clearLocalAuthState } from "@/lib/auth/session";
import { isLanguage, languageOptions } from "@/lib/i18n/dictionaries";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const router = useRouter();
  const { notify } = useToast();
  const {
    language,
    saveLanguage,
    saving: savingLanguage,
    t
  } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState(language);
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [deletionNonce, setDeletionNonce] = useState("");
  const [deletionNonceRequested, setDeletionNonceRequested] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [requestingDeletionNonce, setRequestingDeletionNonce] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [passwordSuccessMessage, setPasswordSuccessMessage] = useState<string | null>(
    null
  );

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();

    supabase.auth.getUser().then(({ data, error }) => {
      if (error) {
        notify({
          title: "User profile could not be loaded",
          description: error.message,
          tone: "error"
        });
      }

      setUser(data.user);
      setNewEmail(data.user?.email ?? "");
      setCurrentPassword("");
      setDeletionNonce("");
      setDeletionNonceRequested(false);
      setLoading(false);
    });
  }, [notify]);

  useEffect(() => {
    setSelectedLanguage(language);
  }, [language]);

  async function handleSaveLanguage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      await saveLanguage(selectedLanguage);
      notify({
        title: t("toast.languageSaved"),
        description: t("toast.languageSavedDescription"),
        tone: "success"
      });
    } catch (caughtError) {
      notify({
        title: t("toast.languageSaveFailed"),
        description: getErrorMessage(caughtError),
        tone: "error"
      });
    }
  }

  async function handleUpdateEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const email = newEmail.trim();

    if (!email || email === user?.email) {
      notify({
        title: t("settings.needNewEmail"),
        tone: "info"
      });
      return;
    }

    setSavingEmail(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.auth.updateUser(
        { email },
        {
          emailRedirectTo: getAuthCallbackUrl("/settings")
        }
      );

      if (error) {
        throw error;
      }

      setUser(data.user);
      notify({
        title: t("settings.emailChangeRequested"),
        description: t("settings.emailChangeDescription"),
        tone: "success"
      });
    } catch (caughtError) {
      notify({
        title: t("settings.emailChangeFailed"),
        description: getErrorMessage(caughtError),
        tone: "error"
      });
    } finally {
      setSavingEmail(false);
    }
  }

  async function handleUpdatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user?.email) {
      notify({
        title: t("settings.emailRequired"),
        description: t("settings.emailRequiredDescription"),
        tone: "error"
      });
      return;
    }

    if (!currentPassword) {
      setPasswordSuccessMessage(null);
      notify({
        title: t("settings.currentPasswordRequired"),
        tone: "error"
      });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordSuccessMessage(null);
      notify({
        title: t("settings.passwordTooShort"),
        description: t("settings.passwordTooShortDescription"),
        tone: "error"
      });
      return;
    }

    if (newPassword !== newPasswordConfirm) {
      setPasswordSuccessMessage(null);
      notify({
        title: t("settings.passwordMismatch"),
        tone: "error"
      });
      return;
    }

    setSavingPassword(true);
    setPasswordSuccessMessage(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword
      });

      if (reauthError) {
        throw new Error(t("settings.currentPasswordWrong"));
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) {
        throw error;
      }

      setCurrentPassword("");
      setNewPassword("");
      setNewPasswordConfirm("");
      setPasswordSuccessMessage(t("settings.passwordChangedInline"));
      notify({
        title: t("settings.passwordChanged"),
        description: t("settings.passwordChangedDescription"),
        tone: "success"
      });
    } catch (caughtError) {
      notify({
        title: t("settings.passwordChangeFailed"),
        description: getErrorMessage(caughtError),
        tone: "error"
      });
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      clearLocalAuthState();
      router.replace("/login");
      router.refresh();
    } catch (caughtError) {
      setSigningOut(false);
      notify({
        title: t("settings.signOutFailed"),
        description: getErrorMessage(caughtError),
        tone: "error"
      });
    }
  }

  async function handleRequestDeletionVerification() {
    const confirmed = window.confirm(t("settings.deleteConfirmSend"));

    if (!confirmed) {
      return;
    }

    setRequestingDeletionNonce(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.reauthenticate();

      if (error) {
        throw error;
      }

      setDeletionNonceRequested(true);
      notify({
        title: t("settings.deleteNonceTitle"),
        description: t("settings.deleteNonceDescription"),
        tone: "success"
      });
    } catch (caughtError) {
      notify({
        title: t("settings.deleteNonceFailed"),
        description: getErrorMessage(caughtError),
        tone: "error"
      });
    } finally {
      setRequestingDeletionNonce(false);
    }
  }

  async function handleDeleteAccount() {
    if (!deletionNonce.trim()) {
      notify({
        title: t("settings.deleteNonceRequired"),
        description: t("settings.deleteNonceRequiredDescription"),
        tone: "error"
      });
      return;
    }

    const confirmed = window.confirm(t("settings.deleteConfirmFinal"));

    if (!confirmed) {
      return;
    }

    setDeletingAccount(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: nonceError } = await supabase.auth.updateUser({
        data: {
          deletion_verified_at: new Date().toISOString()
        },
        nonce: deletionNonce.trim()
      });

      if (nonceError) {
        throw nonceError;
      }

      const { error } = await supabase.rpc("delete_current_user");

      if (error) {
        throw error;
      }

      await supabase.auth.signOut();
      clearLocalAuthState();
      notify({
        title: t("settings.accountDeleted"),
        tone: "success"
      });
      router.replace("/login");
      router.refresh();
    } catch (caughtError) {
      setDeletingAccount(false);
      notify({
        title: t("settings.accountDeleteFailed"),
        description: t("settings.accountDeleteFailedHint", {
          message: getErrorMessage(caughtError)
        }),
        tone: "error"
      });
    }
  }

  if (loading) {
    return (
      <div className="panel-ring rounded-lg bg-panel/80 p-8 text-muted">
        <div className="flex items-center gap-3">
          <Loader2 className="size-5 animate-spin text-accent" aria-hidden="true" />
          {t("settings.loading")}
        </div>
      </div>
    );
  }

  const provider = user?.app_metadata.provider ?? "email";
  const confirmedAt = user?.confirmed_at
    ? t("common.confirmed")
    : t("common.unconfirmed");

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-line/60 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <Settings2 className="size-4" aria-hidden="true" />
            {t("settings.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-ink sm:text-4xl">
            {t("settings.title")}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            {t("settings.description")}
          </p>
        </div>
        <button
          className="inline-flex h-11 w-fit items-center justify-center gap-2 rounded-lg border border-line/70 bg-panel/80 px-4 text-sm font-semibold text-ink transition hover:border-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-60"
          disabled={signingOut}
          onClick={handleSignOut}
          type="button"
        >
          <LogOut className="size-4" aria-hidden="true" />
          {signingOut ? t("settings.signingOut") : t("settings.signOut")}
        </button>
      </header>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)]">
        <aside className="space-y-5">
          <div className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur">
            <div className="flex items-start gap-4">
              <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent text-black">
                <UserRound className="size-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-accent">Account</p>
                <h2 className="mt-1 truncate text-xl font-semibold text-ink">
                  {user?.email ?? t("settings.emailUnset")}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {t("common.provider")}: {provider} / Email: {confirmedAt}
                </p>
              </div>
            </div>
          </div>

          <form
            className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur"
            onSubmit={handleSaveLanguage}
          >
            <p className="flex items-center gap-2 text-sm font-medium text-accent">
              <Globe2 className="size-4" aria-hidden="true" />
              {t("common.language")}
            </p>
            <h2 className="mt-2 text-xl font-semibold text-ink">
              {t("settings.languageTitle")}
            </h2>
            <label className="mt-5 block">
              <span className="text-sm font-medium text-muted">
                {t("settings.systemLanguage")}
              </span>
              <select
                className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition focus:border-accent/60"
                onChange={(event) => {
                  const nextLanguage = event.target.value;
                  if (isLanguage(nextLanguage)) {
                    setSelectedLanguage(nextLanguage);
                  }
                }}
                value={selectedLanguage}
              >
                {languageOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={savingLanguage}
              type="submit"
            >
              <Save className="size-4" aria-hidden="true" />
              {savingLanguage ? t("common.saving") : t("common.save")}
            </button>
          </form>
        </aside>

        <div className="space-y-5">
          <form
            className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur"
            onSubmit={handleUpdateEmail}
          >
            <p className="flex items-center gap-2 text-sm font-medium text-accent">
              <Mail className="size-4" aria-hidden="true" />
              Email
            </p>
            <h2 className="mt-2 text-xl font-semibold text-ink">
              {t("settings.emailTitle")}
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              {t("settings.currentEmail", {
                email: user?.email ?? t("settings.emailUnset")
              })}
            </p>
            <p className="mt-2 rounded-lg border border-accent/40 bg-accent/10 p-3 text-xs leading-5 text-muted">
              {t("settings.emailNotice")}
            </p>
            <label className="mt-5 block">
              <span className="text-sm font-medium text-muted">
                {t("settings.newEmail")}
              </span>
              <input
                className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                onChange={(event) => setNewEmail(event.target.value)}
                placeholder="new@example.com"
                type="email"
                value={newEmail}
              />
            </label>
            <button
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={savingEmail}
              type="submit"
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              {savingEmail ? t("settings.requesting") : t("settings.requestChange")}
            </button>
          </form>

          <form
            className="panel-ring rounded-lg bg-panel/80 p-5 backdrop-blur"
            onSubmit={handleUpdatePassword}
          >
            <p className="flex items-center gap-2 text-sm font-medium text-accent">
              <KeyRound className="size-4" aria-hidden="true" />
              Password
            </p>
            <h2 className="mt-2 text-xl font-semibold text-ink">
              {t("settings.passwordTitle")}
            </h2>
            <p className="mt-3 rounded-lg border border-line/60 bg-canvas/50 p-3 text-xs leading-5 text-muted">
              {t("settings.passwordNotice")}
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-muted">
                  {t("settings.currentPassword")}
                </span>
                <input
                  className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  onChange={(event) => {
                    setPasswordSuccessMessage(null);
                    setCurrentPassword(event.target.value);
                  }}
                  placeholder={t("settings.currentPassword")}
                  type="password"
                  value={currentPassword}
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-muted">
                  {t("settings.newPassword")}
                </span>
                <input
                  className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  minLength={6}
                  onChange={(event) => {
                    setPasswordSuccessMessage(null);
                    setNewPassword(event.target.value);
                  }}
                  placeholder={t("settings.passwordMinPlaceholder")}
                  type="password"
                  value={newPassword}
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-muted">
                  {t("settings.confirmPassword")}
                </span>
                <input
                  className="mt-2 h-11 w-full rounded-lg border border-line/60 bg-canvas/50 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent/60"
                  minLength={6}
                  onChange={(event) => {
                    setPasswordSuccessMessage(null);
                    setNewPasswordConfirm(event.target.value);
                  }}
                  placeholder={t("settings.confirmPasswordPlaceholder")}
                  type="password"
                  value={newPasswordConfirm}
                />
              </label>
            </div>
            {passwordSuccessMessage && (
              <div className="mt-4 rounded-lg border border-emerald-400/50 bg-emerald-400/10 p-3 text-sm leading-6 text-emerald-100">
                <div className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p>{passwordSuccessMessage}</p>
                </div>
              </div>
            )}
            <button
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-black transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={savingPassword}
              type="submit"
            >
              <ShieldCheck className="size-4" aria-hidden="true" />
              {savingPassword ? t("settings.changing") : t("settings.changePassword")}
            </button>
          </form>

          <section className="rounded-lg border border-red-400/50 bg-red-400/10 p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-red-200">
              <AlertTriangle className="size-4" aria-hidden="true" />
              {t("settings.dangerZone")}
            </p>
            <h2 className="mt-2 text-xl font-semibold text-ink">
              {t("settings.deleteAccount")}
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              {t("settings.deleteNotice")}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
              <input
                className="h-10 rounded-lg border border-red-400/40 bg-canvas/50 px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-red-300"
                onChange={(event) => setDeletionNonce(event.target.value)}
                placeholder={t("settings.deleteNoncePlaceholder")}
                value={deletionNonce}
              />
              <button
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-400/50 px-4 text-sm font-semibold text-red-200 transition hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={requestingDeletionNonce}
                onClick={handleRequestDeletionVerification}
                type="button"
              >
                {requestingDeletionNonce && (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                {t("settings.sendDeleteEmail")}
              </button>
            </div>
            {deletionNonceRequested && (
              <p className="mt-3 text-xs leading-5 text-muted">
                {t("settings.deleteNonceSent")}
              </p>
            )}
            <button
              className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-400 px-4 text-sm font-semibold text-black transition hover:bg-red-300 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={deletingAccount || !deletionNonce.trim()}
              onClick={handleDeleteAccount}
              type="button"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {deletingAccount ? t("settings.deleting") : t("settings.deleteButton")}
            </button>
          </section>
        </div>
      </section>
    </div>
  );
}
