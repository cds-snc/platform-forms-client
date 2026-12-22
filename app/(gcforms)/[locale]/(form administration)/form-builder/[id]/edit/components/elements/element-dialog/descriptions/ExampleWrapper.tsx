"use client";
import { cn } from "@lib/utils";
import React from "react";
import { useTranslation } from "@i18n/client";
import { FormStateProvider } from "@gcforms/form-components";
import { useFormState } from "@gcforms/form-components/react";

export const ExampleWrapper = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  const { t } = useTranslation("form-builder");

  const formState = useFormState(() => ({
    name: "",
    "test-address": "",
  }));

  return (
    <fieldset
      className={cn("relative mt-4! rounded-lg border border-slate-400 bg-white p-4!", className)}
    >
      <legend className="absolute -top-4 right-6 rounded border border-slate-500 bg-gray-50 px-2 py-1 text-slate-950">
        {t("addElementDialog.tryIt")}
      </legend>
      <FormStateProvider useField={formState.useField}>{children}</FormStateProvider>
    </fieldset>
  );
};
