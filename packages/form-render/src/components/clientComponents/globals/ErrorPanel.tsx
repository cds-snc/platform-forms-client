"use client";
import React, { useRef, useState, useEffect, type JSX } from "react";
import { useTranslation } from "@i18n/client";

import { Session } from "next-auth";

import { LinkButton } from "@serverComponents/globals/Buttons/LinkButton";
import { BackArrowIcon } from "@serverComponents/icons";
import { useFocusIt } from "@lib/hooks/useFocusIt";
import { ga } from "@lib/client/clientHelpers";

export const ErrorPanel = ({
  title,
  children,
  headingTag: HeadingTag = "h2",
  supportLink = true,
}: {
  title?: string;
  children?: JSX.Element | string;
  headingTag?: "h1" | "h2";
  supportLink?: boolean;
}) => {
  const { t, i18n } = useTranslation("common");

  useEffect(() => {
    ga("client_error_page");
  });

  const headingRef = useRef(null);

  // default content
  const defaultTitle = t("errorPanel.defaultTitle");
  const defaultMessage = <p>{t("errorPanel.defaultMessage")}</p>;

  // links
  const homeHref = `https://articles.alpha.canada.ca/forms-formulaires/${
    String(i18n.language).toLowerCase() === "fr" ? "fr/" : ""
  }`;

  const homeText = t("errorPanel.cta.home");

  const supportHref = `/${i18n.language}/support`;

  useFocusIt({ elRef: headingRef });

  return (
    <div className="mx-4 flex h-full items-center justify-center">
      <div className="border-blue bg-gray-soft laptop:max-w-2xl rounded-2xl border-2 border-solid px-12 py-10">
        <HeadingTag className="!mb-4 border-none" ref={headingRef}>
          {title || defaultTitle}
        </HeadingTag>
        <div className="mb-10">{children || defaultMessage}</div>
        <div className="laptop:flex">
          <LinkButton.Primary href={homeHref} className="mr-3 mb-2">
            <span>
              <BackArrowIcon className="mr-2 inline-block self-stretch fill-white" />
              {homeText}
            </span>
          </LinkButton.Primary>
          {supportLink && (
            <LinkButton.Secondary href={supportHref} className="mb-2">
              {t("errorPanel.cta.support")}
            </LinkButton.Secondary>
          )}
        </div>
      </div>
    </div>
  );
};
