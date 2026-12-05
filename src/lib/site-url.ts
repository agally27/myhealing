/**
 * The site's own address, used in auth email links. An explicit
 * NEXT_PUBLIC_SITE_URL wins (set it for Production). On Vercel previews,
 * where it is usually unset, the stable branch URL is used so sign-in links
 * come back to the same preview rather than to production.
 */
export function resolveSiteUrl(explicit?: string, vercelBranchUrl?: string, vercelProductionUrl?: string) {
  const value = explicit?.trim();
  if (value) return value.replace(/\/+$/, "");
  const host = vercelBranchUrl?.trim() || vercelProductionUrl?.trim();
  return host ? `https://${host}` : undefined;
}
