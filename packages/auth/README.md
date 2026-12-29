# Shared authentication and authorization

`@gcforms/auth` is a private workspace package shared in the GCForms ecosystem of products. It
provides Auth.js handlers and session access, Cognito sign-in, email MFA,
security questions, password reset, authorization, and audit logging.

## Imports

Import server-side APIs and shared types from the package root:

```ts
import { auth, authorization, AccessControlError } from "@gcforms/auth";
import type { SecurityQuestion, UserAbility } from "@gcforms/auth";
```

In Client Components, use the client-safe subpath for the GC Forms OIDC
authorization parameters. Do not import runtime values from the package root.
Client session hooks such as `useSession` still come from `next-auth/react`.

```ts
import { gcFormsAuthorizationParamsLogin } from "@gcforms/auth/gcFormsAuthorizationParams";
```

Both apps use the shared Auth.js handlers in their `api/auth` routes. The
package expects compatible `next`, `next-auth`, and `react` peers and uses the
existing application configuration for the database, Redis, Cognito, and
authentication. Add `"@gcforms/auth": "workspace:*"` to any new consumer's
dependencies and build the package before importing it.

## Validation

```sh
pnpm --filter @gcforms/auth build
pnpm --filter @gcforms/auth check-types
```
