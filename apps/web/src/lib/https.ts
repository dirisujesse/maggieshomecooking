const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$/;

/**
 * Sends plain-http visits to https with a permanent redirect, so search engines index one
 * address for each page. Local development stays on http.
 */
export function httpsRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  if (url.protocol !== "http:" || LOCAL_HOST.test(url.hostname)) return null;
  url.protocol = "https:";
  return Response.redirect(url.toString(), 301);
}
