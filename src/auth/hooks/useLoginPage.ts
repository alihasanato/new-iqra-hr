import { useState } from "react";
import type React from "react";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useTheme } from "../../context/ThemeContext.js";

export function useLoginPage() {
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

  const handleLanguageToggle = () => {
    setLanguage(isArabic ? "en" : "ar");
  };

  const handleThemeToggle = () => {
    toggleTheme();
  };

  const handleCloseClick = () => {
    const electron = (
      window as Window & { electronAPI?: { close?: () => void } }
    ).electronAPI;
    if (electron?.close) electron.close();
    else window.close();
  };

  const handleUsernameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setUsername(event.currentTarget.value);
  };

  const handlePasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.currentTarget.value);
  };

  const handlePasswordVisibilityToggle = () => {
    setShowPassword((value) => !value);
  };

  return {
    isArabic,
    isRtl,
    isDark,
    username,
    setUsername,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    isSubmitting,
    error,
    handleSubmit,
    handleLanguageToggle,
    handleThemeToggle,
    handleCloseClick,
    handleUsernameChange,
    handlePasswordChange,
    handlePasswordVisibilityToggle,
  };
}
