"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "@i18n/client";
import { useSession } from "next-auth/react";
import { cn } from "@lib/utils";
import { toast } from "@formBuilder/components/shared/Toast";
import { Button } from "@clientComponents/globals";
import LinkButton from "@serverComponents/globals/Buttons/LinkButton";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { useSubscibeToTemplateStore } from "@lib/store/hooks/useSubscibeToTemplateStore";
import { useTemplateContext } from "@lib/hooks/form-builder/useTemplateContext";
import { formatDateTime } from "@lib/utils/form-builder";
import { SavedFailIcon, SavedCheckIcon } from "@serverComponents/icons";
import { usePathname, useRouter } from "next/navigation";
import { ErrorSaving } from "./ErrorSaving";
import { FormServerErrorCodes } from "@lib/types/form-builder-types";
import { useTemplateValidationProblems } from "@lib/store/hooks/useTemplateValidationProblems";
import { useHotkey } from "@tanstack/react-hotkeys";
import { EventKeys } from "@lib/hooks/useCustomEvent";

type SaveState = "idle" | "error" | "locked";

const SaveDraft = ({
  updatedAt,
  handleSave,
  templateIsDirty,
  disabled,
}: {
  updatedAt: number | undefined;
  handleSave: () => void;
  templateIsDirty: boolean;
  disabled?: boolean;
}) => {
  const { t } = useTranslation(["common", "form-builder"]);

  if (templateIsDirty) {
    return (
      <>
        <Button
          theme="link"
          onClick={handleSave}
          disabled={disabled}
          className={cn("mr-1 font-bold text-slate-500")}
        >
          {t("saveDraft", { ns: "form-builder" })}
        </Button>
      </>
    );
  }

  if (!updatedAt) {
    return null;
  }

  return (
    <>
      <span className="inline-block px-1">
        <SavedCheckIcon className="mr-1 inline-block" />
      </span>
      <span className="mr-2 inline-block text-slate-500">{t("saved", { ns: "form-builder" })}</span>
    </>
  );
};

const DateTime = ({ updatedAt }: { updatedAt: number }) => {
  const { t, i18n } = useTranslation(["common", "form-builder"]);
  const dateTime =
    (updatedAt && formatDateTime(new Date(updatedAt).getTime(), `${i18n.language}-CA`)) || [];

  if (!dateTime || dateTime.length < 2) {
    return null;
  }

  const [date, time] = dateTime;

  return <span>{` - ${t("lastSaved", { ns: "form-builder" })} ${time}, ${date}`}</span>;
};

const ErrorSavingForm = ({
  variant,
  lockOwnerName,
}: {
  variant: Exclude<SaveState, "idle">;
  lockOwnerName: string;
}) => {
  const { t, i18n } = useTranslation(["common", "form-builder"]);
  const supportHref = `/${i18n.language}/support`;

  if (variant === "locked") {
    return (
      <span className="inline-block">
        <span className="inline-block px-1">
          <SavedFailIcon className="fill-red inline-block" />
        </span>
        <span className="mr-2 inline-block text-red-700">
          {t("editLock.saveBlocked", { ns: "form-builder", name: lockOwnerName })}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-block">
      <span className="inline-block px-1">
        <SavedFailIcon className="fill-red inline-block" />
      </span>
      <LinkButton
        href={supportHref}
        className="mr-2 text-red-700! underline hover:no-underline focus:bg-transparent focus:text-red-700! active:bg-transparent active:text-red-700!"
      >
        {t("errorSavingForm.failedLink", { ns: "form-builder" })}
      </LinkButton>
    </span>
  );
};

export const SaveButton = ({
  beforeSave,
  disabled = false,
  className,
  fullScreen = false,
}: {
  beforeSave?: () => void | Promise<void>;
  disabled?: boolean;
  className?: string;
  fullScreen?: boolean;
} = {}) => {
  const { t, i18n } = useTranslation("form-builder");
  const router = useRouter();
  const lockChecksEnabled = process.env.NEXT_PUBLIC_APP_ENV !== "test";
  const { isPublished, id, isLockedByOther, editLock, currentDraftVersionId } = useTemplateStore(
    (s) => ({
      isPublished: s.isPublished,
      id: s.id,
      isLockedByOther: s.isLockedByOther,
      editLock: s.editLock,
      currentDraftVersionId: s.currentDraftVersionId,
    })
  );

  const {
    saveDraft,
    saveDraftIfNeeded,
    templateIsDirty,
    updatedAt,
    showValidationErrors,
    setShowValidationErrors,
  } = useTemplateContext();
  const validationProblems = useTemplateValidationProblems();
  const hasValidationErrors = showValidationErrors && validationProblems.length > 0;
  const { status } = useSession();
  const lockedByOther = lockChecksEnabled && isLockedByOther;
  const lockOwnerName =
    editLock?.lockedByName || editLock?.lockedByEmail || t("editLock.unknownUser");

  const [saveState, setSaveState] = useState<SaveState>("idle");
  const pathname = usePathname();
  const timeRef = useRef(new Date().getTime());
  const isLockedByOtherRef = useRef(lockedByOther);
  const saveStateRef = useRef(saveState);

  const handleSave = useCallback(async () => {
    if (disabled) return;
    if (status !== "authenticated") {
      return;
    }
    if (lockedByOther) {
      return;
    }

    // If the timeRef is within 2 secs of the current time, don't save
    if (timeRef.current && new Date().getTime() - timeRef.current < 2000) {
      return;
    }

    await beforeSave?.();
    const result = await saveDraft();

    if (result.status === "validation-error") {
      setSaveState("idle");
      flushSync(() => setShowValidationErrors(true));
      document.getElementById("template-validation-errors")?.focus();
      return;
    }

    if (result.status === "invalid") {
      toast.error(<ErrorSaving errorCode={FormServerErrorCodes.JSON_PARSE} />, "wide");
      return;
    }

    if (result.status === "locked") {
      toast.error(t("editLock.saveBlocked", { name: lockOwnerName }), "wide");
      setSaveState("locked");
      return;
    }

    if (result.status === "error") {
      toast.error(<ErrorSaving />, "wide");
      setSaveState("error");
      return;
    }

    if (result.status === "saved" && pathname?.includes("/form-builder/0000/")) {
      const formId = result.formId;

      if (formId && formId !== "0000") {
        router.replace(pathname.replace("/form-builder/0000/", `/form-builder/${formId}/`));
      }
    }

    setSaveState("idle");
  }, [
    beforeSave,
    disabled,
    lockOwnerName,
    lockedByOther,
    pathname,
    router,
    saveDraft,
    setShowValidationErrors,
    status,
    t,
  ]);

  useEffect(() => {
    isLockedByOtherRef.current = lockedByOther;
  }, [handleSave, lockedByOther]);

  useEffect(() => {
    saveStateRef.current = saveState;
  }, [saveState]);

  useSubscibeToTemplateStore(
    (s) => [
      s.form,
      s.name,
      s.deliveryOption,
      s.securityAttribute,
      s.isPublished,
      s.isLockedByOther,
    ],
    () => {
      if (saveStateRef.current !== "idle" && !isLockedByOtherRef.current) {
        setSaveState("idle");
      }
    }
  );

  useEffect(() => {
    return () => {
      if (!isLockedByOtherRef.current) {
        void saveDraftIfNeeded();
      }
    };
  }, [saveDraftIfNeeded]);

  const showSave =
    pathname?.includes("edit") || pathname?.includes("translate") || pathname?.includes("preview");

  useHotkey("Mod+S", () => void handleSave(), {
    enabled:
      showSave &&
      (!document.querySelector("[aria-modal='true']") || fullScreen) &&
      status === "authenticated" &&
      !lockedByOther &&
      !disabled &&
      !(isPublished && !currentDraftVersionId),
    preventDefault: "always",
  });

  useEffect(() => {
    const handleCommandSave = () => void handleSave();
    document.addEventListener(EventKeys.saveTemplate, handleCommandSave);
    return () => document.removeEventListener(EventKeys.saveTemplate, handleCommandSave);
  }, [handleSave]);

  if (isPublished && !currentDraftVersionId) {
    return null;
  }

  if (!showSave) {
    return null;
  }

  if (status !== "authenticated") return null;

  if (lockedByOther) {
    return (
      <div
        data-id={id}
        className="laptop:text-base mb-2 flex w-[700px] text-sm text-slate-500"
        aria-live="polite"
        aria-atomic="true"
      >
        {t("editLock.readOnly", { name: lockOwnerName })}
      </div>
    );
  }

  return (
    <div
      data-id={id}
      className={cn(
        "laptop:text-base mb-2 flex w-[700px] text-sm text-slate-500",
        id && saveState !== "idle" && "text-red-destructive",
        className
      )}
      aria-live="polite"
      aria-atomic="true"
    >
      {saveState !== "idle" ? (
        <ErrorSavingForm variant={saveState} lockOwnerName={lockOwnerName} />
      ) : (
        <>
          <SaveDraft
            updatedAt={updatedAt}
            handleSave={handleSave}
            templateIsDirty={templateIsDirty.current}
            disabled={disabled}
          />
          {hasValidationErrors && (
            <span className="inline-flex items-center text-red-700">
              <SavedFailIcon aria-hidden="true" className="mx-1 inline-block fill-red-700" />
              <Link
                href={`/${i18n.language}/form-builder/${id || "0000"}/edit#template-validation-errors`}
                className="mr-2 underline hover:no-underline"
              >
                {t("validationProblems.saveBlocked")}
              </Link>
            </span>
          )}
        </>
      )}
      {updatedAt && <DateTime updatedAt={updatedAt} />}
    </div>
  );
};
