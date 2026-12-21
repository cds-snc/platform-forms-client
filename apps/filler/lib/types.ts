export {
  FormElementTypes,
  FormStatus,
  type ClosedDetails,
  type FileInput,
  type FileInputResponse,
  type FormElement,
  type FormProperties,
  type FormRecord,
  type Language,
  type PublicFormRecord,
  type Response,
  type Responses,
} from "@gcforms/types";

export type TypeOmit<Type, Key extends PropertyKey> = {
  [Property in keyof Type as Exclude<Property, Key>]: Type[Property];
};

export type SignedURLMap = Record<
  string,
  {
    url: string;
    fields: Record<string, string>;
  }
>;

export type Submission = {
  form: import("@gcforms/types").PublicFormRecord;
  responses: import("@gcforms/types").Responses;
};
