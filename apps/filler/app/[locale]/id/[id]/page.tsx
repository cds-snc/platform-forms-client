import { serverTranslation } from "@i18n";
import { locale } from "next/root-params";

export default async function FormPage() {
  const { t } = await serverTranslation("common", { lang: await locale() });

  return <h1>{t("formPlaceholder")}</h1>;
}
