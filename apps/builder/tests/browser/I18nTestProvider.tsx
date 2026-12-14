import { createInstance, type Resource, type ResourceKey } from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { ReactNode, useMemo } from "react";

const translationModules = import.meta.glob<ResourceKey>("../../i18n/translations/{en,fr}/*.json", {
  eager: true,
  import: "default",
});

const resources = Object.entries(translationModules).reduce<Resource>(
  (translations, [path, resource]) => {
    const [, language, namespace] = path.match(/\/(en|fr)\/([^/]+)\.json$/) ?? [];
    if (language && namespace) {
      translations[language] ??= {};
      translations[language][namespace] = resource;
    }
    return translations;
  },
  {}
);

export const I18nTestProvider = ({
  children,
  locale = "en",
}: {
  children: ReactNode;
  locale?: string;
}) => {
  const instance = useMemo(() => {
    const i18n = createInstance();
    i18n.use(initReactI18next);
    void i18n.init({
      lng: locale,
      resources,
      supportedLngs: ["en", "fr"],
      defaultNS: "common",
      fallbackLng: "en",
      initAsync: false,
      react: { useSuspense: false },
    });
    return i18n;
  }, [locale]);

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>;
};
