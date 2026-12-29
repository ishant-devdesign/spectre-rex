import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/supabase/config";

/** Match existing settings/entry admin actions: verify user server-side and
 * consult the allowlist, never rely on browser state or middleware alone. */
export async function assertAdmin() {
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !isAdminEmail(user?.email)) throw new Error("Not authorised.");
}
