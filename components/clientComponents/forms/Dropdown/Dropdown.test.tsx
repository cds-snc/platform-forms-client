/**
 * @vitest-environment jsdom
 */
import React from "react";
import { cleanup, render as renderComponent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, afterEach } from "vitest";
import { Formik, setIn } from "formik";
import { GenerateElement } from "@lib/formBuilder";
import type { FormElement } from "@gcforms/types";
import { Language } from "@lib/types/form-builder-types";
import { FormErrorContext } from "@clientComponents/forms/Form/StructuredErrors";
import { createTranslationMocks } from "@root/__utils__/translationTestHelpers";
import type { ValidationError } from "@gcforms/core";

const render = (ui: React.ReactElement) =>
  renderComponent(
    <Formik initialValues={{ 16: "" }} onSubmit={() => {}}>
      {ui}
    </Formik>
  );

const dropdownData = {
  id: 16,
  type: "dropdown",
  properties: {
    titleEn: "Province or territory",
    titleFr: "Province ou territoire",
    descriptionEn: "English description",
    descriptionFr: "Description en Francais",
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

describe.each([["en"], ["fr"]] as Array<[Language]>)("Dropdown component", (lang: Language) => {
  afterEach(() => cleanup());

  it("renders without errors", async () => {
    const user = userEvent.setup();
    render(<GenerateElement element={dropdownData} language={lang} isTestMode={true} />);

    const title = lang === "en" ? dropdownData.properties.titleEn : dropdownData.properties.titleFr;
    const description =
      lang === "en" ? dropdownData.properties.descriptionEn : dropdownData.properties.descriptionFr;

    const dropdown = screen.queryByTestId("dropdown");
    expect(dropdown).toBeInTheDocument();
    expect(dropdown).toHaveAccessibleDescription(description);
    expect(dropdown).toHaveClass("gc-dropdown");
    expect(
      screen.getByRole("combobox", {
        name: title,
      })
    ).toBeInTheDocument();

    // Change value
    const choiceObj = dropdownData.properties.choices?.[2] ?? { en: "", fr: "" };
    const choiceValue = choiceObj[lang as "en" | "fr"];
    await user.selectOptions(screen.getByTestId("dropdown"), [choiceValue]);
    expect(screen.getByTestId("dropdown")).toHaveDisplayValue(choiceValue);
  });

  it("required elements display properly", () => {
    dropdownData.properties.validation!.required = true;
    render(<GenerateElement element={dropdownData} language={lang} isTestMode={true} />);
    expect(screen.queryByTestId("required")).toBeInTheDocument();
    dropdownData.properties.validation!.required = false;
  });

  it("renders a structured required error without changing the stored issue", () => {
    const { t } = createTranslationMocks().useTranslation("common", { lng: lang });
    const issue = { code: "required" } satisfies ValidationError;
    renderComponent(
      <Formik initialValues={{ 16: "" }} initialErrors={setIn({}, "16", issue)} onSubmit={() => {}}>
        {({ errors }) => (
          <FormErrorContext.Provider value={{ elements: [dropdownData], language: lang, t }}>
            <GenerateElement element={dropdownData} language={lang} isTestMode={true} />
            <output data-testid="stored-error">{JSON.stringify(errors[16])}</output>
          </FormErrorContext.Provider>
        )}
      </Formik>
    );

    const title = lang === "en" ? dropdownData.properties.titleEn : dropdownData.properties.titleFr;
    const expectedMessage =
      lang === "en" ? `Select an option for: ${title}` : `Sélectionnez une option pour : ${title}`;
    expect(screen.getByTestId("errorMessage")).toHaveTextContent(expectedMessage);
    expect(screen.getByTestId("dropdown")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByTestId("dropdown")).toHaveAttribute(
      "aria-describedby",
      "errorMessage-16 desc-16"
    );
    expect(screen.getByTestId("stored-error")).toHaveTextContent(JSON.stringify(issue));
  });
});
