"use client";

import { flushSync } from "react-dom";
import Link from "next/link";
import { Button } from "@clientComponents/globals";
import { useTranslation } from "@i18n/client";
import { WarningIcon } from "@serverComponents/icons";
import { useTemplateMigrationProblems } from "@lib/store/hooks/useTemplateMigrationProblems";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { useMigrationProblemFeedback } from "@lib/store/hooks/useMigrationProblemFeedback";
import { InfoDetails } from "@formBuilder/components/shared/InfoDetails";
import {
  getDuplicateChoiceIndexes,
  getNextActionGroupId,
  getLocalizedLabel,
  getProblemElement,
  isDuplicateChoicesProblem,
  isNextActionProblem,
} from "@lib/templates/schemaVersioning/migrationProblemHelpers";
import { describeTemplateProblem } from "./describeTemplateProblem";
import { useGroupStore } from "@lib/groups/useGroupStore";
import { useRefsContext } from "./RefsContext";
import { useTemplateValidationProblems } from "@lib/store/hooks/useTemplateValidationProblems";
import { type TemplateValidationProblem } from "@lib/utils/form-builder/validate";
import { useTemplateContext } from "@lib/hooks/form-builder/useTemplateContext";
import { getSchemaFromState } from "@lib/utils/form-builder";
import Markdown from "markdown-to-jsx/react";
import {
  createTemplateValidationDiagnostics,
  downloadTemplateValidationDiagnostics,
} from "@lib/utils/form-builder/templateValidationDiagnostics";

const TemplateProblemList = ({ problems }: { problems: TemplateValidationProblem[] }) => {
  const { t, i18n } = useTranslation("form-builder");
  const { id, elements, groups, translationLanguagePriority, setTranslationLanguagePriority } =
    useTemplateStore((state) => ({
      id: state.id,
      elements: state.form.elements,
      groups: state.form.groups,
      translationLanguagePriority: state.translationLanguagePriority,
      setTranslationLanguagePriority: state.setTranslationLanguagePriority,
    }));
  const { setId, findParentGroup } = useGroupStore((state) => ({
    setId: state.setId,
    findParentGroup: state.findParentGroup,
  }));
  const { refs } = useRefsContext();

  return (
    <ol className="mt-4 list-decimal space-y-5 pl-6">
      {problems.map((problem) => {
        const element = getProblemElement(elements, problem.path);
        const parentElement = getProblemElement(
          elements,
          problem.path.split(".properties.subElements")[0]
        );
        const title =
          getLocalizedLabel(
            { en: element?.properties?.titleEn, fr: element?.properties?.titleFr },
            i18n.language
          ) || t("migrationProblems.untitled");
        const choices = element?.properties.choices;
        const otherLanguage = translationLanguagePriority === "en" ? "fr" : "en";
        const duplicateChoiceProblem = isDuplicateChoicesProblem(problem);
        const duplicateIndexesInCurrentLanguage = duplicateChoiceProblem
          ? getDuplicateChoiceIndexes(choices, translationLanguagePriority)
          : [];
        const duplicateIndexesInOtherLanguage = duplicateChoiceProblem
          ? getDuplicateChoiceIndexes(choices, otherLanguage)
          : [];
        const duplicateChoiceLanguage = duplicateIndexesInCurrentLanguage.length
          ? translationLanguagePriority
          : duplicateIndexesInOtherLanguage.length
            ? otherLanguage
            : undefined;
        const languageIndicator =
          duplicateChoiceLanguage && duplicateChoiceLanguage !== translationLanguagePriority
            ? t(duplicateChoiceLanguage === "en" ? "english" : "french")
            : undefined;
        const nextActionProblem = isNextActionProblem(problem);
        const nextActionGroupId = getNextActionGroupId(problem);
        const pageName = nextActionGroupId ? groups?.[nextActionGroupId]?.name : undefined;
        const branchingPath = `/${i18n.language}/form-builder/${id}/edit/logic`;
        return (
          <li key={`${problem.path}-${problem.name}-${problem.message}`}>
            {element && parentElement && (
              <Button
                className="text-left"
                theme="link"
                aria-label={languageIndicator ? `${title} (${languageIndicator})` : undefined}
                onClick={() => {
                  const parentGroup = findParentGroup(String(parentElement.id));
                  // Render the destination page before focusing its element.
                  flushSync(() => {
                    if (duplicateChoiceLanguage) {
                      setTranslationLanguagePriority(duplicateChoiceLanguage);
                    }
                    setId(parentGroup?.index.toString() || "start");
                  });
                  const panel =
                    document.querySelector<HTMLElement>(`[data-id="${element.id}"]`) ??
                    document.getElementById(`element-${element.id}`);

                  // We need to determine if the problem is related to duplicate choices and focus the appropriate input.
                  const duplicateChoiceIndex =
                    duplicateChoiceLanguage === translationLanguagePriority
                      ? duplicateIndexesInCurrentLanguage[0]
                      : duplicateIndexesInOtherLanguage[0];
                  const duplicateChoice =
                    duplicateChoiceIndex === undefined
                      ? undefined
                      : document.getElementById(
                          `option--${element.id}--${duplicateChoiceIndex + 1}`
                        );

                  const questionInput =
                    element.type === "richText"
                      ? panel?.querySelector<HTMLElement>("[id^='editor-']")
                      : refs?.current?.[element.id];
                  // Determine the final input to focus, prioritizing duplicate choice if it exists.
                  const input = duplicateChoice ?? questionInput;
                  input?.focus();
                  // Scroll the appropriate input into view, prioritizing duplicate choice if it exists.
                  (duplicateChoice ?? panel ?? input)?.scrollIntoView({ block: "center" });
                }}
              >
                <>
                  {title}
                  {languageIndicator && (
                    <span aria-hidden="true" className="ml-1 text-sm">
                      ({languageIndicator})
                    </span>
                  )}
                </>
              </Button>
            )}
            <p className="mb-1">
              {nextActionProblem && branchingPath ? (
                <Link className="text-indigo-700 underline hover:no-underline" href={branchingPath}>
                  {describeTemplateProblem(problem, element, t, { pageName })}
                </Link>
              ) : (
                describeTemplateProblem(problem, element, t)
              )}
            </p>
          </li>
        );
      })}
    </ol>
  );
};

const TemplateProblemsSummary = ({
  problems,
  variant,
  onDownloadDiagnostics,
}: {
  problems: TemplateValidationProblem[];
  variant: "validation" | "migration";
  onDownloadDiagnostics?: () => void;
}) => {
  const { t } = useTranslation("form-builder");
  const isValidation = variant === "validation";
  const translationKey = isValidation ? "validationProblems" : "migrationProblems";

  return (
    <div
      id={isValidation ? "template-validation-errors" : "problems"}
      role={isValidation ? "alert" : undefined}
      tabIndex={isValidation ? -1 : undefined}
      className="mb-5 flex max-w-[800px] gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3"
    >
      <WarningIcon aria-hidden="true" className="mt-0.5 size-6 shrink-0 fill-amber-700" />
      <div>
        <p className="mb-1 font-bold">{t(`${translationKey}.title`)}</p>
        <p className="mb-1">{t(`${translationKey}.notice`)}</p>
        <InfoDetails
          summary={t(`${translationKey}.show`)}
          expandedSummary={t(`${translationKey}.hide`)}
        >
          <TemplateProblemList problems={problems} />
        </InfoDetails>
        {isValidation && onDownloadDiagnostics && (
          <div className="mt-6">
            <div className="mb-2 text-sm">
              <Markdown
                options={{
                  forceBlock: true,
                  overrides: {
                    a: { props: { target: "_blank", rel: "noopener noreferrer" } },
                  },
                }}
              >
                {t("validationProblems.downloadDiagnosticsDescription")}
              </Markdown>
            </div>
            <Button theme="secondary" onClick={onDownloadDiagnostics}>
              {t("validationProblems.downloadDiagnostics")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export const TemplateValidationErrors = () => {
  const { showValidationErrors } = useTemplateContext();
  const problems = useTemplateValidationProblems();
  const migrationProblems = useTemplateMigrationProblems();
  const { formId, form } = useTemplateStore((state) => ({
    formId: state.getId(),
    form: state.form,
  }));
  useMigrationProblemFeedback([...migrationProblems, ...problems]);

  if (!showValidationErrors || problems.length === 0) return null;

  return (
    <TemplateProblemsSummary
      problems={problems}
      variant="validation"
      onDownloadDiagnostics={() => {
        const diagnostics = createTemplateValidationDiagnostics({
          formId,
          template: getSchemaFromState({ form }),
          problems,
        });
        downloadTemplateValidationDiagnostics(diagnostics);
      }}
    />
  );
};

export const MigrationProblemsNotice = () => {
  const problems = useTemplateMigrationProblems();

  if (problems.length === 0) return null;

  return <TemplateProblemsSummary problems={problems} variant="migration" />;
};
