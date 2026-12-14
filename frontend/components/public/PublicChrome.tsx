"use client";

import { BackToTop, ScrollProgress, useOnlineToasts } from "@/components/ui/ScrollExtras";
import { useToast } from "@/components/ui/Toast";

/** Page-level extras for the public site: reading progress, back-to-top, connection notices. */
export function PublicChrome() {
  const toast = useToast();
  useOnlineToasts(toast);
  return (
    <>
      <ScrollProgress />
      <BackToTop />
    </>
  );
}
