import { serverTranslation } from "@i18n";
import { Metadata } from "next";
import {
  retrievePoolOfSecurityQuestions,
  retrieveUserSecurityQuestions,
} from "@gcforms/auth/securityQuestions";
import { Profile } from "./components/server/Profile";
import { authCheckAndRedirect } from "@lib/actions";
import { authorization } from "@lib/privileges";
import { redirect } from "next/navigation";
import { checkOne } from "@lib/cache/flags";
import { FeatureFlags } from "@lib/cache/types";
import { GC_PLATFORM_LOGIN_HINT_COOKIE, GC_PLATFORM_LOGIN_HINT_VALUE } from "@root/constants";
import { cookies } from "next/headers";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const { t } = await serverTranslation("profile", { lang: locale });
  return {
    title: t("title"),
  };
}

export default async function Page(props: { params: Promise<{ locale: string }> }) {
  const params = await props.params;

  const { locale } = params;

  const { session, ability } = await authCheckAndRedirect();
  const isZitadelLoginEnabled =
    (await checkOne(FeatureFlags.zitadelLogin)) &&
    (await cookies()).get(GC_PLATFORM_LOGIN_HINT_COOKIE)?.value === GC_PLATFORM_LOGIN_HINT_VALUE;

  if (isZitadelLoginEnabled || session.user.accountUrl) {
    redirect(`/${locale}/forms`);
  }

  const userCanPublish = await authorization.hasPublishFormsPrivilege();
  const [userQuestions, allQuestions] = await Promise.all([
    retrieveUserSecurityQuestions({ userId: ability.user.id }),
    retrievePoolOfSecurityQuestions(),
  ]);

  return (
    <Profile
      locale={locale}
      email={session.user.email}
      {...{ publishingStatus: userCanPublish, userQuestions, allQuestions }}
    />
  );
}
