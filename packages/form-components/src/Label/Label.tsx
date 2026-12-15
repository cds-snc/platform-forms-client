"use client";
import React from "react";
import { cn } from "../utils";
import { useTranslation } from "../i18n";
import { ValidationProperties } from "../types";

interface LabelProps {
  children: React.ReactNode;
  htmlFor?: string;
  id?: string;
  className?: string;
  error?: boolean;
  hint?: React.ReactNode;
  srOnly?: boolean;
  required?: boolean;
  validation?: ValidationProperties;
  group?: boolean;
  includeRequiredInAccessibleName?: boolean;
  lang?: string;
}

export const Label = (props: LabelProps): React.ReactElement => {
  const {
    children,
    htmlFor,
    className,
    error,
    hint,
    srOnly,
    required,
    validation,
    id,
    group,
    includeRequiredInAccessibleName = true,
    lang,
  } = props;

  const classes = cn(
    {
      "gcds-label": !srOnly,
      "gc-sr-only": srOnly,
      "gcds-label--error": error,
    },
    className
  );

  const { t } = useTranslation("common", { lng: lang === "fr" ? "fr" : "en" });

  const childrenElements = (
    <>
      {children}
      {required && (
        <span className="label--required" data-testid="required" aria-hidden>
          {" "}
          ({validation?.all ? t("all-required") : t("required")})
        </span>
      )}
      {group && required && includeRequiredInAccessibleName && (
        <i className="visually-hidden">
          {validation?.all ? t("all-required") : t("required-field")}
        </i>
      )}
      {hint && <span className="gc-hint">{hint}</span>}
    </>
  );

  return group ? (
    <legend data-testid="label" className={classes} id={id}>
      {childrenElements}
    </legend>
  ) : (
    <label data-testid="label" className={classes} htmlFor={htmlFor} id={id}>
      {childrenElements}
    </label>
  );
};
