import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { FormElementTypes } from "@lib/types";
import type { FormElementWithIndex } from "@lib/types/form-builder-types";
import { SelectedElement } from "@formBuilder/[id]/edit/components/SelectedElement";
import { render } from "../testUtils";

import "@root/styles/app.css";

vi.mock("@formBuilder/actions", () => ({
  createOrUpdateTemplate: vi.fn(),
  updateTemplate: vi.fn(),
}));

describe("<SelectedElement />", () => {
  it("shows the attestation type beside its required control", async () => {
    const item = {
      id: 901,
      index: 0,
      type: FormElementTypes.checkbox,
      properties: { validation: { all: true } },
    } as FormElementWithIndex;

    await render(
      <SelectedElement
        item={item}
        elIndex={-1}
        formId="test-form-id"
        requiredControl={<span data-testid="required-control">All required</span>}
      />
    );

    const typeLabel = page.getByText("Attestation", { exact: true }).element();
    const fieldTypeRow = typeLabel.closest(".example-text");
    const requiredControl = page.getByTestId("required-control").element();

    expect(fieldTypeRow).not.toBeNull();
    expect(fieldTypeRow?.contains(requiredControl)).toBe(true);
  });

  it("shows the address complete type beside its required control", async () => {
    const item = {
      id: 901,
      index: 0,
      type: FormElementTypes.addressComplete,
      properties: { validation: { required: true } },
    } as FormElementWithIndex;

    await render(
      <SelectedElement
        item={item}
        elIndex={-1}
        formId="test-form-id"
        requiredControl={<span data-testid="required-control">Required</span>}
      />
    );

    const typeLabel = page.getByText("Address", { exact: true }).element();
    const fieldTypeRow = typeLabel.closest(".example-text");
    const requiredControl = page.getByTestId("required-control").element();

    expect(fieldTypeRow).not.toBeNull();
    expect(fieldTypeRow?.contains(requiredControl)).toBe(true);
  });

  it("shows the date type beside its required control", async () => {
    const item = {
      id: 901,
      index: 0,
      type: FormElementTypes.textField,
      properties: {
        titleEn: "Date question",
        titleFr: "Question de date",
        validation: { required: true, type: "date" },
      },
    } as FormElementWithIndex;

    await render(
      <SelectedElement
        item={item}
        elIndex={-1}
        formId="test-form-id"
        requiredControl={<span data-testid="required-control">Required</span>}
      />
    );

    const typeLabel = page.getByText("Date", { exact: true }).element();
    const fieldTypeRow = typeLabel.closest(".example-text");
    const requiredControl = page.getByTestId("required-control").element();

    expect(page.getByText("mm/dd/yyyy", { exact: true }).element()).toBeTruthy();
    expect(fieldTypeRow).not.toBeNull();
    expect(fieldTypeRow?.contains(requiredControl)).toBe(true);
  });
});
