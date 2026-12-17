"use client";

/**
 * External dependencies
 */
import React, { createContext, useContext, useMemo, useEffect } from "react";
import { createStore } from "zustand";
import { useStoreWithEqualityFn } from "zustand/traditional";
import { immer } from "zustand/middleware/immer";
import { shallow } from "zustand/shallow";
import { persist, subscribeWithSelector } from "zustand/middleware";
import update from "lodash.set";
import unset from "lodash.unset";
import isEqual from "lodash.isequal";

/**
 * Internal dependencies
 */
import { TemplateStoreProps, TemplateStoreState, InitialTemplateStoreProps } from "./types";
import { FormProperties } from "@lib/types";
import { TreeRefProvider } from "@formBuilder/components/shared/right-panel/headless-treeview/provider/TreeRefProvider";
import { FlowRefProvider } from "@formBuilder/[id]/edit/logic/components/flow/provider/FlowRefProvider";
import { getSchemaFromState, cleanInput } from "../utils/form-builder";
import { Language } from "../types/form-builder-types";
import { storageOptions } from "./storage";
import { clearTemplateStorage } from "./utils";
import { initStore } from "./initStore";
import { getInputFeedbackKey } from "./helpers/getInputFeedbackKey";

import {
  add,
  addSubItem,
  addChoice,
  addLabeledChoice,
  addSubChoice,
  duplicateElement,
} from "./helpers/add";

import {
  removeChoiceFromRules,
  removeChoiceFromNextActions,
  remove,
  removeSubItem,
  removeChoice,
  removeSubChoice,
} from "./helpers/remove";
import { moveUp, moveDown, subMoveUp, subMoveDown } from "./helpers/move";
import { initialize, importTemplate, setFromRecord } from "./helpers/init";
import { generateElementId, getHighestElementId } from "./helpers/id";
import {
  getFormElementById,
  getFormElementWithIndexById,
  propertyPath,
  getPathString,
  getChoice,
  localizeField,
  getFormElementIndexes,
  getName,
} from "./helpers/elements";
import { transform } from "./helpers/elements/transformFormProperties";
import { BetaComponentsError, checkForBetaComponents } from "../validation/betaCheck";
import { useFeatureFlags } from "../hooks/useFeatureFlags";
import { ErrorPanel } from "@clientComponents/globals/ErrorPanel";
import { useTranslation } from "@root/i18n/client";
import { getImportedTemplate } from "./importBuffer";
import { useRehydrate } from "./hooks/useRehydrate";

import { logMessage } from "@lib/logger";

const createTemplateStore = (
  checkFeatureFlag: (flag: string) => boolean,
  initProps?: Partial<InitialTemplateStoreProps>
) => {
  // If form elements are passed in check to see if they contain beta elements
  if (initProps?.form?.elements) {
    checkForBetaComponents(initProps.form.elements, checkFeatureFlag);
  }

  const props = initStore(initProps);
  return createStore<TemplateStoreState>()(
    immer(
      subscribeWithSelector(
        persist(
          (set, get) => ({
            ...props,
            inputFeedback: {},
            // setInputFeedback("item-1", { state: "error", message: "Enter a question title." });
            // Pass null to clear one field, or use clearInputFeedback() to clear all local feedback.
            setInputFeedback: (inputId, feedback, language = get().translationLanguagePriority) =>
              set((state) => {
                const key = getInputFeedbackKey(inputId, language);
                if (feedback) {
                  state.inputFeedback[key] = feedback;
                } else {
                  delete state.inputFeedback[key];
                }
              }),
            clearInputFeedback: () => set({ inputFeedback: {} }),
            templateProblemFeedback: {},
            setTemplateProblemFeedback: (feedback) => {
              if (!isEqual(get().templateProblemFeedback, feedback)) {
                set({ templateProblemFeedback: feedback });
              }
            },
            editLock: null,
            isLockedByOther: false,
            setEditLock: (lock) => set({ editLock: lock }),
            setIsLockedByOther: (locked) => set({ isLockedByOther: locked }),
            setFromRecord: setFromRecord(set),
            setTemplate: (jsonConfig) => {
              let parsed: unknown;

              try {
                parsed = JSON.parse(jsonConfig);
              } catch (error) {
                throw new Error("The template must be valid JSON.", { cause: error });
              }

              const template =
                typeof parsed === "object" && parsed !== null && "template" in parsed
                  ? parsed.template
                  : parsed;

              if (typeof template !== "object" || template === null || Array.isArray(template)) {
                throw new Error("The template JSON must contain a template object.");
              }

              set((state) => {
                state.form = template as FormProperties;
              });
            },
            toggleLang: () =>
              set((state) => {
                state.lang = state.lang === "en" ? "fr" : "en";
              }),
            toggleTranslationLanguagePriority: () =>
              set((state) => {
                state.translationLanguagePriority =
                  state.translationLanguagePriority === "en" ? "fr" : "en";
              }),
            getFocusInput: () => get().focusInput,
            // Use on a child element to declare the language when the parent element lang attribute is different
            getLocalizationAttribute: () =>
              get().lang !== get().translationLanguagePriority
                ? { lang: get().translationLanguagePriority }
                : undefined,
            updateField: (path, value) => {
              if (get().isLockedByOther) return;
              set((state) => {
                update(state, path, cleanInput(value));
              });
            },
            unsetField: (path) => {
              if (get().isLockedByOther) return;
              set((state) => {
                unset(state, path);
              });
            },
            localizeField: localizeField(set, get),
            getPathString: getPathString(set, get),
            propertyPath: propertyPath(set, get),
            moveUp: (...args) => {
              if (get().isLockedByOther) return;
              return moveUp(set)(...args);
            },
            moveDown: (...args) => {
              if (get().isLockedByOther) return;
              return moveDown(set)(...args);
            },
            subMoveUp: (...args) => {
              if (get().isLockedByOther) return;
              return subMoveUp(set)(...args);
            },
            subMoveDown: (...args) => {
              if (get().isLockedByOther) return;
              return subMoveDown(set)(...args);
            },
            add: (...args) => {
              if (get().isLockedByOther) return Promise.resolve(-1);
              return add(set, get)(...args);
            },
            addSubItem: (...args) => {
              if (get().isLockedByOther) return Promise.resolve(-1);
              return addSubItem(set, get)(...args);
            },
            addChoice: (...args) => {
              if (get().isLockedByOther) return;
              return addChoice(set)(...args);
            },
            addLabeledChoice: (...args) => {
              if (get().isLockedByOther) return Promise.resolve(-1);
              return addLabeledChoice(set)(...args);
            },
            addSubChoice: (...args) => {
              if (get().isLockedByOther) return;
              return addSubChoice(set)(...args);
            },
            removeChoiceFromRules: (...args) => {
              if (get().isLockedByOther) return;
              return removeChoiceFromRules(set)(...args);
            },
            removeChoiceFromNextActions: (...args) => {
              if (get().isLockedByOther) return;
              return removeChoiceFromNextActions(set)(...args);
            },
            remove: (...args) => {
              if (get().isLockedByOther) return;
              return remove(set)(...args);
            },
            removeSubItem: (...args) => {
              if (get().isLockedByOther) return;
              return removeSubItem(set)(...args);
            },
            removeChoice: (...args) => {
              if (get().isLockedByOther) return;
              return removeChoice(set)(...args);
            },
            removeSubChoice: (...args) => {
              if (get().isLockedByOther) return;
              return removeSubChoice(set)(...args);
            },
            getChoice: getChoice(set, get),
            duplicateElement: (...args) => {
              if (get().isLockedByOther) return;
              return duplicateElement(set, get)(...args);
            },
            initialize: (...args) => {
              if (get().isLockedByOther) return;
              return initialize(set)(...args);
            },
            importTemplate: (...args) => {
              if (get().isLockedByOther) return;
              return importTemplate(set)(...args);
            },
            getHighestElementId: getHighestElementId(set, get),
            generateElementId: generateElementId(set, get),
            transform: transform(set, get),
            getSchema: () => {
              if (get().hasHydrated && !get().hasTransformed) {
                // Defer transform to avoid updating state during render
                Promise.resolve().then(() => {
                  try {
                    get().transform?.();
                    set({ hasTransformed: true });
                  } catch (e) {
                    // swallow errors to avoid breaking render
                    logMessage?.warn?.("deferred transform failed");
                  }
                });
              }
              return JSON.stringify(getSchemaFromState(get()), null, 2);
            },
            getId: () => get().id,
            getIsPublished: () => get().isPublished,
            getFormElementById: getFormElementById(set, get),
            getFormElementWithIndexById: getFormElementWithIndexById(set, get),
            getFormElementIndexes: getFormElementIndexes(set, get),
            getName: getName(set, get),
            getDeliveryOption: () => get().deliveryOption,
            getSecurityAttribute: () => get().securityAttribute,
            setChangeKey: (key: string) => set({ changeKey: key }),
            setHasHydrated: () => set({ hasHydrated: true }),
            setId: (id) => set({ id }),
            setLang: (lang) => set({ lang }),
            setTranslationLanguagePriority: (lang: Language) =>
              set({ translationLanguagePriority: lang }),
            setFocusInput: (isSet) => set({ focusInput: isSet }),
            setIsPublished: (isPublished) => set({ isPublished }),
            setTemplateVersionIds: (versionIds) =>
              set({
                currentPublishedVersionId: versionIds.currentPublishedVersionId ?? null,
                currentDraftVersionId: versionIds.currentDraftVersionId ?? null,
                versionNumber: versionIds.versionNumber ?? null,
              }),
            setClosingDate: (value) => set({ closingDate: value }),
            setSaveAndResume: (value) => set({ saveAndResume: value }),
            setNotificationsInterval: (value) => set({ notificationsInterval: value }),
            setGroupsLayout: (layout) => {
              set((state) => {
                state.form.groupsLayout = layout;
              });
            },
            updateSecurityAttribute: (value) => set({ securityAttribute: value }),
            resetDeliveryOption: () => set({ deliveryOption: undefined }),
            setHasTransformed: () => set({ hasTransformed: true }),
          }),
          storageOptions
        )
      )
    )
  );
};

export type TemplateStore = ReturnType<typeof createTemplateStore>;

export const TemplateStoreContext = createContext<TemplateStore | null>(null);

export const TemplateStoreProvider = ({
  children,
  ...props
}: React.PropsWithChildren<Partial<TemplateStoreProps>>) => {
  const { t } = useTranslation("form-builder");

  return (
    <TemplateStoreErrorBoundary betaErrorMessage={t("beta.loadingError")}>
      <TemplateStoreProviderContent {...props}>{children}</TemplateStoreProviderContent>
    </TemplateStoreErrorBoundary>
  );
};

class TemplateStoreErrorBoundary extends React.Component<
  React.PropsWithChildren<{ betaErrorMessage: string }>,
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error instanceof BetaComponentsError) {
      return <ErrorPanel>{this.props.betaErrorMessage}</ErrorPanel>;
    }

    if (this.state.error) {
      throw this.state.error;
    }

    return this.props.children;
  }
}

const TemplateStoreProviderContent = ({
  children,
  ...props
}: React.PropsWithChildren<Partial<TemplateStoreProps>>) => {
  const { getFlag } = useFeatureFlags();

  // Initialize store once on first mount only (empty dependency array)
  const store = useMemo(() => {
    // When there is an incoming form with a different id clear it first
    if (props.id) {
      clearTemplateStorage(props.id);
    }
    return createTemplateStore(getFlag, props);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty array - create store only once, never recreate

  // Check for imported template from file upload (bypasses session storage race condition)
  useEffect(() => {
    const importedTemplate = getImportedTemplate();
    if (importedTemplate) {
      store.getState().importTemplate(importedTemplate);
    }
  }, [store]);

  useEffect(() => {
    // Persisted session storage can rehydrate stale publish/version metadata,
    // so the latest server props must be the source of truth for this route.
    const syncServerProps = () => {
      const state = store.getState();

      if (typeof props.isPublished === "boolean" && state.isPublished !== props.isPublished) {
        state.setIsPublished(props.isPublished);
      }

      if (
        state.currentPublishedVersionId !== (props.currentPublishedVersionId ?? null) ||
        state.currentDraftVersionId !== (props.currentDraftVersionId ?? null) ||
        state.versionNumber !== (props.versionNumber ?? null)
      ) {
        state.setTemplateVersionIds({
          currentPublishedVersionId: props.currentPublishedVersionId,
          currentDraftVersionId: props.currentDraftVersionId,
          versionNumber: props.versionNumber,
        });
      }

      if (props.closingDate !== undefined && state.closingDate !== props.closingDate) {
        state.setClosingDate(props.closingDate ?? null);
      }
    };

    syncServerProps();

    return store.persist.onFinishHydration(() => {
      // Reapply after hydration so an older stored snapshot cannot flip a
      // draft edit session back into a published, read-only state.
      syncServerProps();
    });
  }, [
    store,
    props.isPublished,
    props.currentPublishedVersionId,
    props.currentDraftVersionId,
    props.versionNumber,
    props.closingDate,
  ]);

  useEffect(() => {
    if (!store.getState().hasHydrated) {
      store.persist.rehydrate();
    }
  }, [store]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    const devApi = {
      setTemplate: (jsonConfig: string) => store.getState().setTemplate(jsonConfig),
    };
    window.useTemplateStore = devApi;

    return () => {
      if (window.useTemplateStore === devApi) {
        delete window.useTemplateStore;
      }
    };
  }, [store]);

  return (
    <TemplateStoreContext.Provider value={store}>
      <FlowRefProvider>
        <TreeRefProvider>
          <OnlyRenderOnceHydrated>{children}</OnlyRenderOnceHydrated>
        </TreeRefProvider>
      </FlowRefProvider>
    </TemplateStoreContext.Provider>
  );
};

export const useTemplateStore = <T,>(
  selector: (state: TemplateStoreState) => T,
  equalityFn?: (left: T, right: T) => boolean
): T => {
  const store = useContext(TemplateStoreContext);
  if (!store) throw new Error("Missing Template Store Provider in tree");
  return useStoreWithEqualityFn(store, selector, equalityFn ?? shallow);
};

const OnlyRenderOnceHydrated = ({ children }: React.PropsWithChildren) => {
  const hasHydrated = useRehydrate();
  if (hasHydrated) {
    return <>{children}</>;
  }
  return null;
};
