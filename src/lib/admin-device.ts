/** Presentation restriction only; all existing authentication and mutation
 * authorization remains independent of device detection. */
export const ADMIN_MIN_WIDTH = 1024;
export const ADMIN_DESKTOP_REQUIRED_PATH = "/admin/desktop-required";

export function isMobileAdminUserAgent(userAgent: string | null | undefined): boolean {
  return /Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini|Silk|Kindle|BlackBerry|Windows Phone/i.test(userAgent ?? "");
}

export function isDesktopAdminViewport(width: number, userAgent = "", platform = "", touchPoints = 0): boolean {
  // iPad with Request Desktop Website often reports Macintosh/MacIntel.
  const desktopModeIPad = /Macintosh/i.test(userAgent) && platform === "MacIntel" && touchPoints > 1;
  return width >= ADMIN_MIN_WIDTH && !isMobileAdminUserAgent(userAgent) && !desktopModeIPad;
}

export function mobileAdminDestination(pathname: string, userAgent: string | null | undefined): string | null {
  if (!/^\/admin(?:\/|$)/.test(pathname) || pathname === ADMIN_DESKTOP_REQUIRED_PATH || pathname === `${ADMIN_DESKTOP_REQUIRED_PATH}/`) return null;
  return isMobileAdminUserAgent(userAgent) ? ADMIN_DESKTOP_REQUIRED_PATH : null;
}
