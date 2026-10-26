import React, { useState } from "react";
import {
  Eye,
  EyeOff,
  Globe,
  LockKeyhole,
  LogIn,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import { useTheme } from "../context/ThemeContext.js";
import { IqraLogo } from "./IqraLogo.js";

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { language, setLanguage, isRtl } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("Admin@123456");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const isArabic = language === "ar";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const authenticated = await login(username.trim(), password);
      if (!authenticated) {
        setError(
          isArabic
            ? "اسم المستخدم أو كلمة المرور غير صحيحة."
            : "The username or password is incorrect.",
        );
      }
    } catch {
      setError(
        isArabic
          ? "تعذر الاتصال بخادم التطبيق. حاول مرة أخرى."
          : "Unable to reach the application server. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen min-h-[560px] w-screen flex-col overflow-auto bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
        <span className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
          IQRA HR Portal
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLanguage(isArabic ? "en" : "ar")}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <Globe className="h-3.5 w-3.5 text-cyan-500" />
            {isArabic ? "English" : "العربية"}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              isDark ? "Switch to light theme" : "Switch to dark theme"
            }
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              const electron = (
                window as Window & { electronAPI?: { close?: () => void } }
              ).electronAPI;
              if (electron?.close) electron.close();
              else window.close();
            }}
            aria-label={isArabic ? "إغلاق التطبيق" : "Close application"}
            className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-6">
        <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20 sm:p-10">
          <div className="mb-8 flex flex-col items-center text-center">
            <IqraLogo size="xl" />
            <div className="mt-8 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900 dark:bg-cyan-950/50 dark:text-cyan-300">
              <LockKeyhole className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-xl font-bold">
              {isArabic ? "تسجيل الدخول" : "Sign in"}
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {isArabic
                ? "أدخل بيانات حسابك للوصول إلى النظام."
                : "Enter your account credentials to access the portal."}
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
                {isArabic ? "اسم المستخدم" : "Username"}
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
                onChange={(event) => setUsername(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-left text-sm outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-950"
                dir="ltr"
              />
            </div>
            <div>
              <label
                htmlFor="login-password"
                className="mb-2 block text-sm font-semibold"
              >
                {isArabic ? "كلمة المرور" : "Password"}
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 pr-12 text-left text-sm outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-950"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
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
                ? isArabic
                  ? "جارٍ التحقق..."
                  : "Signing in..."
                : isArabic
                  ? "دخول آمن"
                  : "Sign in securely"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};
