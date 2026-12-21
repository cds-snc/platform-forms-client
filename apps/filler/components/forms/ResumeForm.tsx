"use client";

import type { Language, Responses } from "@gcforms/types";
import { Button } from "@gcforms/form-components";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useTranslation } from "@fillerI18n/client";

function rejectUnsafeKeys(key: string, value: unknown) {
  return ["__proto__", "constructor", "prototype"].includes(key)
    ? undefined
    : value;
}

type SavedProgress = {
  id: string;
  values: Responses;
  currentGroup: string;
  language?: Language;
};

export function ResumeForm({
  formId,
  language,
  title,
}: {
  formId: string;
  language: Language;
  title: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation("common");
  const [error, setError] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const [mismatched, setMismatched] = useState<SavedProgress>();

  function saveAndContinue(progress: SavedProgress) {
    sessionStorage.setItem(
      `gcforms:${formId}`,
      JSON.stringify({
        values: progress.values,
        currentGroup: progress.currentGroup,
        language: progress.language ?? language,
        restoredAt: Date.now(),
      }),
    );
    router.push(`/${language}/id/${formId}`);
  }

  async function readProgress(file?: File) {
    if (!file) return;
    try {
      const html = await file.text();
      const document = new DOMParser().parseFromString(html, "text/html");
      const encoded = document.getElementById("form-data")?.textContent;
      if (!encoded) throw new Error("Missing form data");
      const wrapper = JSON.parse(encoded, rejectUnsafeKeys);
      if (
        !wrapper ||
        typeof wrapper !== "object" ||
        typeof wrapper.data !== "string"
      ) {
        throw new Error("Invalid saved response");
      }
      const decoded = JSON.parse(
        new TextDecoder().decode(
          Uint8Array.from(atob(wrapper.data), (char) => char.charCodeAt(0)),
        ),
        rejectUnsafeKeys,
      ) as SavedProgress;
      if (
        !decoded ||
        typeof decoded !== "object" ||
        typeof decoded.id !== "string" ||
        !decoded.values ||
        typeof decoded.currentGroup !== "string"
      ) {
        throw new Error("Invalid form data");
      }
      setError(undefined);
      if (decoded.id !== formId) {
        setMismatched(decoded);
        return;
      }
      saveAndContinue(decoded);
    } catch {
      setMismatched(undefined);
      setError(t("saveAndResume.resumeUploadError.description"));
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="gc-form-wrapper">
      <div className="mx-auto max-w-4xl">
        <h1 tabIndex={-1}>{title}</h1>
        <label>
          <div
            role="button"
            tabIndex={0}
            aria-label={t("saveAndResume.resumePage.upload.title")}
            aria-describedby="resume-upload-description"
            aria-pressed={dragging}
            className={`mb-8 flex min-h-50 w-full cursor-pointer flex-col items-center justify-center rounded-3xl border-3 border-dashed p-10 transition-colors focus:border-gcds-blue-vivid focus:outline-[3px] focus:outline-offset-2 focus:outline-gcds-blue-vivid ${
              dragging
                ? "border-indigo-700 bg-violet-200"
                : "border-indigo-500 bg-violet-50 hover:border-indigo-700 hover:bg-violet-200"
            }`}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setDragging(false);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              void readProgress(event.dataTransfer.files[0]);
            }}
          >
            <h2 className="mb-2 text-2xl">
              {t("saveAndResume.resumePage.upload.title")}
            </h2>
            <p id="resume-upload-description" className="text-sm">
              {t("saveAndResume.resumePage.upload.description")}
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".html,text/html"
            className="hidden"
            onChange={(event) => void readProgress(event.target.files?.[0])}
          />
        </label>

        {error && (
          <p className="gc-error-message mb-6" role="alert">
            {error}
          </p>
        )}

        <div className="mb-10 flex border-b border-slate-500 p-2">
          <div>
            <h2>{t("saveAndResume.resumePage.readyToContinue.title")}</h2>
            <p>{t("saveAndResume.resumePage.readyToContinue.intro")}</p>
            <p>{t("saveAndResume.resumePage.readyToContinue.text1")}</p>
            <p>{t("saveAndResume.resumePage.readyToContinue.text2")}</p>
            <p>{t("saveAndResume.resumePage.readyToContinue.text3")}</p>
            <p className="mb-10">
              {t("saveAndResume.resumePage.readyToContinue.text4")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          theme="secondary"
          onClick={() => router.push(`/${language}/id/${formId}`)}
        >
          {t("saveAndResume.resumePage.restart.title")}
        </Button>
      </div>

      {mismatched && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-500/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mismatched-form-title"
        >
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <h2 id="mismatched-form-title">
              {t("saveAndResume.resumePage.mismatchedForm.title")}
            </h2>
            <p>{t("saveAndResume.resumePage.mismatchedForm.description")}</p>
            <p>{t("saveAndResume.resumePage.mismatchedForm.warning")}</p>
            <p>
              <a
                href={`/${language}/id/${mismatched.id}/resume`}
                className="underline"
              >
                {t("saveAndResume.resumePage.mismatchedForm.matchingFormLink")}
              </a>
            </p>
            <div className="mt-6 flex justify-end gap-4">
              <Button
                type="button"
                theme="secondary"
                onClick={() => setMismatched(undefined)}
              >
                {t("saveAndResume.resumePage.mismatchedForm.cancel")}
              </Button>
              <Button type="button" onClick={() => saveAndContinue(mismatched)}>
                {t("saveAndResume.resumePage.mismatchedForm.continue")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
