import { useTranslation } from "@root/i18n/client";

export const ErrorRetreivingSubmissions = () => {
  const { t } = useTranslation("response-api");
  return (
    <div className="w-full">
      <h3 className="!mb-0 pb-0 text-xl font-semibold">
        {t("toasts.errorRetreivingSubmissions.title")}
      </h3>
      <p className="mb-2 text-black">{t("toasts.errorRetreivingSubmissions.message")}</p>
    </div>
  );
};
