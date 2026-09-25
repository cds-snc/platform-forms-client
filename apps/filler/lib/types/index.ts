import { FormRecord, Responses, FormElementTypes } from "@gcforms/types";

export type {
  ConditionalRule,
  FormRecord,
  SecurityAttribute,
  
  PublicFormRecord,
  Response,
  Responses,
  FileInputResponse,
  ElementProperties,
  ValidationProperties,
  ValidationInputType,
  DeliveryOption,
  FormProperties,
  FormElement,
  PropertyChoices,
  AddressComponents,
  BrandProperties,
  ClosedDetails,
} from "@gcforms/types";

import { FormikErrors } from "formik";
export { FormElementTypes };

export type { Submission,  SignedURLMap } from "./submission-types";

type FormBuilderPageProps = {
  tab: string;
  initialForm: FormRecord | null;
  publicForm: FormRecord | null;
  hasBrandingRequestForm: boolean;
};

export type { InputFieldProps, ChoiceFieldProps } from "./component-utility-types";

export type {
  
  
  MiddlewareReturn,
  MiddlewareRequest,
  MiddlewareProps,
  HTMLTextInputTypeAttribute,
  
  
} from "./utility-types";

;

export { VaultStatus } from "./retrieval-types";

;

export type { Abilities,  UserAbility, Permission,  } from "./privileges-types";

// Utility type creator
export type TypeOmit<Type, Key extends PropertyKey> = {
  [Property in keyof Type as Exclude<Property, Key>]: Type[Property];
};

export type { NagwareSubmission,  } from "./nagware-types";
export { NagLevel } from "./nagware-types";

export interface Validate {
  validateForm: () => Promise<FormikErrors<Responses>>;
}

const DeactivationReasons = {
  DEFAULT: "default",
  GROUP_EMAIL: "group_email",
} as const;

type DeactivationReason = (typeof DeactivationReasons)[keyof typeof DeactivationReasons];
