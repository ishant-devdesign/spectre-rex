/** A missing DB is supported for local builds. A failed configured DB is
 * different from a valid lookup that found no published row. */
export async function readPublishedDetail<T>(
  configured: boolean,
  load: () => Promise<T | null>,
): Promise<T | null> {
  if (!configured) return null;
  // Preserve a real error rather than turn a transient outage into a 404.
  return load();
}
