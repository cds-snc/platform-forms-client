import { serverTranslation } from "@i18n";
import { Metadata } from "next";
import { authorization } from "@lib/privileges";
import { authCheckAndThrow } from "@lib/actions";
import { LoggedOutTab, LoggedOutTabName } from "@serverComponents/form-builder/LoggedOutTab";
import { Language } from "@lib/types/form-builder-types";
import { cn } from "@lib/utils";
import { PublishCard } from "./components/PublishCard";
import { PublishInfo } from "./components/PublishInfo";
import { getTemplateVersionState } from "@lib/templates/queries/getTemplateVersionState";
import { redirect } from "next/navigation";
import { checkKeyExists } from "@lib/serviceAccount";
import { FormBuilderConfigProvider } from "@lib/hooks/useFormBuilderConfig";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const { t } = await serverTranslation("form-builder", { lang: locale });
  return {
    title: `${t("gcFormsPublish")} — ${t("gcForms")}`,
  };
}

export default async function Page(props: { params: Promise<{ id: string; locale: string }> }) {
  const params = await props.params;

  const { id, locale } = params;

  const { session } = await authCheckAndThrow().catch(() => ({
    session: null,
  }));

  if (!session) {
    return <LoggedOutTab tabName={LoggedOutTabName.PUBLISH} />;
  }

  const templateVersionState = await getTemplateVersionState(id);

  if (templateVersionState?.isPublished && !templateVersionState.currentDraftVersionId) {
    redirect(`/${locale}/form-builder/${id}/published`);
  }

  const userCanPublish = await authorization
    .canPublishForm(id)
    .then(() => true)
    .catch(() => false);

  const apiKeyId = process.env.APP_ENV === "test" ? undefined : await checkKeyExists(id);

  return (
    <FormBuilderConfigProvider formBuilderConfig={{ apiKeyId: apiKeyId || false }}>
      <div className="mr-6">
        <div
          className={cn(
            "grid gap-4",
            userCanPublish ? "tablet:grid-cols-2 laptop:grid-cols-3 grid-cols-1" : "grid-cols-1"
          )}
        >
          <div className={cn(userCanPublish && "tablet:col-span-1 laptop:col-span-2")}>
            <PublishCard id={id} locale={locale as Language} />
          </div>
          {userCanPublish && (
            <div>
              <PublishInfo
                locale={locale as Language}
                isPublished={templateVersionState?.isPublished || false}
              />
            </div>
          )}
        </div>
      </div>
    </FormBuilderConfigProvider>
  );
}
