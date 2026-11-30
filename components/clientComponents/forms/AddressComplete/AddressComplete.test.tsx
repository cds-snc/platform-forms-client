/**
 * @vitest-environment jsdom
 */
import React, { Activity, useImperativeHandle, useState } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Formik, setIn, useFormikContext } from "formik";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ManagedCombobox as RealManagedCombobox } from "./ManagedCombobox";
import { AddressComplete } from "./AddressComplete";
import type { AddressCompleteProps, AddressElements } from "./types";
import type { ManagedComboboxProps } from "./ManagedCombobox";
import { localizeAddressCompleteDescription } from "./utils";
import { FormErrorContext } from "@clientComponents/forms/Form/StructuredErrors";
import type { FormElement } from "@gcforms/types";
import type { FormErrors } from "@lib/validation/formatErrors";
import { createTranslationMocks } from "@root/__utils__/translationTestHelpers";

interface ManagedComboboxRef {
  changeInputValue: (value: string, keepOpen: boolean) => void;
}

type ManagedComboboxMockProps = ManagedComboboxProps & {
  "data-testid"?: string;
};

const {
  getFlagMock,
  changeInputValueMock,
  getAddressCompleteChoicesMock,
  getSelectedAddressMock,
  getAddressCompleteRetrieveMock,
  matchesAddressPatternMock,
  formikState,
} = vi.hoisted(() => ({
  getFlagMock: vi.fn(() => false),
  changeInputValueMock: vi.fn(),
  getAddressCompleteChoicesMock: vi.fn(),
  getSelectedAddressMock: vi.fn(),
  getAddressCompleteRetrieveMock: vi.fn(),
  matchesAddressPatternMock: vi.fn(() => false),
  formikState: {
    value: "",
    error: undefined as FormErrors[string],
    useRealCombobox: false,
  },
}));

vi.mock("@lib/hooks/useFeatureFlags", () => ({
  useFeatureFlags: () => ({
    getFlag: getFlagMock,
  }),
}));

vi.mock("./actions", () => ({
  getAddressCompleteChoices: getAddressCompleteChoicesMock,
  getSelectedAddress: getSelectedAddressMock,
  getAddressCompleteRetrieve: getAddressCompleteRetrieveMock,
}));

vi.mock("./utils", async (importActual) => {
  const actual = await importActual<typeof import("./utils")>();
  return {
    ...actual,
    matchesAddressPattern: matchesAddressPatternMock,
    localizeAddressCompleteDescription: vi.fn(
      (description: string, labels: { en: string; fr: string; current: string }) =>
        description.replace(
          /\s+-\s+(\d+)\s+(Addresses|Adresses)$/i,
          (_match: string, count: string) => ` - ${count} ${labels.current}`
        )
    ),
    getCountryCodeFromName: vi.fn((value?: string) => {
      if (!value) return "CAN";
      const lowered = value.toLowerCase();
      if (lowered === "canada" || lowered === "can") return "CAN";
      if (lowered === "france" || lowered === "fra") return "FRA";
      return value;
    }),
    getCountryNameFromCode: vi.fn((value?: string, _language?: string) => {
      if (!value) return "Canada";
      if (value.toLowerCase() === "can") return "Canada";
      return value;
    }),
  };
});

vi.mock("@clientComponents/forms", () => {
  const MockManagedCombobox = React.forwardRef<ManagedComboboxRef, ManagedComboboxMockProps>(
    (props, ref) => {
      const [inputValue, setInputValue] = useState(props.baseValue || "");

      useImperativeHandle(ref, () => ({
        changeInputValue: (value: string, keepOpen: boolean) => {
          changeInputValueMock(value, keepOpen);
          if (!keepOpen) {
            setInputValue(value);
          }
        },
      }));

      const testId = props["data-testid"] || `managed-combobox-${props.id}`;

      return (
        <div data-testid={testId}>
          <input
            id={props.id}
            data-testid={`${props.id}-input`}
            value={inputValue}
            placeholder={props.placeholderText || ""}
            aria-required={props.required ? "true" : undefined}
            aria-invalid={props.overrideError ? "true" : undefined}
            aria-describedby={props.ariaDescribedBy}
            onChange={(e) => {
              setInputValue(e.target.value);
              props.onChange?.(e);
            }}
          />
          <button
            type="button"
            data-testid={`${props.id}-set`}
            onClick={() => props.onSetValue?.(inputValue)}
          >
            set
          </button>
          <button
            type="button"
            data-testid={`${props.id}-set-first`}
            onClick={() => props.onSetValue?.(props.choices?.[0] || "")}
          >
            set-first
          </button>
          <div data-testid={`${props.id}-choices`}>{(props.choices || []).join("|")}</div>
        </div>
      );
    }
  );

  const ManagedCombobox = React.forwardRef<ManagedComboboxRef, ManagedComboboxMockProps>(
    (props, ref) =>
      formikState.useRealCombobox ? (
        <RealManagedCombobox {...props} ref={ref} />
      ) : (
        <MockManagedCombobox {...props} ref={ref} />
      )
  );

  MockManagedCombobox.displayName = "MockManagedCombobox";
  ManagedCombobox.displayName = "ManagedCombobox";

  return {
    Label: ({
      htmlFor,
      children,
      required,
    }: {
      htmlFor: string;
      children: React.ReactNode;
      required?: boolean;
    }) => (
      <label htmlFor={htmlFor}>
        {children}
        {required && <span data-testid="required"> (required)</span>}
      </label>
    ),
    Description: ({ id, children }: { id: string; children: React.ReactNode }) => (
      <p id={`desc-${id}`}>{children}</p>
    ),
    ErrorMessage: ({ id, children }: { id?: string; children: React.ReactNode }) => (
      <p id={id} role="alert">
        {children}
      </p>
    ),
    ManagedCombobox,
  };
});

const baseProps: AddressCompleteProps = {
  id: "address",
  name: "address",
  required: false,
  ariaDescribedBy: "Address help text",
  label: "Mailing Address",
  lang: "en",
};

const addressElement: FormElement = {
  id: 1,
  type: "addressComplete",
  properties: {
    titleEn: "Mailing Address",
    titleFr: "Adresse postale",
    validation: { required: true },
  },
};

const renderComponent = (props?: Partial<AddressCompleteProps>) => {
  const name = props?.name ?? baseProps.name;
  const language = props?.lang === "fr" ? "fr" : "en";
  const { t } = createTranslationMocks().useTranslation("common", { lng: language });
  return render(
    <Formik
      initialValues={{ [name]: formikState.value }}
      initialErrors={setIn({}, name, formikState.error)}
      validateOnChange={false}
      onSubmit={() => {}}
    >
      {({ values, errors }) => (
        <FormErrorContext.Provider value={{ elements: [addressElement], language, t }}>
          <AddressComplete {...baseProps} {...props} />
          <output data-testid="saved-address">{values[name]}</output>
          <output data-testid="stored-error">{JSON.stringify(errors[name])}</output>
        </FormErrorContext.Provider>
      )}
    </Formik>
  );
};

describe("AddressComplete", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getFlagMock.mockReturnValue(false);
    matchesAddressPatternMock.mockReturnValue(false);
    getAddressCompleteChoicesMock.mockResolvedValue({ items: [], error: null });
    getSelectedAddressMock.mockResolvedValue({ address: null, error: null });
    getAddressCompleteRetrieveMock.mockResolvedValue({ items: [], error: null });
    formikState.value = "";
    formikState.error = undefined;
    formikState.useRealCombobox = false;
  });

  const address = {
    streetAddress: "100 Queen St",
    city: "Toronto",
    province: "Ontario",
    postalCode: "M5H 2N2",
    country: "Canada",
  };

  const FormPages = ({ keepMounted = true }: { keepMounted?: boolean }) => {
    const [review, setReview] = useState(false);
    const { values } = useFormikContext<{ address: string }>();

    return (
      <>
        {keepMounted ? (
          <Activity mode={review ? "hidden" : "visible"}>
            <AddressComplete
              id="address"
              name="address"
              label="Address"
              lang="en"
              required={false}
              canadianOnly
            />
          </Activity>
        ) : (
          !review && (
            <AddressComplete
              id="address"
              name="address"
              label="Address"
              lang="en"
              required={false}
              canadianOnly
            />
          )
        )}
        <output data-testid="saved-address">{values.address}</output>
        <button type="button" onClick={() => setReview(!review)}>
          {review ? "Edit address" : "Review"}
        </button>
      </>
    );
  };

  it("renders all address fields and country selector when not canadian-only", async () => {
    renderComponent();

    expect(screen.getByTestId("addressComplete")).toBeInTheDocument();
    expect(screen.getByText("Mailing Address")).toBeInTheDocument();
    expect(screen.getByText("Address help text")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("managed-combobox-address-streetAddress")).toBeInTheDocument();
    });

    expect(screen.getByTestId("addresscomplete-input-country")).toBeInTheDocument();
    expect(screen.getByTestId("addresscomplete-input-city")).toBeInTheDocument();
    expect(screen.getByTestId("addresscomplete-input-province")).toBeInTheDocument();
    expect(screen.getByTestId("addresscomplete-input-postalCode")).toBeInTheDocument();
  });

  it("renders hidden CAN country input when canadian-only", async () => {
    renderComponent({ canadianOnly: true });

    await waitFor(() => {
      expect(screen.getByTestId("managed-combobox-address-streetAddress")).toBeInTheDocument();
    });

    expect(screen.queryByTestId("addresscomplete-input-country")).not.toBeInTheDocument();
    const hiddenCountry = document.querySelector('input[type="hidden"][name="address-country"]');
    expect(hiddenCountry).toHaveAttribute("value", "CAN");
  });

  it("exposes required and invalid state on the address subfields", async () => {
    formikState.error = {
      fields: {
        streetAddress: null,
        city: "City is required",
        province: null,
        postalCode: "Postal code is required",
      },
    };

    renderComponent({ name: "1", required: true, canadianOnly: true });

    expect(screen.getAllByTestId("required")).toHaveLength(4);

    const fieldset = screen.getByTestId("addressComplete");
    const cityInput = screen.getByTestId("addresscomplete-input-city");
    const provinceInput = screen.getByTestId("addresscomplete-input-province");
    const postalInput = screen.getByTestId("addresscomplete-input-postalCode");

    expect(fieldset).toHaveAttribute("aria-describedby", "desc-address");
    expect(screen.getByText("Address help text")).toHaveAttribute("id", "desc-address");

    expect(screen.getByTestId("1-streetAddress-input")).toHaveAttribute(
      "aria-describedby",
      "desc-1-streetDesc"
    );

    expect(cityInput).not.toHaveAttribute("required");
    expect(cityInput).toHaveAttribute("aria-required", "true");
    expect(cityInput).toHaveAttribute("aria-invalid", "true");
    expect(cityInput).toHaveAttribute("aria-describedby", "errorMessage-1-city");
    expect(screen.getByText("City is required")).toHaveAttribute("id", "errorMessage-1-city");

    expect(provinceInput).toHaveAttribute("aria-required", "true");
    expect(provinceInput).not.toHaveAttribute("aria-invalid");

    expect(postalInput).toHaveAttribute("aria-invalid", "true");
    expect(postalInput).toHaveAttribute("aria-describedby", "errorMessage-1-postal");
  });

  it("renders structured address errors without changing the stored issues", () => {
    formikState.error = {
      fields: {
        streetAddress: null,
        city: { code: "required" },
        province: null,
        postalCode: { code: "required" },
      },
    };

    renderComponent({ name: "1", required: true, canadianOnly: true });

    const city = screen.getByTestId("addresscomplete-input-city");
    const postal = screen.getByTestId("addresscomplete-input-postalCode");
    expect(city).toHaveAttribute("aria-invalid", "true");
    expect(city).toHaveAttribute("aria-describedby", "errorMessage-1-city");
    expect(screen.getByText("Enter an answer for: City or town")).toHaveAttribute(
      "id",
      "errorMessage-1-city"
    );
    expect(postal).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Enter an answer for: Postal code")).toHaveAttribute(
      "id",
      "errorMessage-1-postal"
    );
    expect(screen.getByTestId("addresscomplete-input-province")).not.toHaveAttribute(
      "aria-invalid"
    );
    expect(screen.getByTestId("stored-error")).toHaveTextContent(JSON.stringify(formikState.error));
  });

  it("uses the same street description ID for free-text street input", () => {
    formikState.value = JSON.stringify({
      streetAddress: "",
      city: "",
      province: "",
      postalCode: "",
      country: "France",
    });

    renderComponent({ canadianOnly: false });

    expect(screen.getByTestId("addresscomplete-streetAddress-input")).toHaveAttribute(
      "aria-describedby",
      "desc-address-streetDesc"
    );
  });

  it.each([
    ["streetAddress", "addresscomplete-streetAddress-input", "123 Main Street"],
    ["city", "addresscomplete-input-city", "New York"],
    ["province", "addresscomplete-input-province", "New Jersey"],
    ["postalCode", "addresscomplete-input-postalCode", "SW1A 1AA"],
  ])("preserves spaces while typing into %s", async (fieldName, testId, value) => {
    const user = userEvent.setup();
    formikState.value = JSON.stringify({
      streetAddress: "",
      city: "",
      province: "",
      postalCode: "",
      country: "France",
    });

    renderComponent({ canadianOnly: false });

    const input = screen.getByTestId(testId);
    const firstSpace = value.indexOf(" ");
    await user.type(input, value.slice(0, firstSpace + 1));
    expect(input).toHaveValue(value.slice(0, firstSpace + 1));

    await user.type(input, value.slice(firstSpace + 1));
    expect(input).toHaveValue(value);
    expect(JSON.parse(screen.getByTestId("saved-address").textContent || "")[fieldName]).toBe(
      value
    );
  });

  it("uses AddressComplete search when feature flag is enabled", async () => {
    const user = userEvent.setup();

    getFlagMock.mockReturnValue(true);
    getAddressCompleteChoicesMock.mockResolvedValue({
      items: [
        {
          Id: "1",
          Text: "123 Main St",
          Description: "Ottawa",
          Next: "Retrieve",
        },
        {
          Id: "2",
          Text: "123 Main St",
          Description: "Ottawa",
          Next: "Retrieve",
        },
        {
          Id: "3",
          Text: "124 Main St",
          Description: "Ottawa",
          Next: "Retrieve",
        },
      ],
      error: null,
    });

    renderComponent();

    const streetInput = await screen.findByTestId("address-streetAddress-input");

    await user.type(streetInput, "123 Main");

    await waitFor(() => {
      expect(getAddressCompleteChoicesMock).toHaveBeenLastCalledWith("123 Main", "CAN", "en");
    });

    await waitFor(() => {
      expect(screen.getByTestId("address-streetAddress-choices")).toHaveTextContent(
        "123 Main St, Ottawa|124 Main St, Ottawa"
      );
    });
  });

  it("retrieves and applies selected full address for Retrieve results", async () => {
    const user = userEvent.setup();

    getFlagMock.mockReturnValue(true);
    getAddressCompleteChoicesMock.mockResolvedValue({
      items: [
        {
          Id: "id-retrieve-1",
          Text: "100 Queen St",
          Description: "Toronto",
          Next: "Retrieve",
        },
      ],
      error: null,
    });
    getSelectedAddressMock.mockResolvedValue({
      address: {
        streetAddress: "100 Queen St",
        city: "Toronto",
        province: "Ontario",
        postalCode: "M5H 2N2",
        country: "CAN",
      },
      error: null,
    });

    renderComponent();

    const streetInput = await screen.findByTestId("address-streetAddress-input");
    await user.type(streetInput, "100 Queen");

    const setFirst = await screen.findByTestId("address-streetAddress-set-first");
    await user.click(setFirst);

    await waitFor(() => {
      expect(getSelectedAddressMock).toHaveBeenCalledWith("id-retrieve-1", "CAN", "en");
    });

    await waitFor(() => {
      expect(screen.getByTestId("addresscomplete-input-city")).toHaveValue("Toronto");
      expect(screen.getByTestId("addresscomplete-input-province")).toHaveValue("Ontario");
      expect(screen.getByTestId("addresscomplete-input-postalCode")).toHaveValue("M5H 2N2");
    });

    expect(changeInputValueMock).toHaveBeenCalledWith("100 Queen St", false);
    expect(JSON.parse(screen.getByTestId("saved-address").textContent || "")).toEqual({
      streetAddress: "100 Queen St",
      city: "Toronto",
      province: "Ontario",
      postalCode: "M5H 2N2",
      country: "Canada",
    });
  });

  it("does nested lookup when selected result next is Find", async () => {
    const user = userEvent.setup();

    getFlagMock.mockReturnValue(true);
    getAddressCompleteChoicesMock.mockResolvedValue({
      items: [
        {
          Id: "nested-id-1",
          Text: "King St W",
          Description: "Toronto - 15489 Addresses",
          Next: "Find",
        },
      ],
      error: null,
    });
    getAddressCompleteRetrieveMock.mockResolvedValue({
      items: [
        {
          Id: "nested-id-2",
          Text: "123 King St W",
          Description: "Toronto",
          Next: "Retrieve",
        },
      ],
      error: null,
    });

    renderComponent();

    const streetInput = await screen.findByTestId("address-streetAddress-input");
    await user.type(streetInput, "King");
    await user.click(screen.getByTestId("address-streetAddress-set-first"));

    await waitFor(() => {
      expect(getAddressCompleteRetrieveMock).toHaveBeenCalledWith("nested-id-1", "CAN", "en");
    });

    expect(changeInputValueMock).toHaveBeenCalledWith("", true);
    expect(screen.getByTestId("address-streetAddress-choices")).toHaveTextContent(
      "123 King St W, Toronto"
    );
  });

  it("resets address fields when country changes and uses manual street input for non-CAN", async () => {
    const user = userEvent.setup();

    getFlagMock.mockReturnValue(true);

    renderComponent();

    const cityInput = await screen.findByTestId("addresscomplete-input-city");
    await user.type(cityInput, "Old City");
    await user.type(screen.getByTestId("addresscomplete-input-province"), "Old Province");
    await user.type(screen.getByTestId("addresscomplete-input-postalCode"), "A1A1A1");

    await user.clear(screen.getByTestId("address-country-input"));
    await user.type(screen.getByTestId("address-country-input"), "France");
    await user.click(screen.getByTestId("address-country-set"));

    await waitFor(() => {
      expect(screen.getByTestId("addresscomplete-input-city")).toHaveValue("");
      expect(screen.getByTestId("addresscomplete-input-province")).toHaveValue("");
      expect(screen.getByTestId("addresscomplete-input-postalCode")).toHaveValue("");
    });

    await user.type(screen.getByTestId("addresscomplete-streetAddress-input"), "10 Rue");

    expect(getAddressCompleteChoicesMock).not.toHaveBeenCalled();
  });

  it("searches using the latest typed query for Canadian addresses", async () => {
    getFlagMock.mockReturnValue(true);
    getAddressCompleteChoicesMock.mockResolvedValue({ items: [], error: null });

    renderComponent();

    const streetInput = await screen.findByTestId("address-streetAddress-input");
    fireEvent.change(streetInput, { target: { value: "1" } });
    fireEvent.change(streetInput, { target: { value: "12" } });
    fireEvent.change(streetInput, { target: { value: "123 Main" } });

    await waitFor(() => {
      expect(getAddressCompleteChoicesMock).toHaveBeenCalled();
    });
    expect(getAddressCompleteChoicesMock).toHaveBeenLastCalledWith("123 Main", "CAN", "en");
  });

  it("does not search when the normalized query is shorter than the minimum", async () => {
    const user = userEvent.setup();

    getFlagMock.mockReturnValue(true);
    renderComponent();

    const streetInput = await screen.findByTestId("address-streetAddress-input");
    await user.type(streetInput, "1");

    expect(getAddressCompleteChoicesMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("address-streetAddress-choices")).toHaveTextContent("");
  });

  it("localizes nested address descriptions in French", async () => {
    const user = userEvent.setup();

    getFlagMock.mockReturnValue(true);
    getAddressCompleteChoicesMock.mockResolvedValue({
      items: [
        {
          Id: "nested-id-fr-1",
          Text: "222 King St E",
          Description: "Bowmanville ON L1C P6 - 27 Addresses",
          Next: "Find",
        },
      ],
      error: null,
    });

    renderComponent({ lang: "fr" });

    const streetInput = await screen.findByTestId("address-streetAddress-input");
    await user.type(streetInput, "222 King");

    await waitFor(() => {
      expect(getAddressCompleteChoicesMock).toHaveBeenLastCalledWith("222 King", "CAN", "fr");
    });

    expect(localizeAddressCompleteDescription).toHaveBeenCalledWith(
      "Bowmanville ON L1C P6 - 27 Addresses",
      { en: "Addresses", fr: "Adresses", current: "Adresses" }
    );
    expect(screen.getByTestId("address-streetAddress-choices")).toHaveTextContent(
      "222 King St E, Bowmanville ON L1C P6 - 27 Adresses"
    );
  });

  describe("AddressComplete review navigation: hidden by React Activity versus unmounted", () => {
    const savedAddress = () =>
      JSON.parse(screen.getByTestId("saved-address").textContent || "") as AddressElements;

    beforeEach(() => {
      formikState.useRealCombobox = true;
      getAddressCompleteChoicesMock.mockResolvedValue({
        items: [{ Id: "queen", Text: "100 Queen St", Description: "Toronto", Next: "Retrieve" }],
        error: null,
      });
    });

    it("preserves a manually entered address through Activity", async () => {
      const user = userEvent.setup();
      render(
        <Formik initialValues={{ address: "" }} onSubmit={() => {}}>
          <FormPages />
        </Formik>
      );

      await user.type(screen.getByTestId("combobox-input"), "100 Queen St");
      await user.type(screen.getByTestId("addresscomplete-input-city"), "Toronto");
      await waitFor(() => expect(savedAddress().city).toBe("Toronto"));
      await user.click(screen.getByRole("button", { name: "Review" }));
      expect(savedAddress().city).toBe("Toronto");
      await user.click(screen.getByRole("button", { name: "Edit address" }));
      expect(screen.getByTestId("addresscomplete-input-city")).toHaveValue("Toronto");
    });

    it.each([
      ["hidden by Activity", true],
      ["unmounted", false],
    ])("preserves the retrieved address when %s on review", async (_description, keepMounted) => {
      const user = userEvent.setup();
      let completeRetrieve: (result: { address: AddressElements; error: null }) => void = () => {
        throw new Error("Retrieve has not started");
      };
      getSelectedAddressMock.mockImplementation(
        () =>
          new Promise((resolve) => {
            completeRetrieve = resolve;
          })
      );

      render(
        <Formik initialValues={{ address: "" }} onSubmit={() => {}}>
          <FormPages keepMounted={keepMounted} />
        </Formik>
      );

      await user.type(screen.getByTestId("combobox-input"), "1");
      expect(screen.getByTestId("combobox-input")).toHaveValue("1");
      await user.type(screen.getByTestId("combobox-input"), "00 Queen");
      expect(screen.getByTestId("combobox-input")).toHaveValue("100 Queen");
      await screen.findByRole("option", { name: "100 Queen St, Toronto" });
      await user.click(screen.getByRole("option", { name: "100 Queen St, Toronto" }));
      await waitFor(() =>
        expect(getSelectedAddressMock).toHaveBeenCalledWith("queen", "CAN", "en")
      );

      const beforeRetrieve = savedAddress();
      await act(async () => completeRetrieve({ address, error: null }));
      await waitFor(() => expect(savedAddress()).toEqual(address));
      expect(screen.getByTestId("combobox-input")).toHaveValue("100 Queen St");

      await user.click(screen.getByRole("button", { name: "Review" }));
      const onReview = savedAddress();
      await user.click(screen.getByRole("button", { name: "Edit address" }));
      const afterReturn = savedAddress();

      expect(beforeRetrieve).not.toEqual(address);
      expect(onReview).toEqual(address);
      expect(getSelectedAddressMock).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId("addresscomplete-input-city")).toHaveValue("Toronto");
      expect(afterReturn).toEqual(address);
      expect(screen.getByTestId("combobox-input")).toHaveValue("100 Queen St");
    });
  });
});
