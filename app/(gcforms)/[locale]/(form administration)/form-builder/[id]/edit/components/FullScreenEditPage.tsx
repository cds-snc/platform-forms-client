"use client";

import { useEffect, useRef } from "react";
import { useTranslation } from "@i18n/client";
import { Close } from "@serverComponents/icons";
import { SaveButton } from "@formBuilder/components/shared/SaveButton";
import { notifyFullScreenEditReady } from "@lib/hooks/form-builder/elementEditRequest";

const focusableSelector =
  'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

export const FullScreenEditPage = ({
  title,
  children,
  handleClose,
  beforeSave,
  saveDisabled = false,
  onReady,
}: {
  title: string;
  children: React.ReactNode;
  handleClose: () => void;
  beforeSave?: () => void | Promise<void>;
  saveDisabled?: boolean;
  onReady?: () => void;
}) => {
  const { t } = useTranslation("form-builder");
  const pageRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const handleCloseRef = useRef(handleClose);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    handleCloseRef.current = handleClose;
    onReadyRef.current = onReady;
  }, [handleClose, onReady]);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => {
      onReadyRef.current?.();
      notifyFullScreenEditReady();
      pageRef.current
        ?.querySelector<HTMLElement>(
          '#formTitle, input[id*="title--modal--"], textarea[name^="item"], input[name^="item"]'
        )
        ?.focus();
      if (pageRef.current && !pageRef.current.contains(document.activeElement)) {
        titleRef.current?.focus();
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        handleCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = Array.from(
        pageRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? []
      );
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown, true);
      previousFocus?.focus();
    };
  }, []);

  return (
    <div
      ref={pageRef}
      className="fixed inset-0 z-[3000] overflow-hidden bg-slate-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="full-screen-edit-title"
    >
      <header className="fixed inset-x-0 top-0 z-20 flex h-20 items-center border-b-1 border-slate-300 bg-white px-8">
        <div className="flex items-center gap-5">
          <h1
            ref={titleRef}
            id="full-screen-edit-title"
            className="m-0! text-xl! leading-7 font-bold"
            tabIndex={-1}
          >
            {title}
          </h1>
          <SaveButton
            fullScreen
            beforeSave={beforeSave}
            disabled={saveDisabled}
            className="mb-0! w-auto"
          />
        </div>
        <button
          type="button"
          className="focus:outline-blue-focus fixed top-5 right-6 z-30 flex size-10 items-center justify-center rounded-full hover:bg-slate-200 focus:bg-slate-200 focus:outline-3 focus:outline-offset-2"
          aria-label={t("close")}
          onClick={handleClose}
        >
          <Close />
        </button>
      </header>

      <div className="h-screen overflow-y-auto px-6 pt-28 pb-28">
        <div className="full-screen-editor mx-auto max-w-[850px]">{children}</div>
      </div>
    </div>
  );
};
