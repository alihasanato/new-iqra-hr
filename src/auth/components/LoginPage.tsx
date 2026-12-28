import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import { Eye, EyeOff, Globe, LogIn, Moon, Sun, X } from "lucide-react";
import { IqraLogo } from "../../shared/components/IqraLogo.js";
import { useLoginPage } from "../hooks/useLoginPage.js";

export const LoginPage: React.FC = () => {
  const {
    isArabic,
    isRtl,
    isDark,
    username,
    password,
    showPassword,
    rememberMe,
    setRememberMe,
    isSubmitting,
    error,
    handleSubmit,
    handleLanguageToggle,
    handleThemeToggle,
    handleCloseClick,
    handleUsernameChange,
    handlePasswordChange,
    handlePasswordVisibilityToggle,
  } = useLoginPage();

  return (
    <div className="flex h-screen min-h-[560px] w-screen flex-col overflow-auto bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="app-drag-region flex h-12 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
        <span className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
          IQRA HR Portal
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLanguageToggle}
            className="app-no-drag flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <Globe className="h-3.5 w-3.5 text-cyan-500" />
            {getTranslation("ui.inline.english", isArabic ? "en" : "ar")}
          </button>
          <button
            type="button"
            onClick={handleThemeToggle}
            aria-label={
              isDark ? "Switch to light theme" : "Switch to dark theme"
            }
            className="app-no-drag rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={handleCloseClick}
            aria-label={getTranslation("ui.inline.close_application", isArabic ? "ar" : "en")}
            className="app-no-drag rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-6">
        <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20 sm:p-10">
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mt-8 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900 dark:bg-cyan-950/50 dark:text-cyan-300">
              <IqraLogo size="xl" />
            </div>
            <h1 className="mt-4 text-xl font-bold">
              {getTranslation("ui.inline.sign_in", isArabic ? "ar" : "en")}
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {getTranslation("ui.inline.enter_your_account_credentials_to_access_the_por", isArabic ? "ar" : "en")}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            dir={isRtl ? "rtl" : "ltr"}
            className="space-y-5"
          >
            <div>
              <label
                htmlFor="login-username"
                className="mb-2 block text-sm font-semibold"
              >
                {getTranslation("ui.inline.username", isArabic ? "ar" : "en")}
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                maxLength={32}
                value={username}
                onChange={handleUsernameChange}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-left text-sm outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-950"
                dir="ltr"
              />
            </div>
            <div>
              <label
                htmlFor="login-password"
                className="mb-2 block text-sm font-semibold"
              >
                {getTranslation("ui.inline.password", isArabic ? "ar" : "en")}
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={handlePasswordChange}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 pr-12 text-left text-sm outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-950"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={handlePasswordVisibilityToggle}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.currentTarget.checked)}
                className="app-no-drag h-4 w-4 rounded border-slate-300 accent-cyan-500"
              />
              {getTranslation("ui.inline.remember_me", isArabic ? "ar" : "en")}
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:cursor-wait disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {isSubmitting
                ? getTranslation("ui.inline.signing_in", isArabic ? "ar" : "en")
                : getTranslation("ui.inline.sign_in", isArabic ? "ar" : "en")}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};
