"use client";
import { useId } from "react";
import { useTranslation } from "@i18n/client";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { ConditionalIcon } from "@serverComponents/icons/ConditionalIcon";
import { getElementsUsingChoiceId } from "@gcforms/core";
import { FormElement } from "@lib/types";
import { useRefsContext } from "@formBuilder/[id]/edit/components/RefsContext";
import { Button } from "@clientComponents/globals";
import { LocalizedElementProperties, LocalizedFormProperties } from "@lib/types/form-builder-types";
import { useCustomEvent, EventKeys } from "@lib/hooks/useCustomEvent";
import { useGroupStore } from "@lib/groups/useGroupStore";
import { findParentGroup } from "@lib/groups/utils/findParentGroup";
import { Tooltip } from "@formBuilder/components/shared/Tooltip";
import Markdown from "markdown-to-jsx/react";

export const ConditionalIndicatorOption = ({
  itemId,
  id,
  elements,
  isFocused,
}: {
  itemId: number;
  id: string;
  elements: FormElement[];
  isFocused: boolean;
}) => {
  const { t } = useTranslation("form-builder");
  const { Event } = useCustomEvent();

  const { setId, getTreeData } = useGroupStore((s) => {
    return {
      getTreeData: s.getTreeData,
      setId: s.setId,
    };
  });

  const questions = getElementsUsingChoiceId({
    formElements: elements,
    choiceId: id,
  });
  const rulesTitleId = `rules-title-${useId()}`;

  const { refs } = useRefsContext();

  const { localizeField, translationLanguagePriority } = useTemplateStore((s) => ({
    localizeField: s.localizeField,
    translationLanguagePriority: s.translationLanguagePriority,
  }));

  const language = translationLanguagePriority;

  const titleKey = localizeField(LocalizedFormProperties.TITLE, language);
  const descriptionKey = localizeField(LocalizedElementProperties.DESCRIPTION, language);

  if (!questions.length) {
    return (
      <div className="mt-2 ml-2">
        {isFocused && (
          <div>
            <ConditionalIcon className="mr-2 inline-block" />
            <Button
              theme="link"
              className="cursor-pointer text-left underline"
              id={rulesTitleId}
              onClick={(event) => {
                Event.fire(EventKeys.openRulesDialog, {
                  mode: "add",
                  itemId: itemId,
                  optionId: id,
                  trigger: event.currentTarget,
                });
              }}
            >
              {t("addConditionalRules.addCustomRules")}
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-2 ml-2">
      <div className="flex">
        <ConditionalIcon className="mr-2 inline-block" />
        <span id={rulesTitleId}>{t("addConditionalRules.show")}</span>
      </div>
      <ul className="list-none pl-4" aria-labelledby={rulesTitleId}>
        {questions.map(({ elementId }, index) => {
          const element = elements.find((element) => element.id === Number(elementId));
          const parentGroup = findParentGroup(getTreeData(), elementId);

          let text = element?.properties?.[titleKey] || "";
          if (element?.type === "richText") {
            text = t("pageText", { ns: "form-builder" });
          }
          return (
            <li key={`${elementId}-${index}`} className="py-1 pl-4">
              {(() => {
                const goToElement = () => {
                  const id = Number(elementId);

                  setId(parentGroup?.index.toString() || "start");

                  setTimeout(() => {
                    if (!refs || !refs.current) {
                      return;
                    }

                    refs.current[id] && refs.current[id].focus();
                  }, 100);
                };

                if (element?.properties?.[descriptionKey]) {
                  return (
                    <>
                      <Tooltip.CustomTrigger
                        side="right"
                        tooltipClassName="max-w-xl"
                        trigger={
                          <Button theme="link" className="text-left" onClick={goToElement}>
                            {text}
                          </Button>
                        }
                      >
                        <Markdown>{element?.properties?.[descriptionKey] || ""}</Markdown>
                      </Tooltip.CustomTrigger>
                      {" • "}
                    </>
                  );
                }

                return (
                  <>
                    <Button theme="link" className="text-left" onClick={goToElement}>
                      {text}
                    </Button>
                    {" • "}
                  </>
                );
              })()}

              <Button
                theme="link"
                className="text-left"
                onClick={(event) => {
                  Event.fire(EventKeys.openRulesDialog, {
                    mode: "edit",
                    itemId: itemId,
                    optionId: id,
                    targetElementId: elementId,
                    trigger: event.currentTarget,
                  });
                }}
              >
                {t("addConditionalRules.editCustomRules")}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
