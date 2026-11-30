/**
 * @vitest-environment jsdom
 */
import React from "react";
import { cleanup, render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, afterEach, vi } from "vitest";
import { GenerateElement } from "@lib/formBuilder";
import { Combobox } from "./Combobox";
import { Formik } from "formik";
import type { FormElement } from "@gcforms/types";
import { Language } from "@lib/types/form-builder-types";

const comboboxData = {
  id: 16,
  type: "combobox",
  properties: {
    titleEn: "Province or territory",
    titleFr: "Province ou territoire",
    descriptionEn: "Start typing to narrow down the list",
    descriptionFr: "Commencez à taper pour réduire la liste",
    choices: [
      { en: "", fr: "" },
      { en: "Alberta", fr: "Alberta" },
      { en: "British Columbia", fr: "Colombie-Britannique" },
      { en: "Manitoba", fr: "Manitoba" },
      { en: "New Brunswick", fr: "Nouveau-Brunswick" },
      { en: "Newfoundland and Labrador", fr: "Terre-Neuve-et-Labrador" },
      { en: "Northwest Territories", fr: "Territoires du Nord-Ouest" },
      { en: "Nova Scotia", fr: "Nouvelle-Écosse" },
      { en: "Nunavut", fr: "Nunavut" },
      { en: "Ontario", fr: "Ontario" },
      { en: "Prince Edward Island", fr: "Île-du-Prince-Édouard" },
      { en: "Quebec", fr: "Québec" },
      { en: "Saskatchewan", fr: "Saskatchewan" },
      { en: "Yukon", fr: "Yukon" },
    ],
    validation: { required: false },
  },
} as const as FormElement;

const renderCombobox = (options: { required?: boolean; error?: string } = {}) => {
  render(
    <Formik
      initialValues={{ province: "" }}
      initialErrors={options.error ? { province: options.error } : undefined}
      onSubmit={() => {}}
    >
      <Combobox
        id="province"
        name="province"
        choices={["Alberta", "Ontario"]}
        required={options.required}
        ariaDescribedBy="description-province"
      />
    </Formik>
  );
};

describe.each([["en"], ["fr"]] as Array<[Language]>)("Combobox component", (lang: Language) => {
  afterEach(() => cleanup());

  it("renders without errors", async () => {
    render(
      <Formik initialValues={{ 16: "" }} onSubmit={() => {}}>
        <GenerateElement element={comboboxData} language={lang} isTestMode={true} />
      </Formik>
    );

    const title = lang === "en" ? comboboxData.properties.titleEn : comboboxData.properties.titleFr;
    const shortDescription =
      lang === "en" ? comboboxData.properties.descriptionEn : comboboxData.properties.descriptionFr;
    // The component appends its own hint (keyboard/touch instructions) via the {id}-hint span.
    // The expected accessible description is the form's description + the component hint.
    const componentHint =
      lang === "en"
        ? "When results are available, use the directional arrows to navigate: up and down arrows to review, enter to select. Touch device users, explore by touch or with swipe gestures."
        : "Lorsque des résultats sont disponibles, utilisez les flèches directionnelles pour naviguer : les flèches en haut et en bas pour parcourir, puis la touche Entrée pour sélectionner. Pour les utilisateurs d'appareils tactiles, explorez par effleurement ou à l'aide de gestes de balayage.";
    const fullDescription = `${shortDescription} ${componentHint}`;

    const combobox = screen.queryByTestId("combobox");
    const comboboxInput = screen.queryByTestId("combobox-input");
    const comboboxListbox = screen.queryByTestId("combobox-listbox");

    expect(combobox).toBeInTheDocument();
    expect(comboboxInput).toBeInTheDocument();
    expect(comboboxListbox).toBeInTheDocument();
    expect(comboboxInput).toHaveAccessibleDescription(fullDescription);
    expect(combobox).toHaveClass("gc-combobox");

    expect(
      screen.getByRole("combobox", {
        name: title,
      })
    ).toBeInTheDocument();

    // open the list and check options (wait for async render)
    await userEvent.click(comboboxInput!);
    await userEvent.type(comboboxInput!, "N");
    await waitFor(() => expect(comboboxListbox).toBeVisible());
    const options = await within(comboboxListbox!).findAllByRole("option");
    // Ensure at least two options are rendered and the first has non-empty text.
    expect(options.length).toBeGreaterThanOrEqual(2);
    const firstOptionText = options[0].textContent?.trim() || "";
    expect(firstOptionText.length).toBeGreaterThan(0);
  });
});

describe("Combobox accent-insensitive filtering", () => {
  afterEach(() => cleanup());

  it.each([
    ["Etats", "États-Unis"],
    ["ÉTATS", "États-Unis"],
    ["Tai", "Taïwan"],
  ])("finds %s with its original label %s", async (query, expected) => {
    const user = userEvent.setup();
    render(
      <Formik initialValues={{ country: "" }} onSubmit={() => {}}>
        <Combobox id="country" name="country" choices={["Canada", "États-Unis", "Taïwan"]} />
      </Formik>
    );

    const input = screen.getByTestId("combobox-input");
    await user.type(input, query);

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent(expected);

    await user.click(options[0]);
    expect(input).toHaveValue(expected);
  });
});

describe("Combobox language switch", () => {
  afterEach(() => cleanup());

  it("syncs value from French to English when mounted with opposite language", async () => {
    const englishChoices = ["British Columbia", "Alberta", "Ontario"];
    const bilingualChoices = [
      { en: "British Columbia", fr: "Colombie-Britannique" },
      { en: "Alberta", fr: "Alberta" },
      { en: "New Brunswick", fr: "Nouveau-Brunswick" },
    ];

    render(
      <Formik initialValues={{ province: "Colombie-Britannique" }} onSubmit={() => {}}>
        <Combobox
          id="test-combobox"
          name="province"
          lang="en"
          choices={englishChoices}
          allChoices={bilingualChoices}
        />
      </Formik>
    );

    // Wait for useLayoutEffect to run and sync the value
    await waitFor(() => {
      expect(screen.getByTestId("combobox-input")).toHaveValue("British Columbia");
    });
  });

  it("syncs value from English to French when mounted with opposite language", async () => {
    const frenchChoices = ["Colombie-Britannique", "Alberta", "Ontario"];
    const bilingualChoices = [
      { en: "British Columbia", fr: "Colombie-Britannique" },
      { en: "Alberta", fr: "Alberta" },
      { en: "New Brunswick", fr: "Nouveau-Brunswick" },
    ];

    render(
      <Formik initialValues={{ province: "British Columbia" }} onSubmit={() => {}}>
        <Combobox
          id="test-combobox"
          name="province"
          lang="fr"
          choices={frenchChoices}
          allChoices={bilingualChoices}
        />
      </Formik>
    );

    await waitFor(() => {
      expect(screen.getByTestId("combobox-input")).toHaveValue("Colombie-Britannique");
    });
  });

  it("does not sync value when it already exists in current language choices", async () => {
    const validate = vi.fn(() => ({}));
    const englishChoices = ["British Columbia", "Alberta", "Ontario"];
    const bilingualChoices = [
      { en: "British Columbia", fr: "Colombie-Britannique" },
      { en: "Alberta", fr: "Alberta" },
      { en: "New Brunswick", fr: "Nouveau-Brunswick" },
    ];

    render(
      <Formik
        initialValues={{ province: "British Columbia" }}
        validate={validate}
        onSubmit={() => {}}
      >
        <Combobox
          id="test-combobox"
          name="province"
          lang="en"
          choices={englishChoices}
          allChoices={bilingualChoices}
        />
      </Formik>
    );

    expect(screen.getByTestId("combobox-input")).toHaveValue("British Columbia");
    expect(validate).not.toHaveBeenCalled();
  });

  it("does not sync value when allChoices is not provided", async () => {
    const validate = vi.fn(() => ({}));
    const choices = ["Some Value", "Other Value"];

    render(
      <Formik initialValues={{ field: "Some Value" }} validate={validate} onSubmit={() => {}}>
        <Combobox id="test-combobox" name="field" lang="en" choices={choices} />
      </Formik>
    );

    expect(screen.getByTestId("combobox-input")).toHaveValue("Some Value");
    expect(validate).not.toHaveBeenCalled();
  });
});

describe("Combobox validation accessibility", () => {
  afterEach(() => cleanup());

  it("uses group-owned application validation without native required", () => {
    renderCombobox({ required: true });

    const input = screen.getByTestId("combobox-input");
    expect(input).not.toHaveAttribute("required");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).toHaveAttribute("aria-describedby", "description-province province-hint");
  });

  it("omits required state when optional", () => {
    renderCombobox();

    const input = screen.getByTestId("combobox-input");
    expect(input).not.toHaveAttribute("required");
    expect(input).not.toHaveAttribute("aria-required");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("associates the rendered validation error with the input", () => {
    renderCombobox({ required: true, error: "Choose a province" });

    const input = screen.getByTestId("combobox-input");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute(
      "aria-describedby",
      "errorMessage-province description-province province-hint"
    );

    const error = screen.getByTestId("errorMessage");
    expect(error).toHaveAttribute("id", "errorMessage-province");
    expect(error).toHaveTextContent("Choose a province");
  });
});
