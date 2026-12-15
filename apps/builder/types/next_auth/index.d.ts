import { Abilities } from "@lib/types";
import { RawRuleOf, MongoAbility } from "@casl/ability";
import "@gcforms/auth/types";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string | null;
      profile?: {
        givenName?: string;
        familyName?: string;
        preferredUsername?: string;
        emailVerified?: boolean;
      };
      accountUrl?: string;
      lastLoginTime?: Date;
      privileges: RawRuleOf<MongoAbility<Abilities>>[];
      acceptableUse: boolean;
      newlyRegistered?: boolean;
      deactivated?: boolean;
      hasSecurityQuestions: boolean;
      featureFlags?: string[];
    };
  }
}
