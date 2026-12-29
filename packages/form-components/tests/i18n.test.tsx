// @vitest-environment jsdom

import { createInstance } from "i18next";
import { render, screen } from "@testing-library/react";
import { initReactI18next } from "react-i18next";
import { describe, expect, it } from "vitest";
import { FormTranslationProvider, formComponentResources, useTranslation } from "../src";

function ConfirmationTitle() {
  const { t } = useTranslation("confirmation");
  return <h1>{t("title")}</h1>;
}

describe("form component translations", () => {
  it("uses the supplied i18next instance and locale resources", async () => {
    const i18n = createInstance();
    await i18n.use(initReactI18next).init({
      lng: "fr",
      fallbackLng: "en",
      defaultNS: "common",
      resources: formComponentResources,
    });

    render(
      <FormTranslationProvider i18n={i18n}>
        <ConfirmationTitle />
      </FormTranslationProvider>
    );

    expect(screen.getByRole("heading", { name: "Formulaire soumis" })).toBeInTheDocument();
  });
});
