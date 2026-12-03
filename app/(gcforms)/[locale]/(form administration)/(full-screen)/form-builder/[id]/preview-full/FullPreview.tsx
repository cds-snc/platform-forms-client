"use client";

import { useEffect, useRef } from "react";

export const FullPreview = ({ src, title }: { src: string; title: string }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const hasBeenActive = useRef(false);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    let observer: ResizeObserver | undefined;

    const resizeFrame = () => {
      const embeddedDocument = iframe.contentDocument;
      if (!embeddedDocument) return;

      const contentBottom = Math.max(
        0,
        ...Array.from(embeddedDocument.querySelectorAll("header, main, footer")).map(
          (element) =>
            element.getBoundingClientRect().bottom + (embeddedDocument.defaultView?.scrollY ?? 0)
        )
      );

      iframe.style.height = `${Math.ceil(contentBottom)}px`;
    };

    const observeContent = () => {
      observer?.disconnect();

      const embeddedDocument = iframe.contentDocument;
      if (!embeddedDocument) return;

      observer = new ResizeObserver(resizeFrame);
      embeddedDocument
        .querySelectorAll("header, main, footer, .gc-form-wrapper")
        .forEach((element) => observer?.observe(element));

      resizeFrame();
    };

    iframe.addEventListener("load", observeContent);
    if (iframe.contentDocument?.readyState === "complete") observeContent();

    if (hasBeenActive.current) {
      iframe.contentWindow?.location.reload();
    }
    hasBeenActive.current = true;

    return () => {
      iframe.removeEventListener("load", observeContent);
      observer?.disconnect();
    };
  }, []);

  return (
    <iframe
      ref={iframeRef}
      title={title}
      src={src}
      className="block min-h-[calc(100dvh-5rem)] w-full border-0 [frame-sizing:content-height]"
    />
  );
};
