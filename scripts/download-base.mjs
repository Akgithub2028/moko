// The source repository is private. Only moko-releases serves public downloads.
export function downloadBase(value = process.env.MOKO_DOWNLOAD_BASE_URL) {
  if (!value?.trim()) return undefined;
  const url = new URL(value.trim());
  url.pathname = url.pathname.replace(/\/+$/, "") + "/";
  const repo = /^\/([\w.-]+\/moko-releases)\/releases\/$/i.exec(url.pathname)?.[1];
  if (url.origin !== "https://github.com" || url.username || url.password || url.search || url.hash ||
      !repo || repo.toLowerCase() === process.env.GITHUB_REPOSITORY?.toLowerCase()) {
    throw new Error("Use the Releases URL of the separate public moko-releases repository.");
  }
  return url;
}

export function latestDownloadBase(base) {
  return new URL("latest/download/", base);
}

export function versionDownloadBase(base, version) {
  return new URL(`download/v${version}/`, base);
}
