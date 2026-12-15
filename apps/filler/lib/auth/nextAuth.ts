import { createAuthentication, JWT, Session } from "@gcforms/auth";

import { logMessage } from "../logger";

import { getPrivilegeRulesForUser } from "@lib/privileges";
import { getUserFeatureFlags } from "@lib/userFeatureFlags";

import { filterZitadelUrl } from "@lib/utils/filterZitadelUrl";
import { isProductionOrigin } from "@lib/origin";

const isProd = isProductionOrigin(
  process.env.HOST_URL || process.env.NEXTAUTH_URL,
);

const authentication = createAuthentication({
  issuer: isProd
    ? "https://session.canada.ca"
    : filterZitadelUrl(process.env.NEXT_PUBLIC_ZITADEL_URL),
  logMessage,
  // Resolve application services when called; they also depend on this auth instance.

  async session({ session, token }: { session: Session; token: JWT }) {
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
        token.provider === "gcForms"
          ? true
          : (token.hasSecurityQuestions ?? false),
      profile: token.profile,
    } as Session["user"] & {

    };
    return session;
  },
} as Parameters<typeof createAuthentication>[0]);

export const GET: ReturnType<typeof createAuthentication>["GET"] = authentication.GET;
export const auth: ReturnType<typeof createAuthentication>["auth"] = authentication.auth;
