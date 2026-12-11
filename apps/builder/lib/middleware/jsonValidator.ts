import { Schema, ValidatorResult, PreValidatePropertyFunction } from "jsonschema";
import { createTemplateValidator } from "@lib/templates/schemas/templates";
import { type NextRequest, NextResponse } from "next/server";
import { MiddlewareRequest, MiddlewareReturn } from "@lib/types";
import { padAngleBrackets } from "@lib/utils/form-builder";
import * as htmlparser2 from "htmlparser2";

export type ValidateOptions = {
  jsonKey?: string;
  noHTML?: boolean;
  noValidateMethods?: string[];
};

type JsonValidationDetail = {
  path: string;
  keyword: string;
  message: string;
};

const getValidationPath = (error: ValidatorResult["errors"][number]): string => {
  const path = error.property.replace(/^instance\.?/, "");
  const requiredProperty =
    error.name === "required"
      ? error.argument
      : error.name === "not" &&
          typeof error.argument === "object" &&
          error.argument !== null &&
          "required" in error.argument &&
          Array.isArray(error.argument.required) &&
          error.argument.required.length === 1
        ? error.argument.required[0]
        : undefined;

  return typeof requiredProperty === "string" ? `${path}.${requiredProperty}` : path;
};

/**
 * This function when passed into the jsonschema validate function
 * will receive all possible key value pairs defined in the schema
 * and will check string values to ensure that there is not HTML
 * @param object
 * @param key
 */
const htmlChecker: PreValidatePropertyFunction = (object, key) => {
  const value = object[key];
  if (typeof value === "string") {
    // we assume all strings can be valid html
    // use htmlparse2 to construct document
    // we want to ensure that the only thing in the document is a text element
    const parsedString = htmlparser2.parseDocument(value);

    // if there are zero children its an empty string, if there is more than one child there is html
    if (parsedString.children.length === 0) return;
    else if (parsedString.children.length !== 1) throw new Error(`HTML detected in JSON`);

    const element = parsedString.children[0];
    // if the element detected does not have a text type then it is html
    if (element?.type !== "text") throw new Error(`HTML detected in JSON`);
  }
};

/**
 * Cleans up the provided JSON to remove any opening/closing angle brackets
 * without preceding or trailing spaces (ie <something> becomes < something >)
 * @param object
 * @param key
 */
export const cleanAngleBrackets: PreValidatePropertyFunction = (object, key) => {
  const value = object[key];

  if (typeof value === "undefined") return;

  if (typeof value === "string") {
    object[key] = padAngleBrackets(value);
  }

  return;
};

export const jsonValidator = (schema: Schema, options?: ValidateOptions): MiddlewareRequest => {
  return async (req: NextRequest, reqBody: Record<string, unknown>): Promise<MiddlewareReturn> => {
    try {
      if (
        req.method === "GET" ||
        options?.noValidateMethods?.includes(req.method ?? "UNKNOWN_METHOD")
      ) {
        return { next: true };
      }

      const requestBody = reqBody;

      // If there is no object to test, fail quickly
      if (typeof requestBody === "object" && Object.keys(requestBody).length === 0) {
        return {
          next: false,
          response: NextResponse.json(
            { error: "JSON Validation Error: Object Required" },
            { status: 400 }
          ),
        };
      }

      const validator = createTemplateValidator();
      const validateObject = options?.jsonKey ? requestBody[options.jsonKey] : requestBody;

      const validatorResult: ValidatorResult = validator.validate(
        validateObject,
        schema,
        options?.noHTML ? { preValidateProperty: htmlChecker } : undefined
      );
      if (validatorResult.valid) {
        return { next: true };
      } else {
        const validationErrors = validatorResult.errors.filter(
          ({ name }) => !["allOf", "anyOf", "oneOf"].includes(name)
        );
        const validationDetails: JsonValidationDetail[] = validationErrors.map((error) => ({
          path: getValidationPath(error),
          keyword: error.name,
          message: error.message,
        }));

        return {
          next: false,
          response: NextResponse.json(
            {
              error: `JSON Validation Error: ${validationErrors.toString()}`,
              details: validationDetails,
            },
            { status: 400 }
          ),
        };
      }
    } catch (e) {
      const validationError = e as Error;

      return {
        next: false,
        response: NextResponse.json(
          {
            error: `JSON Validation Error: ${validationError.message}`,
          },
          {
            status: 400,
          }
        ),
      };
    }
  };
};
