import { ReactNode } from "react";
import { render as vitestRender } from "vitest-browser-react";
import { TemplateStoreProvider } from "@lib/store/useTemplateStore";
import { BrowserFormBuilderProvider } from "../context/BrowserFormBuilderProvider";
import { I18nTestProvider } from "../../I18nTestProvider";

interface RenderWithProvidersOptions {
  locale?: string;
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
