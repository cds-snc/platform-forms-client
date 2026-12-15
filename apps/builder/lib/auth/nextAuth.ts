import { createAuthentication } from "@gcforms/auth/nextAuth";
import { validate2FAVerificationCode } from "./cognito";
import { logMessage } from "@lib/logger";
import { getOrCreateUser } from "@lib/users";
import { getPrivilegeRulesForUser } from "@lib/privileges";
import { getUserFeatureFlags } from "@lib/userFeatureFlags";
import { AuditLogDetails, logEvent } from "@lib/auditLogs";
import { activeStatusCheck, activeStatusUpdate } from "@lib/cache/userActiveStatus";
import { checkOne } from "@lib/cache/flags";
import { filterZitadelUrl } from "@lib/utils/filterZitadelUrl";
import { isProductionOrigin } from "@lib/origin";

const isProd = isProductionOrigin(process.env.HOST_URL || process.env.NEXTAUTH_URL);

export const { GET, POST, auth, signIn, signOut } = createAuthentication({
  issuer: isProd
    ? "https://session.canada.ca"
    : filterZitadelUrl(process.env.NEXT_PUBLIC_ZITADEL_URL),
  logMessage,
  // Resolve application services when called; they also depend on this auth instance.
  validate2FAVerificationCode: (...args) => validate2FAVerificationCode(...args),
  getOrCreateUser: (token) => getOrCreateUser(token),
  activeStatusCheck: (userId) => activeStatusCheck(userId),
  activeStatusUpdate: (userId, active) => activeStatusUpdate(userId, active),
  isSSOEnabled: () => checkOne("zitadelLogin"),
  onSignIn(userId, providerUserId) {
    logEvent(
      userId,
      { type: "User", id: userId },
      "UserSignIn",
      AuditLogDetails.CognitoUserIdentifier,
      { userId: providerUserId }
    );
  },
  onSignOut(userId) {
    logEvent(userId, { type: "User", id: userId }, "UserSignOut");
  },
  async session({ session, token }) {
    session.user = {
      id: token.userId ?? "",
      lastLoginTime: token.lastLoginTime,
      acceptableUse: token.acceptableUse ?? false,
      name: token.name ?? null,
      email: token.email,
      accountUrl: token.provider === "gcForms" ? token.accountUrl : undefined,
      privileges: await getPrivilegeRulesForUser(token.userId as string),
      ...(token.provider !== "gcForms" &&
        token.newlyRegistered && { newlyRegistered: token.newlyRegistered }),
      ...(token.deactivated && { deactivated: token.deactivated }),
      featureFlags: await getUserFeatureFlags(token.userId as string),
      hasSecurityQuestions:
        token.provider === "gcForms" ? true : (token.hasSecurityQuestions ?? false),
      profile: token.profile,
    };
    return session;
  },
});
