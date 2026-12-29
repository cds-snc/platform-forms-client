/**
 * @vitest-environment jsdom
 */
import { describe, it, expect } from "vitest";
import React, { useContext, useEffect } from "react";
import { useTemplateStore, TemplateStoreProvider, TemplateStoreContext } from "../useTemplateStore";
import { render, renderHook, act, waitFor } from "@testing-library/react";
import { NotificationsIntervalDefault } from "@gcforms/types";
import { FormRecord, FormElementTypes } from "@lib/types";
import { MAX_CHOICE_AMOUNT } from "@root/constants";
import { validateTemplate } from "@lib/utils/form-builder/validate";
import { CURRENT_TEMPLATE_VERSION } from "@lib/templates/schemaVersioning/migrations";
import { getTemplateMigrationProblems } from "@lib/templates/schemaVersioning/getTemplateMigrationProblems";
import { mapMigrationProblemsToInputFeedback } from "../helpers/mapMigrationProblemsToInputFeedback";

const createStore = async () => {
  const wrapper = ({ children }: React.PropsWithChildren) => (
    <TemplateStoreProvider>{children}</TemplateStoreProvider>
  );

  const { result } = renderHook(() => useTemplateStore((s) => s), { wrapper });

  await waitFor(() => {
    expect(result.current).not.toBeNull();
  });

  act(() => {
    result.current!.initialize();
  });

  return result;
};

const promise = Promise.resolve();

describe("TemplateStore", () => {
  it("replaces only the current form when setting template JSON", async () => {
    const result = await createStore();
    const template = {
      titleEn: "Support snapshot",
      titleFr: "Support snapshot",
      layout: [1],
      elements: [],
    };
    act(() => {
      result.current.setId("current-form");
      result.current.setTemplate(JSON.stringify({ template }));
    });

    expect(result.current.form).toEqual(template);
    expect(result.current.id).toBe("current-form");
  });

  it.each([1, 2])(
    "maps single-language duplicate-choice problems only to that language (schema %s)",
    async (schemaVersion) => {
      const result = await createStore();
      await act(async () => {
        await result.current.add(0, FormElementTypes.checkbox);
      });
      const form = structuredClone(result.current.form);
      form.schemaVersion = schemaVersion;
      const element = form.elements[0];
      element.properties.choices = [
        { en: "test", fr: "test" },
        { en: "test2", fr: "test" },
      ];
      const problems =
        schemaVersion === 1 ? getTemplateMigrationProblems(form) : validateTemplate(form).problems;
      const t = (key: string) => key;
      expect(mapMigrationProblemsToInputFeedback(form, problems, "en", t)).toEqual({});
      expect(mapMigrationProblemsToInputFeedback(form, problems, "fr", t)).toEqual({
        [`fr:option--${element.id}--1`]: { state: "error", message: "duplicateChoice" },
        [`fr:option--${element.id}--2`]: { state: "error", message: "duplicateChoice" },
      });
    }
  );

  it.each([1, 2])(
    "targets only the missing choice language for schema %s",
    async (schemaVersion) => {
      const result = await createStore();
      await act(async () => {
        await result.current.add(0, FormElementTypes.dropdown);
      });
      const form = structuredClone(result.current.form);
      form.schemaVersion = schemaVersion;
      const element = form.elements[0];
      const choice = { en: "Yes", fr: "Oui" };
      Reflect.deleteProperty(choice, "fr");
      element.properties.choices = [choice];
      const problems =
        schemaVersion === 1 ? getTemplateMigrationProblems(form) : validateTemplate(form).problems;
      const t = (key: string) => key;
      expect(mapMigrationProblemsToInputFeedback(form, problems, "en", t)).toEqual({});
      expect(mapMigrationProblemsToInputFeedback(form, problems, "fr", t)).toEqual({
        [`fr:option--${element.id}--1`]: { state: "error", message: "migrationProblems.required" },
      });
    }
  );

  it("maps the existing duplicate-choice migration issue to only the matching inputs", async () => {
    const result = await createStore();
    await act(async () => {
      await result.current.add(0, FormElementTypes.radio);
    });
    const form = structuredClone(result.current.form);
    form.schemaVersion = 1;
    const element = form.elements[0];
    element.properties.choices = [
      { en: "a", fr: "a" },
      { en: "a", fr: "a" },
      { en: "b", fr: "b" },
    ];
    const original = structuredClone(form);
    const problems = getTemplateMigrationProblems(form);
    const t = (key: string) => key;
    const feedback = mapMigrationProblemsToInputFeedback(form, problems, "en", t);
    expect(feedback).toEqual({
      [`en:option--${element.id}--1`]: {
        state: "error",
        message: "duplicateChoice",
      },
      [`en:option--${element.id}--2`]: {
        state: "error",
        message: "duplicateChoice",
      },
    });
    expect(mapMigrationProblemsToInputFeedback(form, [], "en", t)).toEqual({});
    expect(form).toEqual(original);
  });

  it.each(["initial", "import", "record"])(
    "does not generate feedback automatically on %s template load",
    async (source) => {
      const result = await createStore();
      await act(async () => {
        await result.current.add(0, FormElementTypes.radio);
      });
      const form = structuredClone(result.current.form);
      const element = form.elements[0];
      element.properties.choices = [
        { en: "Standard delivery", fr: "Livraison standard" },
        { en: "Standard delivery", fr: "Livraison express" },
      ];
      let loaded = result;
      if (source === "initial") {
        loaded = renderHook(() => useTemplateStore((state) => state), {
          wrapper: ({ children }: React.PropsWithChildren) => (
            <TemplateStoreProvider form={form}>{children}</TemplateStoreProvider>
          ),
        }).result;
      } else if (source === "import") {
        await act(async () => {
          await result.current.importTemplate(form);
        });
      } else {
        act(() =>
          result.current.setFromRecord({
            id: "loaded-form",
            name: "Loaded form",
            isPublished: false,
            securityAttribute: "Protected A",
            form,
          })
        );
      }
      await waitFor(() => {
        expect(loaded.current.inputFeedback).toEqual({});
      });
      expect(JSON.parse(sessionStorage.getItem("form-storage")!).state).not.toHaveProperty(
        "inputFeedback"
      );
    }
  );

  it("keeps input feedback separate from form data and session storage", async () => {
    const result = await createStore();
    const originalForm = result.current!.form;

    act(() => {
      result.current!.setInputFeedback("option-1-2", {
        state: "error",
        message: "Duplicate choice label.",
      });
      result.current!.setInputFeedback("item-1", {
        state: "error",
        message: "Enter a question title.",
      });
      result.current!.setTemplateProblemFeedback({
        "en:option-1-2": { state: "error", message: "Template duplicate choice." },
      });
    });

    expect(result.current!.inputFeedback["en:option-1-2"]).toEqual({
      state: "error",
      message: "Duplicate choice label.",
    });
    expect(result.current!.form).toBe(originalForm);
    const persisted = JSON.parse(sessionStorage.getItem("form-storage")!);
    expect(persisted.state).not.toHaveProperty("inputFeedback");
    expect(persisted.state).not.toHaveProperty("templateProblemFeedback");
    expect(JSON.stringify(persisted)).not.toContain("Duplicate choice label.");
    expect(JSON.stringify(persisted)).not.toContain("Template duplicate choice.");

    act(() => result.current!.setInputFeedback("option-1-2", null));
    expect(result.current!.inputFeedback).not.toHaveProperty("en:option-1-2");
    expect(result.current!.inputFeedback).toHaveProperty("en:item-1");

    act(() => result.current!.clearInputFeedback());
    expect(result.current!.inputFeedback).toEqual({});
    expect(result.current!.templateProblemFeedback).toEqual({
      "en:option-1-2": { state: "error", message: "Template duplicate choice." },
    });
  });

  it("replaces only template feedback and skips unchanged diagnostics", async () => {
    const result = await createStore();
    const feedback = {
      "en:option-1-2": { state: "error" as const, message: "Template duplicate choice." },
    };
    act(() => {
      result.current.setInputFeedback("option-1-2", {
        state: "error",
        message: "Duplicate on blur.",
      });
      result.current.setTemplateProblemFeedback(feedback);
    });
    const previous = result.current;
    act(() => result.current.setTemplateProblemFeedback(structuredClone(feedback)));
    expect(result.current).toBe(previous);

    act(() => result.current.setTemplateProblemFeedback({}));
    expect(result.current.templateProblemFeedback).toEqual({});
    expect(result.current.inputFeedback["en:option-1-2"]).toEqual({
      state: "error",
      message: "Duplicate on blur.",
    });
  });

  it("writes and clears only the selected content language's local feedback", async () => {
    const result = await createStore();
    const english = { state: "error" as const, message: "English title error." };
    const french = { state: "error" as const, message: "French title error." };
    act(() => {
      result.current.setInputFeedback("item-1", english);
      result.current.toggleTranslationLanguagePriority();
      result.current.setInputFeedback("item-1", french);
    });
    expect(result.current.lang).toBe("en");
    expect(result.current.inputFeedback).toEqual({ "en:item-1": english, "fr:item-1": french });
    act(() => result.current.setInputFeedback("item-1", null));
    expect(result.current.inputFeedback).toEqual({ "en:item-1": english });

    act(() => {
      result.current.setInputFeedback("item-1", french);
      result.current.setInputFeedback("item-1", null, "en");
    });
    expect(result.current.inputFeedback).toEqual({ "fr:item-1": french });
    act(() => result.current.clearInputFeedback());
    expect(result.current.inputFeedback).toEqual({});
  });

  it.each(["en", "fr"] as const)(
    "keys template diagnostics by their %s content language",
    async (language) => {
      const result = await createStore();
      await act(async () => {
        await result.current.add(0, FormElementTypes.radio);
      });
      const form = structuredClone(result.current.form);
      const element = form.elements[0];
      element.properties.choices = [{ en: "Yes", fr: "Oui" }];
      const problems = [
        { path: "elements[0].properties.titleEn", name: "type", message: "Invalid English title." },
        {
          path: "elements[0].properties.choices[0].fr",
          name: "type",
          message: "Invalid French choice.",
        },
      ];
      const t = (key: string) => key;
      expect(mapMigrationProblemsToInputFeedback(form, problems, language, t)).toEqual({
        [language === "en" ? `en:item-${element.id}` : `fr:option--${element.id}--1`]: {
          state: "error",
          message: "migrationProblems.invalid",
        },
      });
    }
  );

  it("creates a form that conforms to the current template schema version", async () => {
    const result = await createStore();

    expect(result.current!.form.schemaVersion).toBe(CURRENT_TEMPLATE_VERSION);
    expect(validateTemplate(structuredClone(result.current!.form)).valid).toBe(true);
  });

  it("Syncs published state and template version IDs from provider props", async () => {
    const observedRef = {
      current: undefined as
        | Pick<FormRecord, "isPublished" | "currentPublishedVersionId" | "currentDraftVersionId">
        | undefined,
    };

    const Probe = () => {
      const observed = useTemplateStore((s) => ({
        isPublished: s.isPublished,
        currentPublishedVersionId: s.currentPublishedVersionId,
        currentDraftVersionId: s.currentDraftVersionId,
      }));

      useEffect(() => {
        observedRef.current = observed;
      }, [observed]);

      return null;
    };

    const { rerender } = render(
      <TemplateStoreProvider id="form-1" isPublished={false}>
        <Probe />
      </TemplateStoreProvider>
    );

    await waitFor(() => {
      expect(observedRef.current).toEqual({
        isPublished: false,
        currentPublishedVersionId: null,
        currentDraftVersionId: null,
      });
    });

    rerender(
      <TemplateStoreProvider
        id="form-1"
        isPublished={true}
        currentPublishedVersionId="published-version-1"
      >
        <Probe />
      </TemplateStoreProvider>
    );

    await waitFor(() => {
      expect(observedRef.current).toEqual({
        isPublished: true,
        currentPublishedVersionId: "published-version-1",
        currentDraftVersionId: null,
      });
    });

    rerender(
      <TemplateStoreProvider
        id="form-1"
        isPublished={true}
        currentPublishedVersionId="published-version-1"
        currentDraftVersionId="draft-version-1"
      >
        <Probe />
      </TemplateStoreProvider>
    );

    await waitFor(() => {
      expect(observedRef.current).toEqual({
        isPublished: true,
        currentPublishedVersionId: "published-version-1",
        currentDraftVersionId: "draft-version-1",
      });
    });
  });

  it("Reapplies provider publication props after persisted hydration", async () => {
    sessionStorage.setItem(
      "form-storage",
      JSON.stringify({
        state: {
          id: "form-1",
          isPublished: true,
          currentPublishedVersionId: "published-version-1",
          currentDraftVersionId: null,
        },
        version: 0,
      })
    );

    const observedRef = {
      current: undefined as
        | Pick<FormRecord, "isPublished" | "currentPublishedVersionId" | "currentDraftVersionId">
        | undefined,
    };
    const storeRef = { current: null as React.ContextType<typeof TemplateStoreContext> };

    const Probe = () => {
      const store = useContext(TemplateStoreContext);
      const observed = useTemplateStore((s) => ({
        isPublished: s.isPublished,
        currentPublishedVersionId: s.currentPublishedVersionId,
        currentDraftVersionId: s.currentDraftVersionId,
      }));

      useEffect(() => {
        storeRef.current = store;
        observedRef.current = observed;
      }, [observed, store]);

      return null;
    };

    render(
      <TemplateStoreProvider
        id="form-1"
        isPublished={false}
        currentPublishedVersionId="published-version-1"
        currentDraftVersionId="draft-version-2"
      >
        <Probe />
      </TemplateStoreProvider>
    );

    await act(async () => {
      await storeRef.current?.persist.rehydrate();
    });

    await waitFor(() => {
      expect(observedRef.current).toEqual({
        isPublished: false,
        currentPublishedVersionId: "published-version-1",
        currentDraftVersionId: "draft-version-2",
      });
    });

    // clear session storage to avoid affecting other tests
    sessionStorage.removeItem("form-storage");
  });

  it("Updates the Element title", async () => {
    const result = await createStore();

    expect(result.current.form.titleEn).toBe("");

    act(() => {
      result.current.updateField(
        `form.elements[1].properties.titleEn`,
        "updated element title!!!!"
      );
    });

    expect(result.current.form.elements[1].properties.titleEn).toBe("updated element title!!!!");

    await act(async () => {
      await promise;
    });
  });

  it("Adds default elements to the Form", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    // Add two elements
    act(() => {
      result.current.add();
      result.current.add();
    });

    expect(result.current.form.titleEn).toBe("");
    expect(result.current.form.elements).toHaveLength(2);
    expect(result.current.form.elements[1].properties.titleEn).toBe("");

    await act(async () => {
      await promise;
    });
  });

  it("Inserts elements after the specified item index", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    // Add multiple elements
    act(() => {
      result.current.add(0);
      result.current.add(1);
      result.current.add(2);
    });

    expect(result.current.form.elements[0].id).toBe(1);
    expect(result.current.form.elements[1].id).toBe(2);
    expect(result.current.form.elements[2].id).toBe(3);

    // Insert a new element between the first two
    act(() => {
      result.current.add(0);
    });

    expect(result.current.form.elements[0].id).toBe(1);
    expect(result.current.form.elements[1].id).toBe(4);
    expect(result.current.form.elements[2].id).toBe(2);
    expect(result.current.form.elements[3].id).toBe(3);

    await act(async () => {
      await promise;
    });
  });

  it("Adds Choices to an Element", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    // Add a default element
    act(() => {
      result.current.add();
    });

    // Default element expectations
    expect(result.current.form.titleEn).toBe("");
    expect(result.current.form.elements).toHaveLength(1);
    expect(result.current.form.elements[0].properties.titleEn).toBe("");
    expect(result.current.form.elements[0].properties.choices).toHaveLength(0);

    // Add a choice to the element
    act(() => {
      result.current.addChoice(0);
    });

    // Default choice expectations
    expect(result.current.form.elements[0].properties.choices).toHaveLength(1);

    if (result.current.form.elements[0].properties.choices) {
      expect(result.current.form.elements[0].properties.choices[0]).toEqual({ en: "", fr: "" });
    } else {
      expect(result.current.form.elements[0].properties.choices).not.toBeFalsy(); // fails if it is called
    }

    await act(async () => {
      await promise;
    });
  });

  it("Does not add more than the maximum number of choices", async () => {
    const result = await createStore();

    act(() => {
      result.current.add();

      for (let index = 0; index < MAX_CHOICE_AMOUNT + 5; index += 1) {
        result.current.addChoice(0);
      }
    });

    expect(result.current.form.elements[0].properties.choices).toHaveLength(MAX_CHOICE_AMOUNT);

    await act(async () => {
      await promise;
    });
  });

  it("Updates existing choices", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    act(() => {
      result.current.add();
      result.current.addChoice(0);
      result.current.updateField(`form.elements[0].properties.choices[0].en`, "option 1!!");
      result.current.updateField(`form.elements[0].properties.choices[0].fr`, "l'option 1!!");
    });

    if (result.current.form.elements[0].properties.choices) {
      expect(result.current.form.elements[0].properties.choices[0]).toEqual({
        en: "option 1!!",
        fr: "l'option 1!!",
      });
    } else {
      expect(result.current.form.elements[0].properties.choices).not.toBeFalsy(); // fails if it is called
    }

    await act(async () => {
      await promise;
    });
  });

  it("Removes choices", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    // Create an element with two choices
    act(() => {
      result.current.add();
      result.current.addChoice(0);
      result.current.addChoice(0);
    });

    expect(result.current.form.elements[0].properties.choices).toHaveLength(2);

    // Remove one choice
    act(() => {
      result.current.removeChoice(0, 0);
    });

    expect(result.current.form.elements[0].properties.choices).toHaveLength(1);

    await act(async () => {
      await promise;
    });
  });

  it("Duplicates an element and inserts after index of copied item", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    // Create an element with three choices
    act(() => {
      result.current.add(0);
      result.current.add(1);
      result.current.add(2);

      result.current.updateField(`form.elements[0].properties.titleEn`, "Element one");
      result.current.updateField(`form.elements[1].properties.titleEn`, "Element two");
      result.current.updateField(`form.elements[2].properties.titleEn`, "Element three");
    });

    expect(result.current.form.elements).toHaveLength(3);

    act(() => {
      result.current.duplicateElement(2, "", "copy");
    });

    expect(result.current.form.elements).toHaveLength(4);
    expect(result.current.form.elements[2].properties.titleEn).toBe("Element two copy");
    expect(result.current.form.elements[3].properties.titleEn).toBe("Element three");

    await act(async () => {
      await promise;
    });
  });

  it("Duplicates an element and sets its question ID to ''", async () => {
    const result = await createStore();

    act(() => {
      result.current.add(0);
      result.current.updateField(`form.elements[0].properties.titleEn`, "Element one");
      result.current.updateField("form.elements[0].properties.questionId", "customQuestionId");
    });

    expect(result.current.form.elements[0].properties.questionId).toBe("customQuestionId");

    act(() => {
      result.current.duplicateElement(1, "", "copy");
    });

    expect(result.current.form.elements).toHaveLength(2);
    expect(result.current.form.elements[0].properties.titleEn).toBe("Element one");
    expect(result.current.form.elements[0].properties.questionId).toBe("customQuestionId");
    expect(result.current.form.elements[1].properties.titleEn).toBe("Element one copy");
    expect(result.current.form.elements[1].properties.questionId).toBe("");

    await act(async () => {
      await promise;
    });
  });

  it("Moves an element up", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    act(() => {
      result.current.add(0);
      result.current.add(1);
      result.current.add(2);
    });

    expect(result.current.form.layout[0]).toBe(result.current.form.elements[0].id);
    expect(result.current.form.layout[1]).toBe(result.current.form.elements[1].id);
    expect(result.current.form.elements[2].id).toBe(result.current.form.elements[2].id);

    act(() => {
      result.current.moveUp(2);
    });

    expect(result.current.form.layout[0]).toBe(1);
    expect(result.current.form.layout[1]).toBe(3);
    expect(result.current.form.layout[2]).toBe(2);

    await act(async () => {
      await promise;
    });
  });

  it("Moves an element down", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    act(() => {
      result.current.add(0);
      result.current.add(1);
      result.current.add(2);
    });

    expect(result.current.form.layout[0]).toBe(result.current.form.elements[0].id);
    expect(result.current.form.layout[1]).toBe(result.current.form.elements[1].id);
    expect(result.current.form.layout[2]).toBe(result.current.form.elements[2].id);

    act(() => {
      result.current.moveDown(0);
    });

    expect(result.current.form.layout[0]).toBe(2);
    expect(result.current.form.layout[1]).toBe(1);
    expect(result.current.form.layout[2]).toBe(3);

    await act(async () => {
      await promise;
    });
  });

  it("Adds a validation type", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    act(() => {
      result.current.add(0);
      result.current.updateField(`form.elements[0].type`, "textField");
      result.current.updateField(`form.elements[0].properties.validation.type`, "email");
    });

    expect(result.current.form.elements[0].type).toBe("textField");
    if (result.current.form.elements[0].properties.validation) {
      expect(result.current.form.elements[0].properties.validation.required).toBe(false);
      expect(result.current.form.elements[0].properties.validation.type).toBe("email");
    } else {
      expect(result.current.form.elements[0].properties.validation).not.toBeFalsy(); // fails if it is called
    }

    await act(async () => {
      await promise;
    });
  });

  it("Removes a validation type", async () => {
    const result = await createStore();
    expect(result.current.form.titleEn).toBe("");

    act(() => {
      result.current.add(0);
      result.current.updateField(`form.elements[0].type`, "textField");
      result.current.updateField(`form.elements[0].properties.validation.type`, "email");
    });

    expect(result.current.form.elements[0].type).toBe("textField");
    if (result.current.form.elements[0].properties.validation) {
      expect(result.current.form.elements[0].properties.validation.required).toBe(false);
      expect(result.current.form.elements[0].properties.validation.type).toBe("email");
    } else {
      expect(result.current.form.elements[0].properties.validation).not.toBeFalsy(); // fails if it is called
    }

    act(() => {
      result.current.unsetField(`form.elements[0].properties.validation.type`);
    });

    if (result.current.form.elements[0].properties.validation) {
      expect(result.current.form.elements[0].properties.validation.required).toBe(false);
      expect(result.current.form.elements[0].properties.validation.type).toBeUndefined();
    } else {
      expect(result.current.form.elements[0].properties.validation).not.toBeFalsy(); // fails if it is called
    }

    await act(async () => {
      await promise;
    });
  });

  it("Initializes the default form", async () => {
    const result = await createStore();

    // Initial state
    expect(result.current.form.titleEn).toBe("");
    expect(result.current.form.elements.length).toBe(0);

    // Make some changes to the form
    act(() => {
      result.current.updateField(`form.titleEn`, "New Form Title");
      result.current.add();
      result.current.add();
      result.current.add();
    });

    expect(result.current.form.titleEn).toBe("New Form Title");
    expect(result.current.form.elements).toHaveLength(3);

    // Re-initialize the form
    act(() => {
      result.current.initialize();
    });

    expect(result.current.form.titleEn).toBe("");
    expect(result.current.form.elements.length).toBe(0);

    await act(async () => {
      await promise;
    });
  });

  it("Creates localized property", async () => {
    const result = await createStore();
    let titleProp = "";
    let descProp = "";

    act(() => {
      titleProp = result.current.localizeField("title");
      descProp = result.current.localizeField("description");
    });

    expect(titleProp).toBe("titleEn");
    expect(descProp).toBe("descriptionEn");

    act(() => {
      result.current.toggleLang();
      titleProp = result.current.localizeField("title");
      descProp = result.current.localizeField("description");
    });

    expect(titleProp).toBe("titleFr");
    expect(descProp).toBe("descriptionFr");

    await act(async () => {
      await promise;
    });
  });

  it("Rehydrates the store from a FormRecord", async () => {
    const result = await createStore();
    // changeKey is intentionally left unchanged here; the locked-editing rehydrate flow will own that.
    const previousChangeKey = result.current.changeKey;

    const record: FormRecord = {
      id: "rehydrated-form",
      name: "Rehydrated form",
      isPublished: true,
      securityAttribute: "Protected B",
      form: {
        titleEn: "Server title",
        titleFr: "Titre serveur",
        layout: [],
        elements: [],
      },
    };

    act(() => {
      result.current.setFromRecord(record);
    });

    expect(result.current.id).toBe("rehydrated-form");
    expect(result.current.name).toBe("Rehydrated form");
    expect(result.current.isPublished).toBe(true);
    expect(result.current.securityAttribute).toBe("Protected B");
    expect(result.current.form.titleEn).toBe("Server title");
    expect(result.current.form.introduction).toEqual({ descriptionEn: "", descriptionFr: "" });
    expect(result.current.form.privacyPolicy).toEqual({ descriptionEn: "", descriptionFr: "" });
    expect(result.current.form.confirmation).toEqual({
      descriptionEn: "",
      descriptionFr: "",
      referrerUrlEn: "",
      referrerUrlFr: "",
    });
    expect(result.current.formPurpose).toBe("");
    expect(result.current.publishReason).toBe("");
    expect(result.current.publishFormType).toBe("");
    expect(result.current.publishDesc).toBe("");
    expect(result.current.closingDate).toBeNull();
    expect(result.current.saveAndResume).toBe(true);
    expect(result.current.notificationsInterval).toBe(NotificationsIntervalDefault);
    expect(result.current.changeKey).not.toBe(previousChangeKey);

    await act(async () => {
      await promise;
    });
  });
});
