// @vitest-environment jsdom

import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import {
  FormFlowProvider,
  FormTranslationProvider,
  NextButtonGroup,
  ReservedGroupIds,
  useFormFlow,
  type PublicFormRecord,
  formComponentResources,
} from "../src";
import { FormElementTypes } from "@gcforms/types";

const formRecord = {
  id: "flow-form",
  isPublished: true,
  securityAttribute: "Unclassified",
  form: {
    titleEn: "Flow form",
    titleFr: "Formulaire",
    layout: [1],
    elements: [
      {
        id: 1,
        type: FormElementTypes.textField,
        properties: {
          titleEn: "Name",
          titleFr: "Nom",
          validation: { required: false },
        },
      },
    ],
    groups: {
      start: { name: "start", titleEn: "Start", titleFr: "Début", elements: [], nextAction: "one" },
      one: {
        name: "one",
        titleEn: "One",
        titleFr: "Un",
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
      end: { name: "end", titleEn: "End", titleFr: "Fin", elements: [] },
    },
    groupsLayout: ["start", "one", "review", "end"],
  },
} as PublicFormRecord;
const i18n = createInstance();

beforeAll(async () => {
  await i18n.use(initReactI18next).init({
    lng: "en",
    fallbackLng: "en",
    resources: formComponentResources,
  });
});

function FlowHarness() {
  const { currentGroup, getPreviousGroup, visibleElementIds } = useFormFlow();
  return (
    <>
      <h1 tabIndex={-1}>Start</h1>
      {currentGroup !== ReservedGroupIds.START && <form><h2 tabIndex={-1}>Group</h2></form>}
      <div data-testid="group">{currentGroup}</div>
      <div data-testid="previous">{currentGroup ? getPreviousGroup(currentGroup) : ""}</div>
      <div data-testid="visible">{[...(visibleElementIds ?? [])].join(",")}</div>
      <NextButtonGroup language="en" />
    </>
  );
}

describe("form flow", () => {
  it("navigates between groups from template metadata", async () => {
    render(
      <FormTranslationProvider i18n={i18n}>
        <FormFlowProvider formRecord={formRecord}>
          <FlowHarness />
        </FormFlowProvider>
      </FormTranslationProvider>
    );

    expect(screen.getByTestId("group")).toHaveTextContent(ReservedGroupIds.START);
    expect(screen.getByTestId("visible")).toBeEmptyDOMElement();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(screen.getByTestId("group")).toHaveTextContent("one"));
    await waitFor(() => expect(screen.getByRole("heading", { level: 2 })).toHaveFocus());
    expect(screen.getByTestId("nextButton")).toHaveClass(
      "bg-gcds-blue-muted",
      "text-white-default",
      "rounded-md"
    );
    expect(screen.getByTestId("visible")).toHaveTextContent("1");
    expect(screen.getByTestId("previous")).toHaveTextContent("start");
  });
});
