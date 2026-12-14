import { ReactNode } from "react";
import { render as vitestRender, cleanup } from "vitest-browser-react";
import { BrowserFormBuilderProvider } from "./context/BrowserFormBuilderProvider";
import { TemplateStoreProvider } from "@lib/store/useTemplateStore";
import { I18nTestProvider } from "../I18nTestProvider";

interface RenderWithProvidersOptions {
  locale?: string;
  // Allow passing arbitrary provider overrides for tests
  overrides?: Record<string, unknown>;
  children: ReactNode;
}

/**
 * Wraps component with standard test providers
 */
export function TestWrapper({ locale = "en", overrides, children }: RenderWithProvidersOptions) {
  return (
    <I18nTestProvider locale={locale}>
      <TemplateStoreProvider id="test-form-id">
        <BrowserFormBuilderProvider overrides={overrides}>{children}</BrowserFormBuilderProvider>
      </TemplateStoreProvider>
    </I18nTestProvider>
  );
}

/**
 * Custom render function that wraps component with TestWrapper
 *
 * Note: Use `page` from 'vitest/browser' for locators with proper types:
 * import { page } from 'vitest/browser'
 * const element = page.getByTestId('my-id')
 */
export async function render(
  children: ReactNode,
  options?: Omit<RenderWithProvidersOptions, "children">
) {
  const result = vitestRender(
    <TestWrapper {...options} locale={options?.locale}>
      {children}
    </TestWrapper>
  );

  return result;
}

/**
 * Re-export cleanup from vitest-browser-react for convenience
 */
export { cleanup };
