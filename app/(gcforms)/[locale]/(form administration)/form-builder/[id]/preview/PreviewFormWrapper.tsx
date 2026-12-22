"use client";
import { PublicForm } from "@clientComponents/forms/Form/PublicForm";
import Markdown from "markdown-to-jsx/react";
import { useTranslation } from "@i18n/client";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { useSession } from "next-auth/react";
import { FormRecord } from "@gcforms/types";
import { TypeOmit } from "@lib/types";

// Component created to allow access to the parent GCFormsProvider context
export const PreviewFormWrapper = ({
  formRecord,
  disableSubmit,
  setSent,
}: {
  formRecord: TypeOmit<FormRecord, "name" | "deliveryOption">;
  disableSubmit: boolean;
  setSent: React.Dispatch<React.SetStateAction<string | null | undefined>>;
}) => {
  const { status } = useSession();
  const { translationLanguagePriority, getLocalizationAttribute } = useTemplateStore((s) => ({
    translationLanguagePriority: s.translationLanguagePriority,
    getLocalizationAttribute: s.getLocalizationAttribute,
  }));

  const translationNamespaces = ["common", "form-builder", "form-closed"];
  const { t } = useTranslation(translationNamespaces);
  const translatedT = useTranslation(translationNamespaces, { lng: translationLanguagePriority }).t;

  return (
    <PublicForm
      formRecord={formRecord}
      isPreview={true}
      language={translationLanguagePriority}
      t={translatedT}
      onSuccess={setSent}
      disableSubmit={disableSubmit}
      afterControls={
        status !== "authenticated" ? (
          <div
            id="PreviewSubmitButton"
            className="inline-block bg-purple-200 px-4 py-1"
            {...getLocalizationAttribute()}
          >
            <Markdown options={{ forceBlock: true }}>
              {t("signInToTest", { ns: "form-builder", lng: translationLanguagePriority })}
            </Markdown>
          </div>
        ) : undefined
      }
    />
  );
};
