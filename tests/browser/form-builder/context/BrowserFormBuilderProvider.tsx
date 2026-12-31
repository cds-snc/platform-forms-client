"use client";

import { createContext, useContext, ReactNode } from "react";
import { useTranslation } from "@root/i18n/client";

interface FormBuilderContextType {
  // i18n
  t: ReturnType<typeof useTranslation>["t"];
  i18n: ReturnType<typeof useTranslation>["i18n"];
}

const BrowserFormBuilderContext = createContext<FormBuilderContextType | null>(null);

interface BrowserFormBuilderProviderProps {
  children: ReactNode;
  overrides?: Partial<FormBuilderContextType>;
}

/**
 * Browser-only version of FormBuilderProvider that uses real i18n.
 * Use this for Vitest browser mode testing.
 */
export const BrowserFormBuilderProvider = ({
  children,
  overrides = {},
}: BrowserFormBuilderProviderProps) => {
  const { t, i18n } = useTranslation("form-builder");

  const value: FormBuilderContextType = {
    t,
    i18n,
    ...overrides, // Allow custom overrides for specific test needs
  };

  return (
    <BrowserFormBuilderContext.Provider value={value}>
      {children}
    </BrowserFormBuilderContext.Provider>
  );
};

/**
 * Hook to access the browser form builder context.
 * Must be used within BrowserFormBuilderProvider.
 */
export const useBrowserFormBuilder = () => {
  const context = useContext(BrowserFormBuilderContext);
  if (!context) {
    throw new Error("useBrowserFormBuilder must be used within BrowserFormBuilderProvider");
  }
  return context;
};
