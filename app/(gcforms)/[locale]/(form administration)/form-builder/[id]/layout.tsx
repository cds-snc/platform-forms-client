import { authCheckAndThrow } from "@lib/actions";
import { LeftNavigation } from "./components/LeftNavigation";
import { ToastContainer } from "@formBuilder/components/shared/Toast";
import { Footer } from "@serverComponents/globals/Footer";
import { Header } from "@clientComponents/globals/Header/Header";
import { SkipLink } from "@serverComponents/globals/SkipLink";
import { AccessControlError } from "@lib/auth/errors";
import { getTemplateWithAssignedUsers } from "@lib/templates/queries/getTemplateWithAssignedUsers";
import { redirect } from "next/navigation";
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
import { Suspense } from "react";
import { io } from "next/cache";
import { serverTranslation } from "@i18n";
import { FormBuilderShellSkeleton } from "./components/FormBuilderShellSkeleton";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function Layout(props: {
  children: React.ReactNode;
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale } = await props.params;
  const [{ t }, { t: tCommon }] = await Promise.all([
    serverTranslation("form-builder", { lang: locale }),
    serverTranslation("common", { lang: locale }),
  ]);

  return (
    <Suspense
      fallback={
        <FormBuilderShellSkeleton
          loadingText={t("loading")}
          logoTitle={tCommon("title")}
          locale={locale}
        />
      }
    >
      <FormBuilderProviders {...props} />
    </Suspense>
  );
}

async function FormBuilderProviders(props: {
  children: React.ReactNode;
  params: Promise<{ locale: string; id: string }>;
}) {
  await io();
  const params = await props.params;

  const { locale, id } = params;

  const { children } = props;

  let initialForm: FormRecord | null = null;

  const { session } = await authCheckAndThrow().catch(() => ({
    session: null,
    ability: null,
  }));

  // User is not authenticated and is trying to access a form that is not the default form (0000)
  if (!session && id !== "0000") {
    redirect(`/${locale}/auth/login`);
  }

  const formID = id || null;

  const shareUsesManageAccess = formID !== "0000";
  const publishFormsEnabled = session
    ? await authorization.hasPublishFormsPrivilege().catch(() => false)
    : false;
  const ownerIdleTimeoutMs = normalizeEditLockRedirectIdleMs(
    await getAppSetting("editLockRedirectIdleMs")
  );

  if (session && formID && formID !== "0000") {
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
      apiKeyId =
        process.env.APP_ENV === "test" || formID === "0000"
          ? undefined
          : await checkKeyExists(formID);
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
                            <div className="min-h-0 flex-1 overflow-y-auto">
                              <LeftNavigation id={id} />
                            </div>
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
