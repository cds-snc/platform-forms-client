import { serverTranslation } from "@i18n";
import { Metadata } from "next";
import {
  PasswordResetExpiredLink,
  PasswordResetInvalidLink,
  getPasswordResetAuthenticatedUserEmailAddress,
} from "@gcforms/auth/passwordReset";
import { retrieveUserSecurityQuestions } from "@gcforms/auth/securityQuestions";
import { redirect } from "next/navigation";
import { CheckEmail, CannotReset, ExpiredLink, InvalidLink } from "./components/server";
import { InitiateResetForm, QuestionChallengeForm } from "./components/client";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const { t } = await serverTranslation("reset-password", { lang: locale });
  return {
    title: t("resetPassword.title"),
  };
}

export default async function Page(props: {
  params: Promise<{ locale: string; token?: string[] }>;
}) {
  const params = await props.params;

  const { locale, token } = params;

  if (token && token[0]) {
    try {
      const email = await getPasswordResetAuthenticatedUserEmailAddress(token[0]);

      const userSecurityQuestions = await retrieveUserSecurityQuestions({ email });

      if (userSecurityQuestions.length === 0) {
        // eslint-disable-next-line react-hooks/error-boundaries
        return <CannotReset {...{ locale }} />;
      }

      // eslint-disable-next-line react-hooks/error-boundaries
      return <QuestionChallengeForm email={email} userSecurityQuestions={userSecurityQuestions} />;
    } catch (e) {
      if (e instanceof PasswordResetExpiredLink) {
        return <ExpiredLink {...{ locale }} />;
      }

      if (e instanceof PasswordResetInvalidLink) {
        return <InvalidLink {...{ locale }} />;
      }

      redirect(`/$locale/auth/login`);
    }
  } else {
    return (
      <div id="auth-panel">
        <InitiateResetForm
          confirmationPage={<CheckEmail locale={locale} />}
          errorPage={<CannotReset locale={locale} />}
        />
      </div>
    );
  }
}
