// A public HTTPS directory serving the release artifacts as static files.
export function downloadBase(value = process.env.MOKO_DOWNLOAD_BASE_URL) {
  if (!value?.trim()) return undefined;
  const url = new URL(value.trim());
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
      /(^|\.)(github\.com|github\.io|githubusercontent\.com)$/i.test(url.hostname)) {
    throw new Error("MOKO_DOWNLOAD_BASE_URL must be a public HTTPS directory outside GitHub.");
  }
  url.pathname = url.pathname.replace(/\/+$/, "") + "/";
  return url;
}
