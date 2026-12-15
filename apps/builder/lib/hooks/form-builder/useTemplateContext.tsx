"use client";
import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import isEqual from "lodash.isequal";
import { useSession } from "next-auth/react";
import { logMessage } from "@lib/logger";
import { safeJSONParse } from "@lib/utils";
import { createOrUpdateTemplate, updateTemplate } from "@formBuilder/actions";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { useSubscibeToTemplateStore } from "@lib/store/hooks/useSubscibeToTemplateStore";
import { UpdateTemplateAction } from "@root/lib/templates/types";
import { FormProperties } from "@lib/types";
import { useAppUpdate } from "../useAppUpdate";
import { prepareTemplateForSave } from "@lib/utils/form-builder/prepareTemplateForSave";
import { type TemplateValidationProblem } from "@lib/utils/form-builder/validate";

export type SaveDraftStatus =
  "saved" | "skipped" | "invalid" | "validation-error" | "locked" | "error";

type SaveDraftResult = {
  status: SaveDraftStatus;
  formId?: string;
};

type ValidationFailure = {
  schema: string;
  problems: TemplateValidationProblem[];
};

interface TemplateApiType {
  templateIsDirty: React.RefObject<boolean>;
  updatedAt: number | undefined;
  setUpdatedAt: React.Dispatch<React.SetStateAction<number | undefined>>;
  showValidationErrors: boolean;
  setShowValidationErrors: React.Dispatch<React.SetStateAction<boolean>>;
  validationFailure: ValidationFailure | null;

  saveDraft: () => Promise<SaveDraftResult>;
  saveDraftIfNeeded: () => Promise<SaveDraftResult>;
  resetState: () => void;
}

const defaultTemplateApi: TemplateApiType = {
  templateIsDirty: { current: false },
  updatedAt: undefined,
  setUpdatedAt: () => {},
  showValidationErrors: false,
  setShowValidationErrors: () => {},
  validationFailure: null,
  saveDraft: async () => ({ status: "skipped" }),
  saveDraftIfNeeded: async () => ({ status: "skipped" }),
  resetState: () => {},
};

type TrackedTemplateState = [form: FormProperties];

const TemplateApiContext = createContext<TemplateApiType>(defaultTemplateApi);

export function SaveTemplateProvider({ children }: { children: React.ReactNode }) {
  const [updatedAt, setUpdatedAt] = useState<number | undefined>();
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [validationFailure, setValidationFailure] = useState<ValidationFailure | null>(null);
  const [, setDirtyTick] = useState(0);
  const { status } = useSession();
  const { updateTriggered } = useAppUpdate();

  const {
    getDeliveryOption,
    getId,
    getName,
    getSchema,
    hasHydrated,
    isLockedByOther,
    notificationsInterval,
    securityAttribute,
    setFromRecord,
  } = useTemplateStore((s) => ({
    getDeliveryOption: s.getDeliveryOption,
    getId: s.getId,
    getName: s.getName,
    getSchema: s.getSchema,
    hasHydrated: s.hasHydrated,
    isLockedByOther: s.isLockedByOther,
    notificationsInterval: s.notificationsInterval,
    securityAttribute: s.securityAttribute,
    setFromRecord: s.setFromRecord,
  }));

  const templateIsDirty = useRef(updateTriggered);
  const savedSnapshot = useRef<TrackedTemplateState | null>(null);
  const saveInFlight = useRef(false);
  const queuedSaveRequested = useRef(false);
  const saveDraftQueue = useRef<Array<(result: SaveDraftResult) => void>>([]);

  const resetState = useCallback(() => {
    setShowValidationErrors(false);
    setValidationFailure(null);
    templateIsDirty.current = false;
    savedSnapshot.current = null;
    setDirtyTick((tick) => tick + 1);
  }, []);

  const saveDraft = useCallback(async (): Promise<SaveDraftResult> => {
    if (status !== "authenticated") {
      return { status: "skipped" };
    }

    if (isLockedByOther) {
      return { status: "locked" };
    }

    const schema = getSchema();
    const parsedFormConfig = safeJSONParse<FormProperties>(schema);

    if (!parsedFormConfig) {
      return { status: "invalid" };
    }

    try {
      const migratedFormConfig = prepareTemplateForSave(parsedFormConfig, { templateId: getId() });

      const operationResult = await createOrUpdateTemplate({
        id: getId(),
        formConfig: migratedFormConfig,
        name: getName(true),
        deliveryOption: getDeliveryOption(),
        securityAttribute,
        notificationsInterval,
      });

      if (operationResult.formRecord === null) {
        if (operationResult.error === "validationError") {
          if (!operationResult.problems?.length) {
            logMessage.error("Template validation failed without diagnostics");
            return { status: "error" };
          }
          setValidationFailure({ schema, problems: operationResult.problems });
          return { status: "validation-error" };
        }
        return { status: operationResult.error === "editLocked" ? "locked" : "error" };
      }

      setFromRecord(operationResult.formRecord);
      setUpdatedAt(
        new Date(
          operationResult.formRecord.updatedAt ? operationResult.formRecord.updatedAt : ""
        ).getTime()
      );
      resetState();

      return { status: "saved", formId: operationResult.formRecord.id };
    } catch {
      return { status: "error" };
    }
  }, [
    getDeliveryOption,
    getId,
    getName,
    getSchema,
    isLockedByOther,
    notificationsInterval,
    resetState,
    securityAttribute,
    setFromRecord,
    status,
  ]);

  const drainQueuedSaves = useCallback(
    async (latestResult: SaveDraftResult): Promise<SaveDraftResult> => {
      if (!queuedSaveRequested.current) {
        return latestResult;
      }

      queuedSaveRequested.current = false;

      // Avoid a redundant trailing write when no additional local edits were made.
      const id = getId();
      if (!templateIsDirty.current && id !== "") {
        // eslint-disable-next-line
        return drainQueuedSaves(latestResult);
      }

      const nextResult = await saveDraft();
      return drainQueuedSaves(nextResult);
    },
    [getId, saveDraft]
  );

  const queueSaveDraft = useCallback(async (): Promise<SaveDraftResult> => {
    if (saveInFlight.current) {
      queuedSaveRequested.current = true;
      return new Promise<SaveDraftResult>((resolve) => {
        saveDraftQueue.current.push(resolve);
      });
    }

    saveInFlight.current = true;
    let latestResult: SaveDraftResult = { status: "skipped" };

    try {
      latestResult = await saveDraft();
      latestResult = await drainQueuedSaves(latestResult);
      return latestResult;
    } finally {
      const waiters = saveDraftQueue.current.splice(0);
      saveInFlight.current = false;

      for (const resolve of waiters) {
        resolve(latestResult);
      }
    }
  }, [drainQueuedSaves, saveDraft]);

  const saveDraftIfNeeded = useCallback(async (): Promise<SaveDraftResult> => {
    const id = getId();
    if (!templateIsDirty.current && id !== "") {
      return { status: "skipped" };
    }

    return queueSaveDraft();
  }, [queueSaveDraft, getId]);

  useSubscibeToTemplateStore(
    (s) => [s.name],
    (current, previous) => {
      if (!hasHydrated) {
        return;
      }

      if (status !== "authenticated") {
        return;
      }

      if (current[0] !== previous[0]) {
        updateTemplate({
          action: UpdateTemplateAction.Name,
          formId: getId(),
          name: current[0],
        });
      }
    }
  );

  useSubscibeToTemplateStore(
    (s) => [s.form] as TrackedTemplateState,
    (current, previous) => {
      if (!hasHydrated) {
        return;
      }

      if (savedSnapshot.current === null) {
        savedSnapshot.current = structuredClone(previous);
      }

      const isDirty = !isEqual(current, savedSnapshot.current);

      if (isDirty !== templateIsDirty.current) {
        logMessage.debug(
          `TemplateContext: ${isDirty ? "Local State out of sync with server" : "State reverted to saved"}`
        );
        templateIsDirty.current = isDirty;
        setDirtyTick((tick) => tick + 1);
      }
    }
  );

  return (
    <TemplateApiContext.Provider
      value={{
        templateIsDirty,
        updatedAt,
        setUpdatedAt,
        showValidationErrors,
        setShowValidationErrors,
        validationFailure,
        saveDraft: queueSaveDraft,
        saveDraftIfNeeded,
        resetState,
      }}
    >
      {children}
    </TemplateApiContext.Provider>
  );
}

export const useTemplateContext = () => useContext(TemplateApiContext);
