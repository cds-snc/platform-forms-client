/**
 * @vitest-environment jsdom
 */
import { ValidationErrorCode } from "@gcforms/core";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ErrorMessage, Field } from "formik";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FormStatus } from "@gcforms/types";

import { Form } from "./Form";
import { type FormProps } from "./types";
import { EventKeys } from "@lib/hooks/useCustomEvent";

const mocks = vi.hoisted(() => ({
  executeCaptcha: vi.fn(),
  resetCaptcha: vi.fn(),
  submitForm: vi.fn(),
  isFormClosed: vi.fn(),
  validateOnSubmit: vi.fn(),
  getFormInitialValues: vi.fn(),
  getErrorList: vi.fn(),
  setFocusOnErrorMessage: vi.fn(),
  filterValuesByVisibleElements: vi.fn(),
  copyObjectExcludingFileContent: vi.fn(),
  generateFileChecksums: vi.fn(),
  shouldCheckCaptcha: vi.fn(),
  onSuccess: vi.fn(),
  setCaptchaFail: vi.fn(),
  gcFormsContext: { currentGroup: null as string | null },
}));

vi.mock("@gcforms/hcaptcha/client", () => ({
  HCaptchaForm: ({
    children,
    captchaEnabled = true,
    onSubmit,
    ref,
  }: {
    children: React.ReactNode;
    captchaEnabled?: boolean;
    onSubmit: (event: React.FormEvent<HTMLFormElement>, token?: string) => void | Promise<void>;
    ref?: React.Ref<{ reset: () => void }>;
  }) => {
    if (typeof ref === "function") {
      ref({ reset: mocks.resetCaptcha });
    }

    return (
      <form
        onSubmit={async (event) => {
          event.preventDefault();

          if (!captchaEnabled) {
            await onSubmit(event);
            return;
          }

          const captchaResult = await mocks.executeCaptcha();
          if (captchaResult.verified) {
            await onSubmit(event, captchaResult.token);
          }
        }}
      >
        {children}
        {captchaEnabled && <div data-testid="captcha" />}
      </form>
    );
  },
  useHCaptcha: () => ({
    captcha: <div data-testid="captcha" />,
    execute: mocks.executeCaptcha,
    reset: mocks.resetCaptcha,
  }),
}));

vi.mock("@gcforms/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@gcforms/core")>()),
  validateOnSubmit: mocks.validateOnSubmit,
}));

vi.mock("app/(gcforms)/[locale]/(form filler)/id/[...props]/actions", () => ({
  submitForm: mocks.submitForm,
  isFormClosed: mocks.isFormClosed,
}));

vi.mock("@lib/formBuilder", () => ({
  getFormInitialValues: mocks.getFormInitialValues,
}));

vi.mock("@lib/validation/validation", () => ({
  getErrorList: mocks.getErrorList,
  setFocusOnErrorMessage: mocks.setFocusOnErrorMessage,
}));

vi.mock("@lib/hooks/useSyncVisibleElementIds", () => ({
  useSyncVisibleElementIds: vi.fn(),
}));

vi.mock("@lib/hooks/useGCFormContext", () => ({
  useGCFormsContext: () => ({
    currentGroup: mocks.gcFormsContext.currentGroup,
    getGroupTitle: () => "Group title",
  }),
}));

vi.mock("@lib/formContext", () => ({
  filterValuesByVisibleElements: mocks.filterValuesByVisibleElements,
}));

vi.mock("@lib/utils/form-builder/showReviewPage", () => ({
  showReviewPage: () => false,
}));

vi.mock("@root/lib/utils/shouldCheckCaptcha", () => ({
  shouldCheckCaptcha: mocks.shouldCheckCaptcha,
}));

vi.mock("@lib/fileExtractor", () => ({
  hasFiles: () => false,
  copyObjectExcludingFileContent: mocks.copyObjectExcludingFileContent,
}));

vi.mock("@lib/utils/fileChecksum", () => ({
  generateFileChecksums: mocks.generateFileChecksums,
}));

vi.mock("@root/app/(gcforms)/[locale]/(form filler)/id/[...props]/lib/client/fileUploader", () => ({
  uploadFile: vi.fn(),
}));

vi.mock("@lib/client/clientHelpers", () => ({
  ga: vi.fn(),
  truncateString: (value: string) => value,
}));

const createFormProps = (props: Partial<FormProps> = {}): FormProps => ({
  formRecord: {
    id: "form-id",
    isPublished: true,
    securityAttribute: "Unclassified",
    form: {
      titleEn: "Test form",
      titleFr: "Formulaire test",
      introduction: {},
      privacyPolicy: {},
      elements: [],
      layout: [],
    },
    closedDetails: {},
  } as FormProps["formRecord"],
  initialValues: {},
  language: "en",
  isPreview: false,
  onSuccess: mocks.onSuccess,
  t: ((key: string) => key) as FormProps["t"],
  currentGroup: null,
  setCaptchaFail: mocks.setCaptchaFail,
  renderSubmit: () => <button type="submit">Submit</button>,
  children: [<input key="field" name="field" />],
  ...props,
});

const renderForm = (props: Partial<FormProps> = {}) => render(<Form {...createFormProps(props)} />);

describe("Form", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.setFocusOnErrorMessage.mockReset();
    vi.stubEnv("NEXT_PUBLIC_HCAPTCHA_SITE_KEY", "test-site-key");
    mocks.executeCaptcha.mockResolvedValue({ verified: true, token: "captcha-token" });
    mocks.submitForm.mockResolvedValue({ id: "form-id", submissionId: "submission-id" });
    mocks.isFormClosed.mockResolvedValue(false);
    mocks.validateOnSubmit.mockReturnValue({});
    mocks.getFormInitialValues.mockReturnValue({});
    mocks.getErrorList.mockReturnValue(null);
    mocks.filterValuesByVisibleElements.mockImplementation((_formRecord, values) => values);
    mocks.copyObjectExcludingFileContent.mockImplementation((values) => ({
      formValuesWithoutFileContent: values,
      fileObjsRef: {},
    }));
    mocks.generateFileChecksums.mockResolvedValue({});
    mocks.shouldCheckCaptcha.mockReturnValue(true);
    mocks.gcFormsContext.currentGroup = null;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("runs hCaptcha after validation and sends the verified token to the server action", async () => {
    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(mocks.submitForm).toHaveBeenCalled());

    expect(mocks.validateOnSubmit).toHaveBeenCalled();
    expect(mocks.executeCaptcha).toHaveBeenCalledOnce();
    expect(mocks.submitForm).toHaveBeenCalledWith({}, "en", "form-id", false, "captcha-token", {});
    expect(mocks.onSuccess).toHaveBeenCalledWith("form-id", "submission-id");
  });

  it("uses provided initial values without rebuilding defaults", () => {
    renderForm({
      initialValues: { field: "from props" },
      children: [<Field key="field" name="field" aria-label="Response field" />],
    });

    expect(screen.getByLabelText("Response field")).toHaveValue("from props");
    expect(mocks.getFormInitialValues).not.toHaveBeenCalled();
  });

  it("reinitializes Formik values when initial values change", () => {
    const initialProps = createFormProps({
      initialValues: { field: "first" },
      children: [<Field key="field" name="field" aria-label="Response field" />],
    });
    const { rerender } = render(<Form {...initialProps} />);

    expect(screen.getByLabelText("Response field")).toHaveValue("first");

    rerender(<Form {...initialProps} initialValues={{ field: "second" }} />);

    expect(screen.getByLabelText("Response field")).toHaveValue("second");
  });

  it("submits current Formik values", async () => {
    mocks.shouldCheckCaptcha.mockReturnValue(false);
    renderForm({
      initialValues: { field: "before" },
      children: [<Field key="field" name="field" aria-label="Response field" />],
    });

    fireEvent.change(screen.getByLabelText("Response field"), { target: { value: "after" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(mocks.submitForm).toHaveBeenCalled());

    expect(mocks.submitForm).toHaveBeenCalledWith(
      { field: "after" },
      "en",
      "form-id",
      false,
      undefined,
      {}
    );
  });

  it("clears validation error messages when navigating to a different group", async () => {
    const validation = await vi.importActual<typeof import("@lib/validation/validation")>(
      "@lib/validation/validation"
    );
    mocks.getErrorList.mockImplementation(validation.getErrorList);
    mocks.validateOnSubmit.mockReturnValue({ 1: { code: ValidationErrorCode.Required } });

    const formProps = createFormProps({
      formRecord: {
        id: "form-id",
        isPublished: true,
        form: {
          titleEn: "Test form",
          titleFr: "Formulaire test",
          introduction: {},
          privacyPolicy: {},
          layout: [1],
          elements: [
            {
              id: 1,
              type: "textField",
              properties: { titleEn: "Question", titleFr: "Question FR" },
            },
          ],
        },
        closedDetails: {},
      } as unknown as FormProps["formRecord"],
    });
    const { rerender } = render(<Form {...formProps} />);

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());

    mocks.gcFormsContext.currentGroup = "next-page";
    rerender(<Form {...formProps} />);

    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("formats core error objects into strings before Formik exposes them", async () => {
    mocks.validateOnSubmit.mockReturnValue({ 1: { code: ValidationErrorCode.MaxLength, count: 2 } });
    const props = createFormProps();
    renderForm({
      formRecord: {
        ...props.formRecord,
        form: {
          ...props.formRecord.form,
          elements: [
            {
              id: 1,
              type: "textField",
              properties: { titleEn: "Question", titleFr: "Question FR" },
            },
          ],
        },
      },
      t: ((key: string, options?: { count?: number }) =>
        key === "formElements.characterCount.exceeded"
          ? `Exceeded by ${options?.count} characters.`
          : key) as FormProps["t"],
      initialValues: { 1: "" },
      children: [<ErrorMessage key="error" name="1" component="p" />],
    });

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("Exceeded by 2 characters: Question")).toBeInTheDocument();
    expect(mocks.submitForm).not.toHaveBeenCalled();
  });

  it("submits without hCaptcha when captcha checks are disabled", async () => {
    mocks.shouldCheckCaptcha.mockReturnValue(false);

    renderForm();

    expect(screen.queryByTestId("captcha")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(mocks.submitForm).toHaveBeenCalled());

    expect(mocks.executeCaptcha).not.toHaveBeenCalled();
    expect(mocks.submitForm).toHaveBeenCalledWith({}, "en", "form-id", false, undefined, {});
  });

  it("does not mount hCaptcha when the public sitekey is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_HCAPTCHA_SITE_KEY", "");

    renderForm();

    expect(screen.queryByTestId("captcha")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(mocks.submitForm).toHaveBeenCalled());

    expect(mocks.executeCaptcha).not.toHaveBeenCalled();
    expect(mocks.submitForm).toHaveBeenCalledWith({}, "en", "form-id", false, undefined, {});
  });

  it("does not submit when the form is closed", async () => {
    mocks.isFormClosed.mockResolvedValue(true);

    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(mocks.isFormClosed).toHaveBeenCalledWith("form-id"));

    expect(mocks.submitForm).not.toHaveBeenCalled();
    expect(mocks.onSuccess).not.toHaveBeenCalled();
  });

  it("shows a generic server error when submission fails", async () => {
    mocks.submitForm.mockResolvedValue({
      id: "form-id",
      error: { name: FormStatus.ERROR, message: "Submission failed" },
    });

    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByTestId("alert")).toHaveTextContent("problem submitting your form");
    expect(mocks.resetCaptcha).toHaveBeenCalledOnce();
    expect(mocks.onSuccess).not.toHaveBeenCalled();
  });

  it("passes Formik validateForm and fallback to custom submit renderers", async () => {
    const renderSubmit = vi.fn(({ validateForm, fallBack }) => (
      <button
        type="button"
        onClick={async () => {
          await validateForm();
          fallBack?.();
        }}
      >
        Custom submit
      </button>
    ));

    renderForm({ renderSubmit });

    fireEvent.click(screen.getByRole("button", { name: "Custom submit" }));

    await waitFor(() => expect(mocks.validateOnSubmit).toHaveBeenCalled());
    expect(renderSubmit).toHaveBeenCalledWith({
      validateForm: expect.any(Function),
      fallBack: expect.any(Function),
    });
  });

  it("does not execute hCaptcha or submit when client validation fails", async () => {
    mocks.validateOnSubmit.mockReturnValue({ 1: { code: ValidationErrorCode.Required } });
    mocks.getErrorList.mockReturnValue(<div>Required</div>);

    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(mocks.validateOnSubmit).toHaveBeenCalled());

    expect(mocks.executeCaptcha).not.toHaveBeenCalled();
    expect(mocks.submitForm).not.toHaveBeenCalled();
  });

  it("does not refocus the validation summary on a later render", async () => {
    mocks.validateOnSubmit.mockReturnValue({ 1: { code: ValidationErrorCode.Required } });
    mocks.getErrorList.mockReturnValue(<div>Required</div>);

    const formProps = createFormProps();
    const { rerender } = render(<Form {...formProps} />);

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    mocks.setFocusOnErrorMessage.mockClear();

    act(() => {
      document.dispatchEvent(new Event(EventKeys.continueValidationError));
    });

    await waitFor(() => expect(mocks.setFocusOnErrorMessage).toHaveBeenCalledOnce());
    mocks.setFocusOnErrorMessage.mockClear();

    rerender(<Form {...formProps} />);

    expect(mocks.setFocusOnErrorMessage).not.toHaveBeenCalled();
  });

  it("does not submit when hCaptcha blocks the request", async () => {
    mocks.executeCaptcha.mockResolvedValue({
      verified: false,
      allowed: false,
      reason: "captcha-error",
    });

    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(mocks.executeCaptcha).toHaveBeenCalledOnce());

    expect(mocks.submitForm).not.toHaveBeenCalled();
  });

  it("restores focus and enables retry after hCaptcha is cancelled", async () => {
    let resolveCaptcha: (result: { verified: false; reason: "cancelled" }) => void = () => {};
    mocks.executeCaptcha.mockImplementation(
      () => new Promise((resolve) => (resolveCaptcha = resolve))
    );

    renderForm({ renderSubmit: undefined });

    const submitButton = screen.getByRole("button", { name: /Submit/ });
    fireEvent.click(submitButton);

    await waitFor(() => expect(submitButton).toBeDisabled());

    resolveCaptcha({ verified: false, reason: "cancelled" });

    await waitFor(() => {
      expect(submitButton).toBeEnabled();
      expect(document.activeElement).toBe(submitButton);
    });
    expect(mocks.submitForm).not.toHaveBeenCalled();
  });

  it("focuses the error and enables retry after hCaptcha times out", async () => {
    const validation = await vi.importActual<typeof import("@lib/validation/validation")>(
      "@lib/validation/validation"
    );
    mocks.setFocusOnErrorMessage.mockImplementation(validation.setFocusOnErrorMessage);
    mocks.executeCaptcha.mockResolvedValue({
      verified: false,
      allowed: false,
      reason: "timeout",
    });

    renderForm({ renderSubmit: undefined });

    const submitButton = screen.getByRole("button", { name: /Submit/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(submitButton).toBeEnabled();
      expect(document.activeElement).toBe(screen.getByTestId("alert"));
    });
    expect(mocks.resetCaptcha).toHaveBeenCalledOnce();
    expect(mocks.submitForm).not.toHaveBeenCalled();
  });

  it("shows the captcha failure flow when server verification rejects the token", async () => {
    mocks.submitForm.mockResolvedValue({
      id: "form-id",
      error: {
        name: FormStatus.CAPTCHA_VERIFICATION_ERROR,
        message: "Captcha verification failure",
      },
    });

    renderForm();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(mocks.setCaptchaFail).toHaveBeenCalledWith(true));

    expect(mocks.resetCaptcha).toHaveBeenCalledOnce();
    expect(mocks.onSuccess).not.toHaveBeenCalled();
  });
});
