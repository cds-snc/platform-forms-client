# Filler app

Run the app on port 3001 from the repository root:

```sh
pnpm dev:filler
```

Like the builder, the filler uses next-i18next v16 with English and French resources in
`i18n/translations`. Routes use an internal `[locale]` segment while public URLs remain unprefixed.
The `i18next` cookie stores the language preference; legacy `/en` and `/fr` URLs set the cookie
and redirect to the clean URL.

Use `serverTranslation` from `@i18n` in server components and `useTranslation` from `@i18n/client`
in client components. Register new namespaces in `i18n/config.ts` and add a resource for each
supported language. Client translations use React Suspense; place translation-dependent client
components under a Suspense boundary when their resources may not already be loaded.

The shared header and footer and the `/terms-of-use` and `/sla` pages currently copy the builder's
branding and bilingual content. The pages are also available through legacy locale-prefixed URLs.
Other linked builder routes, including support and terms and conditions, have not been added to the
filler app yet.

The public form route `/id/<form-id>` loads published forms and handles submissions, including
file uploads and save/resume. Locale-prefixed links such as `/en/id/<form-id>` redirect to the
clean URL. The route and its submission helpers live in this app; it temporarily reuses form UI,
data-access, and utility modules from `apps/builder` to keep the move small.

The filler `dev:filler` and `build` scripts build the database, connector, and auth workspace
packages required by the form and authentication routes before starting Next.js.

Run the locale and static-page tests with `pnpm --filter @gcforms/filler test:e2e`.
