/**
 * @vitest-environment jsdom
 */
import React from "react";
import { createInstance } from "i18next";
import { Formik, Form, useFormikContext, getIn } from "formik";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { TextInput } from "@clientComponents/forms/TextInput/TextInput";
import { TextArea } from "@clientComponents/forms/TextArea/TextArea";
import en from "../../../i18n/translations/en/common.json";
import fr from "../../../i18n/translations/fr/common.json";
import { isFieldResponseValid, validateOnSubmit } from "@gcforms/core";
import {
  FormElementTypes,
  type FormElement,
  type PublicFormRecord,
  type Responses,
} from "@gcforms/types";
import { formatFieldError, formatErrors } from "@lib/validation/formatErrors";
import { GenerateElement } from "@lib/formBuilder";
import { GCFormsProvider } from "@lib/hooks/useGCFormContext";

const validationProps = (name: string, maxLength?: number, email = false, language = "en") => {
  const element = {
    id: 1,
    type: FormElementTypes.textField,
    properties: {
      titleEn: "Question",
      titleFr: "Question",
      validation: { required: true, maxLength, type: email ? "email" : "text" },
    },
  } as FormElement;
  const getValidationResult = (value: unknown) => isFieldResponseValid(value, element);
  return {
    getValidationResult,
    validate: (value: unknown) => {
      const error = getValidationResult(value);
      return error && !Array.isArray(error) && !("fields" in error)
        ? formatFieldError(
            error,
            element,
            language === "fr" ? "fr" : "en",
            i18n.t.bind(i18n),
            name.includes(".") ? 1 : undefined
          )
        : undefined;
    },
  };
};

const i18n = createInstance();
vi.mock("@i18n/client", () => ({
  useTranslation: () => ({ t: i18n.t.bind(i18n) }),
}));
beforeAll(async () => {
  await i18n.init({
    resources: { en: { common: en }, fr: { common: fr } },
    lng: "en",
    defaultNS: "common",
  });
});
afterEach(cleanup);

const Summary = ({ name }: { name: string }) => {
  const { errors } = useFormikContext();
  return <div data-testid="summary">{getIn(errors, name)}</div>;
};

const Continue = () => {
  const { validateForm } = useFormikContext();
  return (
    <button type="button" onClick={() => void validateForm()}>
      Continue
    </button>
  );
};

test("validates the textarea's retained word-truncated value", async () => {
  const config = validationProps("answer", 3);
  const { container } = render(
    <Formik
      initialValues={{ answer: "" }}
      initialErrors={{ answer: config.validate("") }}
      validateOnChange={false}
      onSubmit={vi.fn()}
    >
      <Form>
        <Summary name="answer" />
        <TextArea {...config} id="answer" name="answer" maxLength={3} maxWords={2} />
      </Form>
    </Formik>
  );
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "one two three" } });
  expect(input).toHaveValue("one two");
  await waitFor(() =>
    expect(screen.getByTestId("summary")).toHaveTextContent(config.validate("one two")!)
  );
  expect(screen.getByTestId("errorMessage")).toHaveTextContent(config.validate("one two")!);
  expect(container.querySelector("#characterCountMessageanswer")).toBeNull();
  expect(new Set(input.getAttribute("aria-describedby")?.split(" ")).size).toBe(
    input.getAttribute("aria-describedby")?.split(" ").length
  );
});

test.each([
  ["en", "email", undefined],
  ["fr", "email", undefined],
  ["en", "text", "email"],
  ["fr", "text", "email"],
] as const)(
  "builder validation respects visibility and repeating paths (%s, %s, %s)",
  async (language, type, autoComplete) => {
    const child = {
      id: 2,
      subId: "1.0.0",
      type: FormElementTypes.textField,
      properties: {
        titleEn: "Email",
        titleFr: "Courriel",
        validation: { required: true, type },
        autoComplete,
      },
    } as FormElement;
    const hidden = {
      ...child,
      id: 3,
      subId: undefined,
    } as FormElement;
    const row = {
      id: 1,
      type: FormElementTypes.dynamicRow,
      properties: {
        subElements: [{ ...child, subId: undefined }],
        validation: { required: false },
      },
    } as FormElement;
    const formRecord = {
      id: "0000",
      form: {
        elements: [row, hidden],
        groups: {
          start: { name: "Start", elements: ["1"] },
          other: { name: "Other", elements: ["3"] },
        },
      },
    } as unknown as PublicFormRecord;
    const validate = (values: Responses) =>
      formatErrors(
        validateOnSubmit(values, { formRecord }),
        [row, hidden],
        language,
        i18n.t.bind(i18n)
      );
    render(
      <GCFormsProvider formRecord={formRecord}>
        <Formik
          initialValues={{ 1: [{ 0: "" }], 3: "", currentGroup: "start" }}
          validateOnChange={false}
          validateOnBlur={false}
          validate={validate}
          onSubmit={vi.fn()}
        >
          <Form>
            <Summary name="1.0.0" />
            <GenerateElement element={child} language={language} isTestMode />
            <GenerateElement element={hidden} language={language} isTestMode />
            <Continue />
          </Form>
        </Formik>
      </GCFormsProvider>
    );
    fireEvent.click(screen.getByRole("button"));
    const required = getIn(validate({ 1: [{ 0: "" }], 3: "", currentGroup: "start" }), "1.0.0");
    await waitFor(() => expect(screen.getAllByTestId("errorMessage")).toHaveLength(1));
    expect(screen.getByTestId("summary")).toHaveTextContent(required);
    const input = screen.getAllByRole("textbox")[0];
    fireEvent.change(input, { target: { value: "bad" } });
    const invalid = getIn(validate({ 1: [{ 0: "bad" }], 3: "", currentGroup: "start" }), "1.0.0");
    await waitFor(() => expect(screen.getByTestId("summary")).toHaveTextContent(invalid));
    expect(invalid).not.toContain("Entry 1");
    fireEvent.change(input, { target: { value: "a@b.ca" } });
    await waitFor(() => expect(screen.queryByTestId("errorMessage")).not.toBeInTheDocument());
    fireEvent.change(input, { target: { value: "bad again" } });
    expect(screen.queryByTestId("errorMessage")).not.toBeInTheDocument();
  }
);

test.each([true, false])(
  "checks the repeating parent without inspecting unrelated questions (visible=%s)",
  async (visible) => {
    const child: FormElement = {
      id: 2,
      subId: "1.0.0",
      type: FormElementTypes.textField,
      properties: { titleEn: "Answer", titleFr: "Answer", validation: { required: true } },
    };
    const unrelatedRules = vi.fn(() => undefined);
    const record = {
      form: {
        elements: [
          {
            id: 9,
            type: FormElementTypes.radio,
            properties: { choices: [{ en: "Yes", fr: "Yes" }, { en: "No", fr: "No" }] },
          },
          {
            id: 1,
            type: FormElementTypes.dynamicRow,
            properties: {
              conditionalRules: [{ choiceId: "9.0" }],
              subElements: [child],
            },
          },
          {
            id: 3,
            type: FormElementTypes.textField,
            properties: {
              get conditionalRules() {
                return unrelatedRules();
              },
            },
          },
        ],
      },
    } as PublicFormRecord;
    const finished = vi.fn();
    render(
      <GCFormsProvider formRecord={record}>
        <Formik
          initialValues={{ 1: [{ 0: "" }], 9: visible ? "Yes" : "No" }}
          validateOnChange={false}
          validateOnBlur={false}
          onSubmit={vi.fn()}
        >
          {({ validateForm }) => (
            <Form>
              <Summary name="1.0.0" />
              <GenerateElement element={child} language="en" isTestMode />
              <button
                type="button"
                onClick={async () => {
                  await validateForm();
                  finished();
                }}
              >
                Continue
              </button>
            </Form>
          )}
        </Formik>
      </GCFormsProvider>
    );
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(finished).toHaveBeenCalledOnce());
    expect(screen.getByTestId("summary").textContent !== "").toBe(visible);
    expect(unrelatedRules).not.toHaveBeenCalled();
  }
);

describe.each(["input", "textarea"] as const)("%s character errors", (kind) => {
  test.each([
    [undefined, 2, undefined, false],
    ["Existing error", undefined, undefined, false],
    ["Existing error", 2, undefined, true],
    ["Existing error", undefined, 2, true],
  ] as const)(
    "only validates counters when needed (error=%s, characters=%s, words=%s)",
    (error, maxLength, maxWords, expected) => {
      const getValidationResult = vi.fn(() => null);
      render(
        <Formik
          initialValues={{ answer: "abc" }}
          initialErrors={error ? { answer: error } : {}}
          onSubmit={vi.fn()}
        >
          {kind === "input" ? (
            <TextInput
              id="answer"
              name="answer"
              type="text"
              maxLength={maxLength}
              getValidationResult={getValidationResult}
            />
          ) : (
            <TextArea
              id="answer"
              name="answer"
              maxLength={maxLength}
              maxWords={maxWords}
              getValidationResult={getValidationResult}
            />
          )}
        </Formik>
      );
      expect(getValidationResult.mock.calls.length > 0).toBe(
        expected && (kind === "textarea" || !!maxLength)
      );
    }
  );

  test.each(["answer", "rows.0.0"])(
    "replaces a submitted required error when %s exceeds its limit",
    async (name) => {
      const question = name === "answer" ? "Question" : "Entry 1 - Question";
      const required = `Enter an answer for: ${question}`;
      const exceeded = "You've exceeded the limit by 1 character: Question";
      const { container } = render(
        <Formik
          initialValues={name === "answer" ? { answer: "" } : { rows: [{ 0: "" }] }}
          validateOnChange={false}
          validateOnBlur={false}
          validate={() => (name === "answer" ? { answer: required } : { rows: [{ 0: required }] })}
          onSubmit={vi.fn()}
        >
          <Form>
            <Summary name={name} />
            {kind === "input" ? (
              <TextInput
                {...validationProps(name, 2)}
                id={name}
                name={name}
                type="text"
                maxLength={2}
                questionLabel="Question"
              />
            ) : (
              <TextArea
                {...validationProps(name, 2)}
                id={name}
                name={name}
                maxLength={2}
                questionLabel="Question"
              />
            )}
            <button type="submit">Submit</button>
          </Form>
        </Formik>
      );
      fireEvent.click(screen.getByRole("button"));
      await waitFor(() => expect(screen.getByTestId("errorMessage")).toHaveTextContent(required));
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "abc" } });
      await waitFor(() => expect(screen.getByTestId("errorMessage")).toHaveTextContent(exceeded));
      expect(screen.getByTestId("summary")).toHaveTextContent(exceeded);
      expect(container.querySelector(`[id="characterCountMessage${name}"]`)).toBeNull();
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "ab" } });
      await waitFor(() => expect(screen.queryByTestId("errorMessage")).not.toBeInTheDocument());
      expect(screen.getByTestId("summary")).toBeEmptyDOMElement();
    }
  );
  test.each(["answer", "rows.0.0"])(
    "deduplicates and clears the submitted error for %s",
    async (name) => {
      const message = (count: number) => i18n.t("formElements.characterCount.exceeded", { count });
      const fieldMessage = (count: number) => `${message(count).replace(/\.$/, "")}: Question`;
      const { container } = render(
        <Formik
          initialValues={name === "answer" ? { answer: "" } : { rows: [{ 0: "" }] }}
          validateOnChange={false}
          validateOnBlur={false}
          validate={() =>
            name === "answer" ? { answer: fieldMessage(1) } : { rows: [{ 0: fieldMessage(1) }] }
          }
          onSubmit={vi.fn()}
        >
          <Form>
            <Summary name={name} />
            {kind === "input" ? (
              <TextInput
                {...validationProps(name, 2)}
                id={name}
                name={name}
                type="text"
                maxLength={2}
                questionLabel="Question"
              />
            ) : (
              <TextArea
                {...validationProps(name, 2)}
                id={name}
                name={name}
                maxLength={2}
                questionLabel="Question"
              />
            )}
            <button type="submit">Submit</button>
          </Form>
        </Formik>
      );
      const input = screen.getByRole("textbox");
      fireEvent.change(input, { target: { value: "abc" } });
      expect(screen.getByText(message(1))).toBeInTheDocument();
      expect(screen.queryByTestId("errorMessage")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button"));
      await waitFor(() =>
        expect(screen.getByTestId("errorMessage")).toHaveTextContent(fieldMessage(1))
      );
      expect(container.querySelector(`[id="characterCountMessage${name}"]`)).toBeNull();
      expect(input.getAttribute("aria-describedby")).not.toContain("characterCountMessage");

      fireEvent.change(input, { target: { value: "abcd" } });
      await waitFor(() =>
        expect(screen.getByTestId("errorMessage")).toHaveTextContent(fieldMessage(2))
      );
      expect(screen.getByTestId("summary")).toHaveTextContent(fieldMessage(2));
      expect(container.querySelector(`[id="characterCountMessage${name}"]`)).toBeNull();

      fireEvent.change(input, { target: { value: "ab" } });
      await waitFor(() => expect(screen.queryByTestId("errorMessage")).not.toBeInTheDocument());
      expect(screen.getByTestId("summary")).toBeEmptyDOMElement();
      expect(input).not.toHaveAttribute("aria-invalid");

      fireEvent.change(input, { target: { value: "abc" } });
      expect(screen.getByText(message(1))).toBeInTheDocument();
      expect(screen.queryByTestId("errorMessage")).not.toBeInTheDocument();
    }
  );

  test.each(["en", "fr"])(
    "revalidates required and email without a limit (%s)",
    async (language) => {
      const config = validationProps("rows.0.0", undefined, true, language);
      const required = config.validate("");
      render(
        <Formik
          initialValues={{ rows: [{ 0: "" }] }}
          validateOnChange={false}
          validateOnBlur={false}
          validate={() => ({ rows: [{ 0: required }] })}
          onSubmit={vi.fn()}
        >
          <Form>
            <Summary name="rows.0.0" />
            {kind === "input" ? (
              <TextInput {...config} id="rows.0.0" name="rows.0.0" type="text" />
            ) : (
              <TextArea {...config} id="rows.0.0" name="rows.0.0" />
            )}
            <button type="submit">Continue</button>
          </Form>
        </Formik>
      );
      const input = screen.getByRole("textbox");
      fireEvent.click(screen.getByRole("button"));
      await waitFor(() => expect(screen.getByTestId("errorMessage")).toHaveTextContent(required!));
      fireEvent.change(input, { target: { value: "invalid" } });
      await waitFor(() =>
        expect(screen.getByTestId("summary")).toHaveTextContent(config.validate("invalid")!)
      );
      fireEvent.change(input, { target: { value: "a@b.ca" } });
      await waitFor(() => expect(screen.queryByTestId("errorMessage")).not.toBeInTheDocument());
      fireEvent.change(input, { target: { value: "invalid again" } });
      expect(screen.queryByTestId("errorMessage")).not.toBeInTheDocument();
    }
  );

  test("keeps unrelated errors and counts prefilled values", () => {
    render(
      <Formik
        initialValues={{ answer: "abcd" }}
        initialErrors={{ answer: "Invalid email" }}
        onSubmit={vi.fn()}
        validateOnChange={false}
      >
        {kind === "input" ? (
          <TextInput id="answer" name="answer" type="text" maxLength={2} />
        ) : (
          <TextArea id="answer" name="answer" maxLength={2} />
        )}
      </Formik>
    );
    expect(
      screen.getByText(i18n.t("formElements.characterCount.exceeded", { count: 2 }))
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "ab" } });
    expect(screen.getByTestId("errorMessage")).toHaveTextContent("Invalid email");
  });
});
