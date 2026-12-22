// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createInstance } from "i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { formComponentResources, type PublicFormRecord } from "@gcforms/form-components";
import type { TFunction } from "i18next";
import { I18nextProvider } from "react-i18next";

import { PublicForm } from "./PublicForm";

const mocks = vi.hoisted(() => ({
  setGroup: vi.fn(),
  updateVisibleElementIds: vi.fn(),
  isFormClosed: vi.fn(),
  submitFormValues: vi.fn(),
  executeCaptcha: vi.fn(),
  resetCaptcha: vi.fn(),
}));

vi.mock("@gcforms/hcaptcha/client", () => ({
  useHCaptcha: () => ({
    captcha: <div data-testid="captcha" />,
    execute: mocks.executeCaptcha,
    reset: mocks.resetCaptcha,
  }),
}));

vi.mock("@lib/hooks/useGCFormContext", () => ({
  useGCFormsContext: () => ({
    setGroup: mocks.setGroup,
    updateVisibleElementIds: mocks.updateVisibleElementIds,
  }),
}));

vi.mock("@lib/utils/shouldCheckCaptcha", () => ({
  shouldCheckCaptcha: () => false,
}));

vi.mock("app/(gcforms)/[locale]/(form filler)/id/[...props]/actions", () => ({
  isFormClosed: mocks.isFormClosed,
}));

vi.mock("./submitFormValues", () => ({
  submitFormValues: mocks.submitFormValues,
}));

vi.mock("./useIsHydrated", () => ({
  useIsHydrated: () => true,
}));

vi.mock("./FormActions", () => ({
  FormActions: ({ children, dirty }: { children: React.ReactNode; dirty: boolean }) => (
    <div>
      <output data-testid="form-dirty">{String(dirty)}</output>
      {children}
    </div>
  ),
}));

vi.mock("@clientComponents/forms/AddressComplete/actions", () => ({
  getAddressCompleteChoices: vi.fn(),
  getAddressCompleteRetrieve: vi.fn(),
  getSelectedAddress: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const formRecord = {
  id: "public-form",
  isPublished: true,
  securityAttribute: "Unclassified",
  versionNumber: 1,
  form: {
    titleEn: "Stateless form",
    titleFr: "Formulaire sans état externe",
    introduction: { descriptionEn: "", descriptionFr: "" },
    privacyPolicy: { descriptionEn: "", descriptionFr: "" },
    layout: [1],
    elements: [
      {
        id: 1,
        type: "textField",
        properties: {
          titleEn: "Your name",
          titleFr: "Votre nom",
          descriptionEn: "Enter your name",
          descriptionFr: "Saisissez votre nom",
          validation: { required: true },
        },
      },
    ],
    groups: {
      start: {
        name: "start",
        titleEn: "Start",
        titleFr: "Début",
        elements: [],
        nextAction: "details",
      },
      details: {
        name: "details",
        titleEn: "Details",
        titleFr: "Détails",
        elements: ["1"],
        nextAction: "review",
      },
      review: {
        name: "review",
        titleEn: "Review",
        titleFr: "Révision",
        elements: [],
        nextAction: "end",
      },
      end: {
        name: "end",
        titleEn: "End",
        titleFr: "Fin",
        elements: [],
      },
    },
    groupsLayout: ["start", "details", "review", "end"],
  },
} as PublicFormRecord;

const i18n = createInstance();
void i18n.init({
  defaultNS: "common",
  fallbackLng: "en",
  initAsync: false,
  lng: "en",
  resources: {
    ...formComponentResources,
    en: {
      ...formComponentResources.en,
      common: {
        ...formComponentResources.en.common,
        submitButton: "Submit",
        loadingResult: "Loading result",
      },
    },
  },
});

describe("PublicForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isFormClosed.mockResolvedValue(false);
    mocks.submitFormValues.mockImplementation(async (values, _bag, props) =>
      props.onSuccess(props.formRecord.id, "submission-id")
    );
  });

  it("validates, navigates, tracks dirty state, and submits through the shared pipeline", async () => {
    const onSuccess = vi.fn();

    render(
      <I18nextProvider i18n={i18n}>
        <PublicForm
          formRecord={formRecord}
          language="en"
          onSuccess={onSuccess}
          t={i18n.t.bind(i18n) as TFunction}
          saveAndResumeEnabled
        />
      </I18nextProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("textbox", { name: /Your name/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mocks.submitFormValues).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole("textbox", { name: /Your name/ }), {
      target: { value: "Ada" },
    });
    expect(screen.getByTestId("form-dirty")).toHaveTextContent("true");

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Ada")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() =>
      expect(mocks.submitFormValues).toHaveBeenCalledWith(
        expect.objectContaining({ "1": "Ada" }),
        expect.objectContaining({
          setStatus: expect.any(Function),
          setSubmitting: expect.any(Function),
        }),
        expect.objectContaining({
          formRecord,
          currentGroup: "review",
          language: "en",
        }),
        expect.objectContaining({
          captchaEnabled: false,
          executeCaptcha: expect.any(Function),
          resetCaptcha: expect.any(Function),
        })
      )
    );
    expect(onSuccess).toHaveBeenCalledWith("public-form", "submission-id");
  });
});
