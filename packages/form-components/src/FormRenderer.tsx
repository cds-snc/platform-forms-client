"use client";

import type { ReactNode } from "react";
import type { Language, PublicFormRecord } from "./types";
import { FormVisibilityProvider } from "./adapters/visibility";
import { getRenderedForm, type ManagedChoices } from "./renderer";
import { useFormFlow } from "./adapters/flow";

export interface FormRendererProps {
  formRecord: PublicFormRecord;
  language: Language;
  managedChoices?: ManagedChoices;
  visibleElementIds?: ReadonlySet<string> | null;
  before?: ReactNode;
  after?: ReactNode;
}

export function FormRenderer({
  formRecord,
  language,
  managedChoices,
  visibleElementIds = null,
  before,
  after,
}: FormRendererProps) {
  return (
    <FormVisibilityProvider visibleElementIds={visibleElementIds}>
      {before}
      {getRenderedForm(formRecord, language, managedChoices)}
      {after}
    </FormVisibilityProvider>
  );
}

export function FlowFormRenderer(props: Omit<FormRendererProps, "visibleElementIds">) {
  const { visibleElementIds } = useFormFlow();
  return <FormRenderer {...props} visibleElementIds={visibleElementIds} />;
}
