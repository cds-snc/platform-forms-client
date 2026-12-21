"use client";

import {
  Button,
  type Language,
  type PublicFormRecord,
  type Responses,
} from "@gcforms/form-components";
import { useTranslation } from "@fillerI18n/client";
import { downloadProgressHtml } from "@fillerLib/client/saveProgress";
import { useState } from "react";

export function SaveAndResume({
  formRecord,
  values,
  currentGroup,
  language,
}: {
  formRecord: PublicFormRecord;
  values: Responses;
  currentGroup: string;
  language: Language;
}) {
  const { t } = useTranslation("common");
  const [open, setOpen] = useState(false);
  const save = () =>
    downloadProgressHtml({
      formRecord,
      values,
      currentGroup,
      language,
      host: window.location.origin,
    });

  return (
    <>
      <div className="tablet:flex hidden items-center gap-4">
        <Button type="button" theme="secondary" onClick={save}>
          {t("saveAndResume.saveBtn")}
        </Button>
        <a
          className="font-bold underline"
          href={`/${language}/id/${formRecord.id}/resume`}
        >
          {t("saveAndResume.loadAnswers")}
        </a>
      </div>
      <div className="tablet:hidden">
        <Button type="button" theme="secondary" onClick={() => setOpen(true)}>
          {t("saveAndResume.more")}...
        </Button>
      </div>
      {open && (
        <div
          className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-400 bg-white p-6 shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-resume-title"
        >
          <div className="mx-auto flex max-w-2xl flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <h2 id="save-resume-title">{t("saveAndResume.more")}</h2>
              <Button
                type="button"
                theme="link"
                aria-label={t("close")}
                onClick={() => setOpen(false)}
              >
                {t("close")}
              </Button>
            </div>
            <Button
              type="button"
              theme="secondary"
              onClick={() => {
                save();
                setOpen(false);
              }}
            >
              {t("saveAndResume.saveToDevice")}
            </Button>
            <a
              className="block rounded-full border-2 border-slate-900 bg-slate-100 px-6 py-4 text-center font-bold"
              href={`/${language}/id/${formRecord.id}/resume`}
            >
              {t("saveAndResume.resumeForm")}
            </a>
            <p>{t("saveAndResume.protectYourDataNote")}</p>
          </div>
        </div>
      )}
    </>
  );
}
