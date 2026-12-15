import { BackButtonGroup as PackageBackButtonGroup } from "@gcforms/form-components";
import { useGCFormsContext } from "@lib/hooks/useGCFormContext";
import { Language } from "@lib/types/form-builder-types";
import { BackArrowIcon24x24 } from "@serverComponents/icons";
import { useTranslation } from "@i18n/client";

export const BackButtonGroup = ({
  language,
  onClick,
  saveAndResumeEnabled,
}: {
  language: Language;
  onClick?: () => void;
  saveAndResumeEnabled?: boolean;
}) => {
  const context = useGCFormsContext();
  const { t } = useTranslation("form-builder");

  return (
    <PackageBackButtonGroup
      language={language}
      navigation={{
        formRecord: context.formRecord,
        groups: context.groups ?? {},
        currentGroup: context.currentGroup,
        setGroup: context.setGroup,
        getPreviousGroup: context.getPreviousGroup,
        handleNextAction: context.handleNextAction,
        hasNextAction: (groupId) => Boolean(context.hasNextAction(groupId)),
        isOffBoard: context.isOffBoardSection,
      }}
      onNavigate={onClick}
      icon={
        saveAndResumeEnabled ? (
          <BackArrowIcon24x24 className="group-focus:fill-white group-active:fill-white" />
        ) : undefined
      }
    >
      {saveAndResumeEnabled ? (
        <span className="laptop:block hidden">{t("goBack", { lng: language })}</span>
      ) : (
        t("goBack", { lng: language })
      )}
    </PackageBackButtonGroup>
  );
};
