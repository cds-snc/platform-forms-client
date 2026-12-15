import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockDeep, mockReset } from "vitest-mock-extended";
import type { PrismaClient } from "@gcforms/database";
import type { AuthenticationOptions } from "../src/nextAuth";
import type { JWT } from "../src/types";
import type { CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";

vi.mock("@gcforms/database", () => ({
  prisma: mockDeep<PrismaClient>(),
  prismaErrors: (error: unknown) => {
    throw error;
  },
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
}));
vi.mock("next-auth", () => ({
  default: vi.fn(),
  CredentialsSignin: class extends Error {},
}));

import { prisma } from "@gcforms/database";
import { createAuthConfig } from "../src/nextAuth";
import { createVerificationCodeSender } from "../src/2fa";
import { create2FALockout } from "../src/2faLockout";
import { createSecurityQuestionService } from "../src/securityQuestions";
import {
  createCognitoAuthentication,
  getPasswordResetAuthenticatedUserEmailAddress,
  PasswordResetExpiredLink,
  PasswordResetInvalidLink,
} from "../src/index";

const logger = {
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  debug: vi.fn(),
};

const options = (): AuthenticationOptions => ({
  issuer: "https://identity.example.com",
  logMessage: logger,
  validate2FAVerificationCode: vi.fn(async () => ({ valid: false })),
  getOrCreateUser: vi.fn(async () => ({ id: "internal-id", name: "User" })),
  activeStatusCheck: vi.fn(async () => true),
  activeStatusUpdate: vi.fn(async () => {}),
  isSSOEnabled: vi.fn(async () => true),
  onSignIn: vi.fn(),
  onSignOut: vi.fn(),
  session: vi.fn(async ({ session }) => session),
});

const token = (): JWT => ({
  name: "User",
  email: "user@example.com",
  userId: "internal-id",
  provider: "gcForms",
  hasSecurityQuestions: true,
});

beforeEach(() => {
  mockReset(prisma);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("application authentication hooks", () => {
  it("delegates MFA validation and rejects test accounts outside test mode", async () => {
    const hooks = options();
    const provider = createAuthConfig(hooks).providers[1];
    if (
      !provider ||
      typeof provider === "function" ||
      provider.type !== "credentials"
    ) {
      throw new Error("Missing credentials provider");
    }
    const authorize = provider.options?.authorize ?? provider.authorize;
    if (typeof authorize !== "function")
      throw new Error("Missing MFA authorization");
    const request = new Request(
      "https://forms.example.com/api/auth/callback/mfa",
    );
    const credentials = {
      authenticationFlowToken: "flow",
      username: "user@example.com",
      verificationCode: "23467",
    };
    await expect(authorize(credentials, request)).resolves.toBeNull();
    expect(hooks.validate2FAVerificationCode).toHaveBeenCalledWith(
      "flow",
      "user@example.com",
      "23467",
    );
    const user = { id: "provider-id", name: "User", email: "user@example.com" };
    vi.mocked(hooks.validate2FAVerificationCode).mockResolvedValueOnce({
      valid: true,
      decodedCognitoToken: user,
    });
    await expect(authorize(credentials, request)).resolves.toEqual(user);
    vi.stubEnv("APP_ENV", "production");
    await expect(
      authorize({ ...credentials, username: "test.user@cds-snc.ca" }, request),
    ).rejects.toThrow("Test accounts misuse");
  });

  it("keeps independently configured applications isolated and rejects disabled SSO", async () => {
    const enabledOptions = options();
    const disabledOptions = options();
    disabledOptions.isSSOEnabled = vi.fn(async () => false);
    const enabled = createAuthConfig(enabledOptions);
    const disabled = createAuthConfig(disabledOptions);
    const input = () => ({
      token: token(),
      user: { id: "provider-id" },
      account: {
        provider: "gcForms",
        providerAccountId: "provider-id",
        type: "oidc" as const,
      },
      profile: {
        iss: "https://identity.example.com",
        given_name: "First",
        family_name: "Last",
        email_verified: true,
      },
    });

    await expect(disabled.callbacks!.jwt!(input())).rejects.toThrow(
      "Provider for GCForms SSO is not an active option",
    );
    expect(disabledOptions.getOrCreateUser).not.toHaveBeenCalled();
    await expect(enabled.callbacks!.jwt!(input())).resolves.toMatchObject({
      userId: "internal-id",
      provider: "gcForms",
      hasSecurityQuestions: true,
      accountUrl: "https://identity.example.com/account",
      profile: { givenName: "First", familyName: "Last", emailVerified: true },
    });
    expect(enabledOptions.getOrCreateUser).toHaveBeenCalledOnce();
  });

  it("honours deactivation and does not accept client-supplied identity updates", async () => {
    const hooks = options();
    hooks.activeStatusCheck = vi.fn(async () => false);
    const config = createAuthConfig(hooks);
    await expect(
      config.callbacks!.jwt!({
        token: token(),
        user: { id: "provider-id" },
        account: null,
        trigger: "update",
        session: {
          user: { id: "other-user", acceptableUse: true, deactivated: false },
        },
      }),
    ).resolves.toMatchObject({
      userId: "internal-id",
      acceptableUse: true,
      deactivated: true,
    });
    expect(hooks.activeStatusCheck).toHaveBeenCalledWith("internal-id");
  });

  it("preserves same-origin redirects and rejects external callbacks", async () => {
    const redirect = createAuthConfig(options()).callbacks!.redirect!;
    const baseUrl = "https://forms.example.com";
    await expect(redirect({ url: "/en/forms", baseUrl })).resolves.toBe(
      "/en/forms",
    );
    await expect(
      redirect({ url: `${baseUrl}/en/forms`, baseUrl }),
    ).resolves.toBe(`${baseUrl}/en/forms`);
    await expect(
      redirect({ url: "https://other.example.com", baseUrl }),
    ).resolves.toBe(baseUrl);
  });
});

describe("application service boundaries", () => {
  it.each(["valid", "expired", "locked-out"] as const)(
    "preserves the %s MFA flow through the supplied services",
    async (state) => {
      vi.stubEnv("APP_ENV", "test");
      const clear2FALockout = vi.fn(async () => {});
      const onLockout = vi.fn();
      const service = createCognitoAuthentication({
        cognitoIdentityProviderClient:
          mockDeep<CognitoIdentityProviderClient>(),
        sendVerificationCode: vi.fn(async () => {}),
        registerFailed2FAAttempt: vi.fn(async () => ({
          isLockedOut: true,
          remainingNumberOfAttemptsBeforeLockout: 0,
        })),
        clear2FALockout,
        logMessage: logger,
        onLockout,
      });
      const claims = {
        sub: "provider-id",
        name: "User",
        email: "user@example.com",
      };
      vi.mocked(prisma.cognitoCustom2FA.findUnique).mockResolvedValue({
        id: "flow",
        email: claims.email,
        cognitoToken: `header.${Buffer.from(JSON.stringify(claims)).toString("base64")}.signature`,
        verificationCode: "23467",
        expires: new Date(Date.now() + (state === "expired" ? -60000 : 60000)),
      });
      const result = await service.validate2FAVerificationCode(
        "flow",
        " User@Example.com ",
        state === "locked-out" ? "wrong" : "23467",
      );
      expect(result).toEqual(
        state === "valid"
          ? {
              valid: true,
              decodedCognitoToken: {
                id: claims.sub,
                name: claims.name,
                email: claims.email,
              },
            }
          : { valid: false },
      );
      expect(prisma.cognitoCustom2FA.deleteMany).toHaveBeenCalledWith({
        where: { email: claims.email },
      });
      expect(clear2FALockout).toHaveBeenCalledWith(claims.email);
      if (state === "locked-out") {
        expect(onLockout).toHaveBeenCalledWith("unknown", claims.email, "mfa");
      } else {
        expect(onLockout).not.toHaveBeenCalled();
      }
    },
  );

  it("rejects missing and expired password-reset links and deletes expired entries", async () => {
    vi.mocked(prisma.magicLink.findUnique).mockResolvedValueOnce(null);
    await expect(
      getPasswordResetAuthenticatedUserEmailAddress("missing"),
    ).rejects.toBeInstanceOf(PasswordResetInvalidLink);
    vi.mocked(prisma.magicLink.findUnique).mockResolvedValueOnce({
      identifier: "user@example.com",
      token: "expired",
      expires: new Date(Date.now() - 60000),
    });
    await expect(
      getPasswordResetAuthenticatedUserEmailAddress("expired"),
    ).rejects.toBeInstanceOf(PasswordResetExpiredLink);
    expect(prisma.magicLink.deleteMany).toHaveBeenCalledWith({
      where: { identifier: "user@example.com" },
    });
  });

  it("sends verification codes using the supplied delivery service without storing email content", async () => {
    const sendDefaultEmail = vi.fn(async () => {});
    const send = createVerificationCodeSender({
      sendDefaultEmail,
      logMessage: logger,
    });
    await send("user@example.com", "23467");
    expect(sendDefaultEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: ["user@example.com"],
        body: expect.stringContaining("23467"),
        options: { bypassNotificationPipeline: true },
      }),
    );
    const failure = new Error("Email unavailable");
    sendDefaultEmail.mockRejectedValueOnce(failure);
    await expect(send("user@example.com", "23467")).rejects.toBe(failure);
    expect(logger.error).toHaveBeenCalledWith(
      expect.stringContaining(failure.message),
    );
  });

  it("uses the supplied lockout store and locks out on the fifth failure", async () => {
    let attempts = 0;
    const store = {
      incr: vi.fn(async () => ++attempts),
      del: vi.fn(async () => {
        attempts = 0;
        return 1;
      }),
    };
    const lockout = create2FALockout(async () => store);
    for (let attempt = 1; attempt <= 6; attempt++) {
      // eslint-disable-next-line no-await-in-loop -- Check each attempt before incrementing again.
      await expect(
        lockout.registerFailed2FAAttempt("user@example.com"),
      ).resolves.toEqual({
        isLockedOut: attempt >= 5,
        remainingNumberOfAttemptsBeforeLockout: Math.max(0, 5 - attempt),
      });
    }
    expect(store.incr).toHaveBeenCalledWith("auth:2fa:failed:user@example.com");
    await lockout.clear2FALockout("user@example.com");
    await expect(
      lockout.registerFailed2FAAttempt("user@example.com"),
    ).resolves.toEqual({
      isLockedOut: false,
      remainingNumberOfAttemptsBeforeLockout: 4,
    });
  });

  it("requires application authorization before changing security answers", async () => {
    const denied = new Error("Access denied");
    const authorizeUpdate = vi.fn(async () => {
      throw denied;
    });
    const onChange = vi.fn();
    const service = createSecurityQuestionService({
      authorizeUpdate,
      onChange,
    });
    await expect(service.createSecurityAnswers([])).rejects.toBe(denied);
    await expect(
      service.updateSecurityAnswer({
        oldQuestionId: "1",
        newQuestionId: "2",
        newAnswer: "answer",
      }),
    ).rejects.toBe(denied);
    expect(authorizeUpdate.mock.calls).toEqual([["create"], ["update"]]);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });
});
