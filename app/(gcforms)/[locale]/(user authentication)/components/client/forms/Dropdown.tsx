import React from "react";
import { cn } from "@lib/utils";
import { useTranslation } from "@i18n/client";
import { ErrorMessage } from "@gcforms/form-components";
import { InputFieldProps } from "@lib/types";

interface DropdownProps extends InputFieldProps {
  children?: React.ReactElement;
  choices?: string[];
  validationError?: string;
  onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
}

interface DropdownOptionProps {
  id: string;
  name: string;
  value: string;
}

const DropdownOption = (props: DropdownOptionProps): React.ReactElement => {
  return (
    <option id={props.id} value={props.value}>
      {props.name}
    </option>
  );
};

export const Dropdown = (props: DropdownProps): React.ReactElement => {
  const {
    children,
    id,
    name,
    className,
    choices = [],
    required,
    ariaDescribedBy,
    validationError,
    onChange,
    lang,
  } = props;
  const { t } = useTranslation("common", { lng: lang });
  const classes = cn("gc-dropdown", className);

  const initialDropdownOption = <option value="">{t("dropdown-initial-option-text")}</option>;

  const options = choices.map((choice, i) => {
    const innerId = `${id}.${i}`;
    return <DropdownOption id={innerId} key={`key-${innerId}`} value={choice} name={choice} />;
  });

  return (
    <>
      {validationError && <ErrorMessage role="alert">{validationError}</ErrorMessage>}

      <select
        data-testid="dropdown"
        className={classes}
        id={id}
        {...(name && { name })}
        required={required}
        aria-describedby={ariaDescribedBy}
        onChange={onChange}
      >
        {children ? (
          children
        ) : (
          <>
            {initialDropdownOption}
            {options}
          </>
        )}
      </select>
    </>
  );
};
