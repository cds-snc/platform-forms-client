export {
  MAX_FILE_SIZE,
  ALLOWED_FILE_TYPES,
  htmlInputAccept,
  isMimeTypeValid,
  isIndividualFileSizeValid,
  isFileExtensionValid,
} from "./validation/file";

export { isValidEmail } from "./validation/isValidEmail";

export { MAX_NUMBER_INPUT_DIGITS, isFieldResponseValid } from "./validation/validation";
export { validateFieldResponse } from "./validation/validateFieldResponse";

export {
  type SubElementTypeMismatch,
  type ElementTypeMismatch,
  type ValueMatchErrors,
  hasValue,
  valueMatchesType,
  valuesMatchErrorContainsElementType,
} from "./validation/valueMatchesType";

export { isValidDateObject, isValidDate, isValidDateFormat } from "./validation/date";

export { validateOnSubmit, validate, validateVisibleElements } from "./process";

export {
  getVisibleGroupsBasedOnValuesRecursive,
  checkPageVisibility,
  checkVisibilityRecursive,
  isElementVisible,
} from "./visibility";

export {
  getElementsWithRuleForChoice,
  choiceRulesToConditonalRules,
  cleanChoiceIdsFromRules,
  removeChoiceIdFromRules,
  removeChoiceFromRules,
  validConditionalRules,
  cleanRules,
} from "./rules/rules";

export {
  getElementById,
  getElementOrSubElementById,
  findChoiceIndexByValue,
  isChoiceInputType,
  mapIdsToValues,
  matchRule,
  getValuesWithMatchedIds,
  inGroup,
  findGroupByElementId,
  ensureChoiceId,
  getElementsUsingChoiceId,
  normalizeString,
  truncateField,
} from "./helpers";

export { isSafeRegex } from "./validation/regex";
export { isValidRegex } from "./validation/regex";
export { isNumberInput } from "./utils/isNumberInput";
export {
  formHasGroups,
  getLayoutFromGroups,
  orderGroups,
  sortByGroups,
  sortByLayout,
  sortGroup,
} from "./template";
export {
  createAnswerObject,
  createFallbackMappedAnswer,
  getAnswerAsString,
  getElementMap,
  mapAnswers,
  orderAnswersByTemplate,
} from "./responses";
export type {
  AnswerFormatter,
  MapAnswersParams,
  MappedAnswer,
  RawAnswers,
  ResponseFilenameMapping,
} from "./responses";
export { ValidationErrorCode } from "./validation/validationErrorTypes";
export type {
  ValidationError,
  AddressValidationError,
  AddressDisplayError,
  FieldValidationError,
  FieldValidationResult,
  ValidationErrors,
} from "./validation/validationErrorTypes";
export {
  isValidAddressSubFieldInvalid,
  getAddressSubFieldError,
} from "./validation/isValidAddress";
