/** A save or an explicit upload still in flight is not confirmed persisted. */
export function hasUnconfirmedAdminChanges(dirty: boolean, saving = false, uploading = false): boolean {
  return dirty || saving || uploading;
}

/**
 * Register only while edits exist. Standard beforeunload is deliberately used
 * for reload, closing, and document navigation; user agents choose the text
 * and offer the user a stay/leave decision. No history/router monkeypatch.
 */
export function installUnsavedChangesWarning(target: Pick<EventTarget, "addEventListener" | "removeEventListener">): () => void {
  const warn: EventListener = (event) => {
    event.preventDefault();
    // Legacy browser compatibility alongside the spec-standard preventDefault.
    (event as BeforeUnloadEvent).returnValue = true;
  };
  target.addEventListener("beforeunload", warn);
  return () => target.removeEventListener("beforeunload", warn);
}
