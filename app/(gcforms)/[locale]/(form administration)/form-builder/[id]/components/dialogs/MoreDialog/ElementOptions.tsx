"use client";

import { useTranslation } from "@i18n/client";
import { FormElement } from "@lib/types";
import { InfoDetails } from "@formBuilder/components/shared/InfoDetails";
import { AddressCompleteOptions } from "./AddressCompleteOptions";
import { FormattedDateOptions } from "./FormattedDateOptions";
import { RequiredOptions } from "./RequiredOptions";
import { ComboboxStrictValue } from "./ComboBoxStrictValue";
import { SortOptions } from "./SortOptions";
import { DynamicRowOptions } from "./DynamicRowOptions";
import { TextFieldOptions } from "./TextFieldOptions";
import { CharacterLimitOptions } from "./CharacterLimitOptions";
import { QuestionTagOptions } from "./QuestionTagOptions";
import { QuestionIdOptions } from "./QuestionIdOptions";
import { FileTypeOptions } from "./FileTypeOptions";
import { NumberFieldOptions } from "./NumberFieldOptions";
import { CustomRegexOptions } from "./CustomRegexOptions";

export const ElementOptions = ({
  item,
  setItem,
  setIsQuestionIdValid,
  setIsCustomRegexValid,
  setIsNumberFieldOptionsValid,
}: {
  item: FormElement;
  setItem: (item: FormElement) => void;
  setIsQuestionIdValid: (isValid: boolean) => void;
  setIsCustomRegexValid: (isValid: boolean) => void;
  setIsNumberFieldOptionsValid: (isValid: boolean) => void;
}) => {
  const { t } = useTranslation("form-builder");

  return (
    <>
      <RequiredOptions item={item} setItem={setItem} />
      <AddressCompleteOptions item={item} setItem={setItem} />
      <FormattedDateOptions item={item} setItem={setItem} />
      <ComboboxStrictValue item={item} setItem={setItem} />
      <NumberFieldOptions item={item} setItem={setItem} setIsValid={setIsNumberFieldOptionsValid} />
      <DynamicRowOptions item={item} setItem={setItem} />
      <TextFieldOptions item={item} setItem={setItem} />
      <CharacterLimitOptions item={item} setItem={setItem} />
      <SortOptions item={item} setItem={setItem} />
      <FileTypeOptions item={item} setItem={setItem} />
      <CustomRegexOptions setIsValid={setIsCustomRegexValid} item={item} setItem={setItem} />

      {item.type !== "dynamicRow" && (
        <InfoDetails
          summary={t("moreDialog.apiOptionsSection.title")}
          className="text-base font-semibold"
        >
          <p className="mt-6">{t("moreDialog.apiOptionsSection.description")}</p>
          <QuestionIdOptions setIsValid={setIsQuestionIdValid} item={item} setItem={setItem} />
          <QuestionTagOptions item={item} setItem={setItem} />
        </InfoDetails>
      )}
    </>
  );
};
