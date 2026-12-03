"use client";
import React from "react";
import { useTranslation } from "@i18n/client";
import {
  NavEditIcon,
  NavPreviewIcon,
  NavPublishIcon,
  NavSettingsIcon,
  NavResponsesIcon,
} from "@serverComponents/icons";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { LeftNav } from "@clientComponents/globals/Buttons/LeftNav";
import { useSelectedLayoutSegment } from "next/navigation";

const linkHelper = ({
  route,
  segment,
  id,
  language,
  query,
}: {
  route: string;
  segment: string | null;
  id?: string;
  language: string;
  query?: string;
}) => {
  return {
    href: `/${language}/form-builder${id ? `/${id}` : ""}/${route}${query ? `?${query}` : ""}`,
    isActive: segment ? route.includes(segment) : false,
  };
};

export const LeftNavigation = ({ id }: { id: string }) => {
  const {
    t,
    i18n: { language },
  } = useTranslation("form-builder");
  const {
    isPublished,
    id: storeId,
    currentDraftVersionId,
    translationLanguagePriority,
  } = useTemplateStore((s) => ({
    isPublished: s.isPublished,
    id: s.id,
    currentDraftVersionId: s.currentDraftVersionId,
    translationLanguagePriority: s.translationLanguagePriority,
  }));
  const formId = storeId && storeId !== id ? storeId : id;

  const segment = useSelectedLayoutSegment();

  return (
    <nav aria-label={t("navLabelFormBuilder")}>
      <ul className="m-0 list-none p-0">
        {(!isPublished || currentDraftVersionId) && (
          <li>
            <LeftNav
              testid="edit"
              {...linkHelper({ route: "edit", id: formId, segment, language })}
              title={t("edit")}
            >
              <NavEditIcon />
            </LeftNav>
          </li>
        )}
        <li>
          <LeftNav
            testid="preview"
            {...linkHelper({
              route: "preview-full",
              id: formId,
              segment,
              language,
              query: `previewLanguage=${translationLanguagePriority}`,
            })}
            title={t("test")}
          >
            <NavPreviewIcon />
          </LeftNav>
        </li>
        <li>
          <LeftNav
            testid="settings"
            {...linkHelper({
              route: isPublished ? "settings/manage" : "settings",
              id: formId,
              segment,
              language,
            })}
            title={t("pageSettings")}
          >
            <NavSettingsIcon />
          </LeftNav>
        </li>
        {(!isPublished || currentDraftVersionId) && (
          <li>
            <LeftNav
              testid="publish"
              {...linkHelper({ route: "publish", id: formId, segment, language })}
              title={t("publish")}
            >
              <NavPublishIcon />
            </LeftNav>
          </li>
        )}
        <li>
          <LeftNav
            testid="responses"
            {...linkHelper({ route: "responses", id: formId, segment, language })}
            title={t("responsesNavLabel")}
          >
            <NavResponsesIcon />
          </LeftNav>
        </li>
      </ul>
    </nav>
  );
};
