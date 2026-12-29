"use client";

import { useEffect } from "react";
import { hasUnconfirmedAdminChanges, installUnsavedChangesWarning } from "@/lib/admin-unsaved-changes";

export function useUnsavedChangesGuard(dirty: boolean, saving = false, uploading = false) {
  const shouldWarn = hasUnconfirmedAdminChanges(dirty, saving, uploading);
  useEffect(() => {
    if (!shouldWarn) return;
    return installUnsavedChangesWarning(window);
  }, [shouldWarn]);
}
