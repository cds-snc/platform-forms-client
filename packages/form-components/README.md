# @gcforms/form-components

Framework-neutral React controls for rendering a GC Forms JSON template.

The controls do not depend on Next.js, React Router, or a form library. Host
applications provide those integrations through adapters. Translations use
`react-i18next`.

## Styles

The controls keep the existing GC Forms classes. Load the published core styles
and the host application's Tailwind/GCDS design tokens:

```tsx
import "@gcforms/core/styles/forms.css";
```

## Render with a custom form-state adapter

Provide a small hook that conforms to `FormFieldHook`. This is the only
integration the controls require, so a TanStack- or signal-backed form can
replace Formik without changing the components.

```tsx
import {
  FormAdapterProvider,
  FormRenderer,
  FormTranslationProvider,
} from "@gcforms/form-components";

export function FormPage({ formRecord, language, i18n }) {
  return (
    <FormTranslationProvider i18n={i18n}>
      <FormAdapterProvider useField={useTanStackFieldAdapter}>
        <form onSubmit={submit}>
          <FormRenderer formRecord={formRecord} language={language} />
          <button type="submit">Continue</button>
        </form>
      </FormAdapterProvider>
    </FormTranslationProvider>
  );
}
```

`FormFieldHook` returns the field input, metadata, and `setValue`, `setError`,
and `setTouched` helpers. Conditional visibility can be supplied with
`visibleElementIds`; otherwise the adapter host can choose its own visibility
strategy.

## Optional Formik adapter

Formik is isolated behind a separate entry point and is not needed for the
base package:

```tsx
import { FormikGeneratedForm } from "@gcforms/form-components/formik";

<FormikGeneratedForm
  formRecord={formRecord}
  language={language}
  validate={validate}
  onSubmit={submit}
  submit={<button type="submit">Continue</button>}
/>;
```

`FormikGeneratedForm` derives conditional visibility from the current values.
Install `formik` in the host when using this entry point.

## Translation

The controls re-export and use `react-i18next`'s standard `useTranslation`
hook. Add the bundled `formComponentResources` to the host's i18next resources,
merging them with any resources already configured. Use
`FormTranslationProvider` to provide an already initialized i18next instance
when the form should use a separate instance:

```tsx
import { FormTranslationProvider } from "@gcforms/form-components";

<FormTranslationProvider i18n={i18n}>
  <FormRenderer formRecord={formRecord} language={language} />
</FormTranslationProvider>;
```

`FormikGeneratedForm` also accepts an optional `i18n` instance. Without one, it
uses the host's standard react-i18next context.

## Address lookup

Address entry is fully usable without a network service. To add suggestions,
wrap the form in `AddressLookupProvider` with host-specific `find` and
optional `retrieve` methods. This keeps API clients, rate limiting, and
server credentials outside the component package.

## Managed choices

Pass a `managedChoices` map to `FormRenderer` for template-managed lists. The
renderer does not own filesystem or HTTP loading; the host decides how those
resources are obtained.
