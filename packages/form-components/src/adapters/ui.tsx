"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../utils";
import { useTranslation } from "../i18n";

export type ButtonTheme = "primary" | "secondary" | "destructive" | "icon" | "link" | "default";

export const themes: Record<ButtonTheme | "base" | "disabled", string> = {
  base: "inline-flex cursor-pointer items-center justify-center font-semibold",
  primary: "gc-button gc-button--primary",
  secondary: "gc-button gc-button--secondary",
  destructive: "gc-button gc-button--destructive",
  icon: "gc-button gc-button--icon",
  link: "gc-button gc-button--link",
  default: "gc-button",
  disabled: "cursor-not-allowed opacity-60",
};

export function Button({
  type = "button",
  theme = "primary",
  className,
  loading,
  children,
  dataTestId,
  buttonRef,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  theme?: ButtonTheme;
  loading?: boolean;
  dataTestId?: string;
  buttonRef?: (element: HTMLButtonElement) => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <button
      type={type}
      ref={buttonRef}
      data-testid={dataTestId}
      className={cn(themes.base, loading ? themes.disabled : themes[theme], className)}
      {...props}
    >
      {children}
      {loading && (
        <span className="sr-only" aria-live="polite">
          {t("loadingResult")}
        </span>
      )}
    </button>
  );
}
