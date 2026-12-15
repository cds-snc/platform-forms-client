# Shared authentication

`@gcforms/auth` contains the server-side authentication flows shared by
the GC Forms applications: Auth.js configuration, Cognito sign-in, email MFA and
lockout, security questions, password reset, and OIDC identity claims.

This is a private, source-exported workspace package. Next.js compiles its
TypeScript directly; no separate package build is required. Import individual
subpaths when only one service is needed (for example,
`@gcforms/auth/gcFormsAuthorizationParams` for client-safe authorization
parameters). The root entry point and authentication services are server-only;
do not import them into client components.

## Application integration

Add `"@gcforms/auth": "workspace:*"` to the consuming application's
dependencies. The application must provide compatible `next`, `next-auth`, and
`react` peers. Keep the development Next.js version in this package aligned with
the consuming application so request-scoped APIs use the same Next.js instance.

The factories take explicit integration hooks, rather than importing from an app:

- `createVerificationCodeSender`: email delivery and logging.
- `create2FALockout`: a Redis-compatible connection with `incr` and `del`.
- `createCognitoAuthentication`: Cognito client, MFA delivery/lockout functions,
  logging, and the application's lockout audit hook.
- `createSecurityQuestionService`: an authorization hook that must reject
  unauthorized writes, and an audit hook for successful changes.
- `createPasswordResetService`: email delivery, logging, and the application
  origin used for localized password-reset links.
- `createAuthentication`: issuer, MFA validation, user provisioning, active-status
  cache, SSO feature gate, sign-in/out audit hooks, and session shaping. It returns
  `GET`, `POST`, request-memoized `auth`, `signIn`, and `signOut`.

`createAuthConfig` exposes the same configuration without initializing Auth.js.
Database operations use `@gcforms/database`. JWT claim types are shared; session
types and authorization rules remain application-owned. Session shaping must
propagate the deactivation state and any claims the application's access checks
require. None of these factories installs routes, UI, or access-control checks.

The builder's [integration modules](../../apps/builder/lib/auth) configure the
shared factories with builder-specific translations, audit event details,
permissions, feature flags, and email delivery. Builder code imports shared
functions, types, and constants directly from the package and uses local modules
for configured services. Filler can supply its own hooks and expose the returned
handlers from an Auth.js route when authentication is added there.

## Configuration and behavior

Existing environment variables remain in use: `TOKEN_SECRET`, `ZITADEL_CLIENT_ID`,
`COGNITO_APP_CLIENT_ID`, `COGNITO_USER_POOL_ID`, and `APP_ENV`. Applications
configure their own issuer, AWS credentials/region, database, Redis, and email
delivery. Cognito credentials are checked when its factory is initialized, not
when another consumer imports the package.

The extraction preserves JWT sessions (two-hour idle expiry), MFA codes and
fifth-attempt lockout, security-answer authorization, password-reset expiration,
SSO feature gating, and the test-account restriction to `APP_ENV=test`.

## Validation

```sh
pnpm --filter @gcforms/auth check-types
pnpm --filter @gcforms/auth test
```
