"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../utils";
import { useTranslation } from "../i18n";

export type ButtonTheme = "primary" | "secondary" | "destructive" | "icon" | "link" | "default";

export const themes: Record<ButtonTheme | "base" | "disabled", string> = {
  base: "inline-flex cursor-pointer items-center justify-center rounded-md border-2 border-solid p-3 font-medium leading-[24px] transition-all duration-150 ease-in-out focus:border-gcds-blue-vivid focus:bg-gcds-blue-vivid focus:text-white-default focus:outline focus:outline-[3px] focus:outline-offset-2 focus:outline-gcds-blue-vivid active:top-0.5 active:bg-black active:text-white-default active:outline-[3px] active:outline-offset-2 active:outline-gcds-blue-vivid disabled:cursor-not-allowed disabled:!border-none disabled:bg-gray-light disabled:text-gray-dark",
  primary:
    "border-gcds-blue-800 bg-gcds-blue-muted text-white-default hover:border-gcds-blue-800 hover:bg-gcds-blue-800 hover:text-white-default active:border-black",
  secondary:
    "border-gcds-blue-800 bg-white-default text-gcds-blue-800 visited:text-gcds-blue-800 hover:bg-gcds-blue-100 hover:text-gcds-blue-800 active:border-black",
  destructive:
    "border-gcds-red-700 bg-gcds-red-700 text-white-default hover:border-gcds-red-900 hover:bg-gcds-red-900 active:border-black",
  icon: "ml-1.5 max-h-9 !rounded-full !border-none !p-1.5",
  link: "!border-none bg-transparent !p-0 text-gcds-blue-800 underline hover:no-underline focus:!text-white-default",
  default: "border-gcds-blue-800 bg-white-default text-gcds-blue-800 hover:bg-gcds-blue-100",
  disabled: "cursor-not-allowed border-none bg-gcds-grayscale-100 text-gcds-grayscale-800",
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
