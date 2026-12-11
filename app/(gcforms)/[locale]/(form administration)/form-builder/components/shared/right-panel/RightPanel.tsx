"use client";

import React, { Fragment, lazy, Suspense, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from "@headlessui/react";
import { useTranslation } from "@i18n/client";
import { CircleButton } from "@clientComponents/globals/Buttons/CircleButton";
import { RightPanelOpen, RoundCloseIcon } from "@serverComponents/icons";
import { cn } from "@lib/utils";
import { useActivePathname } from "@lib/hooks/form-builder/useActivePathname";
import { DownloadCSVWithGroups } from "@formBuilder/[id]/edit/translate/components/DownloadCSVWithGroups";
import { useTreeRef } from "./headless-treeview/provider/TreeRefProvider";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { SelectNextAction } from "./logic/SelectNextAction";
import { useGroupStore } from "@lib/groups/useGroupStore";
import { SkipLinkReusable } from "@clientComponents/globals/SkipLinkReusable";
import { Language } from "@lib/types/form-builder-types";
import { announce } from "@gcforms/announce";

const HeadlessTreeView = lazy(() =>
  import("./headless-treeview/TreeView").then((m) => ({ default: m.HeadlessTreeView }))
);

const TreeViewSkeleton = () => (
  <div aria-hidden="true" className="flex flex-col gap-3 p-4">
    {Array.from({ length: 6 }, (_, index) => (
      <div key={index} className="h-10 w-full animate-pulse rounded bg-slate-200" />
    ))}
  </div>
);

const TabButton = ({
  text,
  onClick,
  className,
}: {
  text: string;
  onClick: () => void;
  className?: string;
}) => {
  const { t } = useTranslation("form-builder");

  const loadTab = () => {
    onClick();
    announce(t("rightPanel.loadTab", { tabPanelLabel: text }));
  };

  return (
    <Tab as={Fragment}>
      {({ selected }) => (
        <button
          id="questionsTabButton"
          className={cn(
            selected
              ? "border-indigo-500 text-indigo-600"
              : "border-transparent text-slate-500 hover:border-gray-300 hover:text-slate-700",
            "flex w-full justify-center border-b-2 px-2 py-2 whitespace-nowrap",
            className
          )}
          onClick={loadTab}
          onKeyDown={(e: React.KeyboardEvent<HTMLButtonElement>) => {
            if (e.key === "Enter" || e.key === " ") loadTab();
          }}
        >
          <span className={cn(selected && "font-bold")}>{text}</span>
        </button>
      )}
    </Tab>
  );
};

export const RightPanelToggle = () => {
  const { t } = useTranslation(["form-builder", "common"]);
  const { togglePanel, open } = useTreeRef();
  const isLockedByOther = useTemplateStore((s) => s.isLockedByOther);
  const { activePathname } = useActivePathname();
  const [isIntersecting, setIsIntersecting] = useState(false);
  const isBannerEnabled = t("campaignBanner.enabled");

  const fixedRange = isBannerEnabled
    ? isIntersecting
      ? "top-30"
      : "top-10"
    : isIntersecting
      ? "top-20"
      : "top-0";

  const observer = useRef<IntersectionObserver | null>(null);
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) {
      return;
    }

    observer.current = new IntersectionObserver(
      ([entry]) => setIsIntersecting(entry.isIntersecting),
      { threshold: 0 }
    );
    observer.current.observe(header);
    return () => observer.current?.disconnect();
  }, []);

  if (
    open ||
    isLockedByOther ||
    (!activePathname.endsWith("/edit") &&
      !activePathname.endsWith("/translate") &&
      !activePathname.endsWith("/logic"))
  ) {
    return null;
  }

  return (
    <div className={cn("fixed right-0", fixedRange)}>
      <div className="mt-4 mr-4">
        <CircleButton
          id="rightPanelTitle"
          title={t("rightPanel.openPanel")}
          onClick={() => togglePanel?.(true)}
          dataTestId="rightPanelOpenButton"
        >
          <RightPanelOpen className="inline-block" />
        </CircleButton>
      </div>
    </div>
  );
};

export const RightPanel = ({ id, lang }: { id: string; lang: Language }) => {
  const router = useRouter();
  const { t, i18n } = useTranslation(["form-builder", "common"]);
  const { id: storeId, isLockedByOther } = useTemplateStore((s) => ({
    id: s.id,
    isLockedByOther: s.isLockedByOther,
  }));
  const formId = storeId && storeId !== id ? storeId : id;
  const { activePathname } = useActivePathname();
  const { togglePanel } = useTreeRef();
  const getElement = useGroupStore((s) => s.getElement);
  const selectedElementId = useGroupStore((s) => s.selectedElementId);
  const setId = useGroupStore((state) => state.setId);
  const item = (selectedElementId && getElement(selectedElementId)) || null;

  let selectedIndex = 0;
  if (activePathname.endsWith("/translate")) {
    selectedIndex = 1;
  } else if (activePathname.endsWith("/logic")) {
    selectedIndex = 2;
  }

  if (
    !activePathname.endsWith("/edit") &&
    !activePathname.endsWith("/translate") &&
    !activePathname.endsWith("/logic")
  ) {
    return null;
  }

  if (isLockedByOther) {
    return null;
  }

  return (
    <section className="flex h-full min-h-0 flex-col" aria-labelledby="rightPanelTitle">
      <div className="flex shrink-0 justify-between p-6">
        <h2 id="rightPanelTitle" className="text-base" tabIndex={-1}>
          {t("rightPanel.openPanel")}
        </h2>
        <button
          type="button"
          className="relative rounded-md bg-white text-slate-500 hover:text-slate-600 focus:ring-2 focus:ring-indigo-500"
          onClick={() => {
            togglePanel?.(false);
            document.getElementById("editPagesHeading")?.focus();
          }}
        >
          <span className="sr-only">{t("rightPanel.closePanel")}</span>
          <RoundCloseIcon />
        </button>
      </div>
      <TabGroup selectedIndex={selectedIndex} className="flex min-h-0 flex-1 flex-col">
        <TabList className="flex shrink-0 justify-between border-b border-gray-200">
          <TabButton
            text={t("rightPanel.pages")}
            onClick={() => router.push(`/${i18n.language}/form-builder/${formId}/edit`)}
          />
          <TabButton
            text={t("rightPanel.translation")}
            onClick={() => router.push(`/${i18n.language}/form-builder/${formId}/edit/translate`)}
          />
          <TabButton
            text={t("rightPanel.logic")}
            onClick={() => {
              setId("start");
              router.push(`/${i18n.language}/form-builder/${formId}/edit/logic`);
            }}
          />
        </TabList>
        <TabPanels className="min-h-0 flex-1">
          <TabPanel className="h-full overflow-y-auto">
            <div className="m-0 min-h-full w-full bg-slate-50" aria-live="polite">
              <Suspense fallback={<TreeViewSkeleton />}>
                <HeadlessTreeView />
              </Suspense>
              <SkipLinkReusable anchor="#editPagesHeading">{t("skipLink.pages")}</SkipLinkReusable>
            </div>
            <SkipLinkReusable anchor="#editPagesHeading">{t("skipLink.pages")}</SkipLinkReusable>
          </TabPanel>
          <TabPanel className="h-full overflow-y-auto">
            <SkipLinkReusable anchor="#editTranslationsHeading">
              {t("skipLink.translate")}
            </SkipLinkReusable>
            <div className="m-0 mt-1 w-full p-4" aria-live="polite">
              <DownloadCSVWithGroups />
            </div>
          </TabPanel>
          <TabPanel className="h-full overflow-y-auto">
            <SkipLinkReusable anchor="#logicTitle">{t("skipLink.logic")}</SkipLinkReusable>
            <div className="m-0 w-full" aria-live="polite">
              {activePathname.endsWith("/logic") && (
                <SelectNextAction id={formId} lang={lang} item={item} />
              )}
            </div>
          </TabPanel>
        </TabPanels>
      </TabGroup>
    </section>
  );
};
