/** Only same-site paths, so ?next= cannot redirect off the app. */
export function safeNext(value?: string | null) {
  if (!value || !URL.canParse(value, "http://x")) return "/dashboard";
  const url = new URL(value, "http://x");
  return url.origin === "http://x" ? url.pathname.replace(/^\/+/, "/") + url.search : "/dashboard";
}
