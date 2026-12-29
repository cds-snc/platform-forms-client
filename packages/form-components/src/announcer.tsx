"use client";

import { useEffect, useState } from "react";

export function announce(message: string) {
  if (typeof document === "undefined") return;
  const region = document.createElement("div");
  region.setAttribute("aria-live", "assertive");
  region.className = "sr-only";
  document.body.append(region);
  window.setTimeout(() => {
    region.textContent = message;
  }, 0);
  window.setTimeout(() => region.remove(), 1000);
}

export function useAllowDuplicateAnnouncer({
  message,
  delayCondition,
  isActive,
}: {
  message: string;
  delayCondition: boolean;
  isActive: boolean;
}) {
  const [bump, setBump] = useState(0);
  const [announcedMessage, setAnnouncedMessage] = useState("");

  useEffect(() => {
    if (!isActive || !message) return;
    const timeout = window.setTimeout(
      () => {
        setAnnouncedMessage(message);
        setBump((current) => current + 1);
      },
      delayCondition ? 200 : 0
    );
    return () => window.clearTimeout(timeout);
  }, [delayCondition, isActive, message]);

  return { bump, announcedMessage };
}

export function AllowDuplicateAnnouncer({
  id,
  bump,
  announcedMessage,
}: {
  id: string;
  bump: number;
  announcedMessage: string;
}) {
  return (
    <div id={`announcement-${id}`} className="sr-only" aria-live="polite" key={bump}>
      {announcedMessage}
    </div>
  );
}
