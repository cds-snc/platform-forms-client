"use client";

import { useResponsesApp } from "../context";

import MapleLeafLoader from "@root/components/clientComponents/icons";

import { FocusHeader } from "@root/app/(gcforms)/[locale]/(support)/components/client/FocusHeader";

export const Processing = ({
  currentMode,
  confirmedCount,
}: {
  currentMode: string;
  confirmedCount: number;
}) => {
  const { t } = useResponsesApp();

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <FocusHeader headingTag="h2" dataTestId="processing-page-title">
            {currentMode} Responses {currentMode === "Confirming" ? `: ${confirmedCount}` : ""}
          </FocusHeader>
          <div aria-live="polite" role="status">
            <p className="mb-4 text-xl">{t("processingPage.pleaseWait")}</p>
          </div>
          <p className="mb-8">{t("processingPage.note")}</p>
        </div>
        <MapleLeafLoader />
      </div>
    </div>
  );
};
