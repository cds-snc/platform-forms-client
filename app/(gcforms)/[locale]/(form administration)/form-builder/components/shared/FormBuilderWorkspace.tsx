"use client";

import { usePathname } from "next/navigation";
import { Group, Panel, Separator } from "react-resizable-panels";
import { useTranslation } from "@i18n/client";
import { Language } from "@lib/types/form-builder-types";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { useTreeRef } from "@formBuilder/components/shared/right-panel/headless-treeview/provider/TreeRefProvider";
import {
  RightPanel,
  RightPanelToggle,
} from "@formBuilder/components/shared/right-panel/RightPanel";

export const FormBuilderWorkspace = ({
  children,
  id,
  lang,
}: {
  children: React.ReactNode;
  id: string;
  lang: Language;
}) => {
  const pathname = usePathname();
  const { t } = useTranslation("form-builder");
  const { open } = useTreeRef();
  const isLockedByOther = useTemplateStore((s) => s.isLockedByOther);
  const hasRightPanel =
    pathname?.endsWith("/edit") ||
    pathname?.endsWith("/edit/translate") ||
    pathname?.endsWith("/edit/logic");

  const main = (
    <main
      id="content"
      className={`form-builder my-7 min-h-[calc(100vh-300px)] ${
        hasRightPanel && !isLockedByOther ? "mr-2.5 w-[calc(100%-10px)]" : "w-full"
      }`}
      tabIndex={-1}
    >
      {children}
    </main>
  );

  if (!hasRightPanel || isLockedByOther) {
    return (
      <div className="relative flex w-full gap-7">
        {main}
        <RightPanel id={id} lang={lang} />
      </div>
    );
  }

  return (
    <div className="relative flex w-full min-w-0">
      <main id="content" className="my-7 min-h-[calc(100vh-300px)] w-full" tabIndex={-1}>
        <Group
          id="form-builder-workspace"
          orientation="horizontal"
          className="h-full min-h-0 w-full min-w-0"
          resizeTargetMinimumSize={{ coarse: 32, fine: 16 }}
        >
          <Panel id="form-builder-canvas" className="min-h-0 min-w-0">
            <div className="form-builder mr-2.5 w-[calc(100%-10px)]">{children}</div>
          </Panel>
          {open && (
            <Separator
              id="form-builder-resize-handle"
              aria-label={t("rightPanel.resizePanel")}
              className="w-1 bg-slate-200 transition-colors hover:bg-indigo-500 focus-visible:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-indigo-600"
            />
          )}
          {open && (
            <Panel
              id="form-builder-treeview"
              defaultSize={448}
              minSize={448}
              maxSize="65%"
              className="h-full min-h-0 min-w-0 overflow-hidden border-l border-slate-200 bg-white"
            >
              <RightPanel id={id} lang={lang} />
            </Panel>
          )}
        </Group>
        {!open && <RightPanelToggle />}
      </main>
    </div>
  );
};
