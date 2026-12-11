import { authCheckAndThrow } from "@lib/actions";
import { FormBuilderLeftNav } from "./components/FormBuilderLeftNav";
import { ToastContainer } from "@formBuilder/components/shared/Toast";
import { Footer } from "@serverComponents/globals/Footer";
import { Header } from "@clientComponents/globals/Header/Header";
import { SkipLink } from "@serverComponents/globals/SkipLink";
import { AccessControlError } from "@lib/auth/errors";
import { getTemplateWithAssignedUsers } from "@lib/templates/queries/getTemplateWithAssignedUsers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { serverTranslation } from "@i18n";
import { FormBuilderShellSkeleton } from "./components/FormBuilderShellSkeleton";
import { notFound } from "next/navigation";
import { SaveTemplateProvider } from "@lib/hooks/form-builder/useTemplateContext";
import { RefStoreProvider } from "@lib/hooks/form-builder/useRefStore";
import { FormBuilderWorkspace } from "@formBuilder/components/shared/FormBuilderWorkspace";
import { GroupStoreProvider } from "@lib/groups/useGroupStore";
import { TemplateStoreProvider } from "@lib/store/useTemplateStore";
import { Language } from "@lib/types/form-builder-types";
import { FormRecord } from "@lib/types";
import { logMessage } from "@lib/logger";
import { authorization } from "@lib/privileges";
import { checkKeyExists } from "@lib/serviceAccount";
import { getAppSetting } from "@lib/appSettings";
import { normalizeEditLockRedirectIdleMs } from "@lib/utils/form-builder/editLockRedirectIdleMs";
import { shouldEnforceTemplateEditLockWithVerifiedUserCount } from "@lib/editLocks";
import {
  FormBuilderConfigProvider,
  FormBuilderConfig,
  formBuilderConfigDefault,
} from "@lib/hooks/useFormBuilderConfig";
import { EditLockClient } from "@formBuilder/components/shared/edit-lock/EditLockClient";
import { EditLockProvider } from "@formBuilder/components/shared/edit-lock/EditLockContext";
import { AccountMenu } from "@formBuilder/components/shared/account-menu/AccountMenu";
import { ManageFormAccessDialogContainer } from "./components/dialogs/ManageFormAccessDialog";
import { CreateDraftConfirmDialog } from "./components/dialogs/CreateDraftConfirmDialog/CreateDraftConfirmDialog";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function Layout(props: {
  children: React.ReactNode;
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await props.params;

  const { session } = await authCheckAndThrow().catch(() => ({
    session: null,
    ability: null,
  }));

  if (id === "0000") {
    notFound();
  }

  if (!session) {
    redirect(`/${locale}/auth/login`);
  }

  const { t } = await serverTranslation("form-builder", { lang: locale });
  const { t: tCommon } = await serverTranslation("common", { lang: locale });
  const leftNav = <FormBuilderLeftNav id={id} />;

  return (
    <Suspense
      fallback={
        <FormBuilderShellSkeleton
          loadingText={t("loading")}
          logoTitle={tCommon("title")}
          locale={locale}
          leftNav={leftNav}
        />
      }
    >
      <FormBuilderProviders locale={locale} id={id} session={session} leftNav={leftNav}>
        {props.children}
      </FormBuilderProviders>
    </Suspense>
  );
}

async function FormBuilderProviders({
  children,
  locale,
  id,
  session,
  leftNav,
}: {
  children: React.ReactNode;
  leftNav: React.ReactNode;
  locale: string;
  id: string;
  session: NonNullable<Awaited<ReturnType<typeof authCheckAndThrow>>["session"]>;
}) {
  let initialForm: FormRecord | null = null;

  const formID = id || null;

  const shareUsesManageAccess = true;
  const publishFormsEnabled = session
    ? await authorization.hasPublishFormsPrivilege().catch(() => false)
    : false;
  const ownerIdleTimeoutMs = normalizeEditLockRedirectIdleMs(
    await getAppSetting("editLockRedirectIdleMs")
  );

  if (session && formID) {
    const templateWithUsers = await getTemplateWithAssignedUsers(formID).catch((e) => {
      if (e instanceof AccessControlError) {
        redirect(`/${locale}/admin/unauthorized`);
      }
      logMessage.warn(`Error fetching Form Record for form-builder/[id] Layout: ${e.message}`);
      return null;
    });

    initialForm = templateWithUsers?.formRecord ?? null;

    if (initialForm === null) {
      redirect(`/${locale}/404`);
    }
  }

  const enforceEditLockFlag =
    initialForm !== null && formID !== null
      ? await shouldEnforceTemplateEditLockWithVerifiedUserCount(formID, session?.user.id)
      : false;

  let apiKeyId: string | undefined = undefined;

  try {
    // No need to fetch in test, it will always not exist
    if (formID) {
      apiKeyId = process.env.APP_ENV === "test" ? undefined : await checkKeyExists(formID);
    }
  } catch (e) {
    // no-op
  }

  const formBuilderConfig: FormBuilderConfig = {
    ...formBuilderConfigDefault,
    ...{ apiKeyId: apiKeyId || false },
  };

  return (
    <FormBuilderConfigProvider formBuilderConfig={formBuilderConfig}>
      <TemplateStoreProvider {...{ ...initialForm, locale }}>
        <SaveTemplateProvider>
          <RefStoreProvider>
            <EditLockProvider
              formId={id}
              lockedEditingEnabled={enforceEditLockFlag}
              ownerIdleTimeoutMs={ownerIdleTimeoutMs}
            >
              <GroupStoreProvider>
                <ManageFormAccessDialogContainer formId={id} />

                <div className="h-full">
                  <div className="flex min-h-screen flex-col">
                    <SkipLink />
                    <Header
                      context="formBuilder"
                      className="mb-0"
                      shareUsesManageAccess={shareUsesManageAccess}
                      skipLink={false}
                    />
                    <div className="bg-gray-soft flex shrink-0 grow basis-auto flex-col">
                      <ToastContainer containerId="default" />
                      <ToastContainer
                        limit={1}
                        containerId="wide"
                        autoClose={10000}
                        ariaLabel="Notifications: Alt+T"
                        width="600px"
                      />
                      <ToastContainer
                        containerId="error-persistent"
                        autoClose={false}
                        ariaLabel="Error notifications"
                        width="600px"
                      />
                      <div className="flex grow flex-row gap-7">
                        <div id="left-nav" className="z-10">
                          <div className={"sticky top-0 flex h-full min-h-0 flex-col"}>
                            <div className="min-h-0 flex-1 overflow-y-auto">{leftNav}</div>
                            {session && (
                              <AccountMenu
                                locale={locale}
                                testId="account-menu-trigger"
                                publishingEnabled={publishFormsEnabled}
                              />
                            )}
                          </div>
                        </div>
                        <EditLockClient formId={id}>
                          <FormBuilderWorkspace id={id} lang={locale as Language}>
                            {children}
                          </FormBuilderWorkspace>
                        </EditLockClient>
                      </div>
                    </div>
                    <Footer displayFormBuilderFooter className="mt-0 lg:mt-0" />
                  </div>
                </div>
                <CreateDraftConfirmDialog />
              </GroupStoreProvider>
            </EditLockProvider>
          </RefStoreProvider>
        </SaveTemplateProvider>
      </TemplateStoreProvider>
    </FormBuilderConfigProvider>
  );
}
