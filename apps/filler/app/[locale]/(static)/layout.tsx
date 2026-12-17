import { GcdsHeader } from "@root/components/globals/GcdsHeader/GcdsHeader";
import { Footer } from "@root/components/globals/Footer";
import { fallbackLng, languages } from "@fillerI18n/settings";

export default async function StaticLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: requestedLocale } = await params;
  const language = languages.find((item) => item === requestedLocale) ?? fallbackLng;

  return (
    <div className="gcds-page flex min-h-screen flex-col bg-white">
      <GcdsHeader language={language} />
      <div id="page-container" className="flex-1">
        <main id="content" tabIndex={-1}>
          {children}
        </main>
      </div>
      <Footer language={language} displayFormBuilderFooter />
    </div>
  );
}
