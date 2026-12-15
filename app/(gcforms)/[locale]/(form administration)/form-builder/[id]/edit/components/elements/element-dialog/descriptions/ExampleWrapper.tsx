"use client";
import { cn } from "@lib/utils";
import { FormikProvider, useFormik } from "formik";
import React from "react";
import { useTranslation } from "@i18n/client";
import { FormikFormAdapterProvider } from "@gcforms/form-components/formik";

export const ExampleWrapper = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  const { t } = useTranslation("form-builder");

  const formik = useFormik({
    initialValues: {
      name: "",
      "test-address": "", // AddressComplete already uses formik, and double activation causes issues.
    },
    onSubmit: () => {
      return;
    },
  });

  return (
    <fieldset
      className={cn("relative mt-4! rounded-lg border border-slate-400 bg-white p-4!", className)}
    >
      <legend className="absolute -top-4 right-6 rounded border border-slate-500 bg-gray-50 px-2 py-1 text-slate-950">
        {t("addElementDialog.tryIt")}
      </legend>
      <FormikProvider value={formik}>
        <FormikFormAdapterProvider>{children}</FormikFormAdapterProvider>
      </FormikProvider>
    </fieldset>
  );
};
