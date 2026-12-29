import type { ComponentProps } from "react";

/**
 * Settings is a document-navigation boundary. App Router's same-document
 * history traversals do not fire beforeunload and have no supported
 * cancellable Back hook; using ordinary anchors to enter and leave settings
 * ensures all normal same-tab navigation uses the browser's native guard.
 * New-tab opens and modified clicks retain normal browser behavior.
 */
export function AdminDocumentLink(props: ComponentProps<"a">) {
  // The full document navigation is intentional.
  return <a {...props} />;
}
