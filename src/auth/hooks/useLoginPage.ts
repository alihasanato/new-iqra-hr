import { getTranslation } from "../../context/LanguageContext.js";
import { useEffect, useState } from "react";
import type React from "react";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useTheme } from "../../context/ThemeContext.js";

export function useLoginPage() {
  const { login } = useAuth();
  const { language, setLanguage, isRtl } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const isArabic = language === "ar";
  const rememberedLoginKey = "iqra_hr.remembered_login";

  useEffect(() => {
    try {
      const saved = localStorage.getItem(rememberedLoginKey);
      if (!saved) return;
      const credentials = JSON.parse(saved) as {
        username?: string;
        password?: string;
      };
      setUsername(
        typeof credentials.username === "string" ? credentials.username : "",
      );
      setPassword(
        typeof credentials.password === "string" ? credentials.password : "",
      );
      setRememberMe(true);
    } catch {
      localStorage.removeItem(rememberedLoginKey);
    }
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const authenticated = await login(username.trim(), password);
      if (!authenticated) {
        setError(
          getTranslation("ui.inline.the_username_or_password_is_incorrect", isArabic ? "ar" : "en"),
        );
      } else if (rememberMe) {
        localStorage.setItem(
          rememberedLoginKey,
          JSON.stringify({ username: username.trim(), password }),
        );
      } else {
        localStorage.removeItem(rememberedLoginKey);
      }
    } catch {
      setError(
        getTranslation("ui.inline.unable_to_reach_the_application_server_please_tr", isArabic ? "ar" : "en"),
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
  };
}
