// Set by the desktop build. Development and private candidates can leave it unset.
const base = import.meta.env?.VITE_MOKO_DOWNLOAD_BASE_URL?.replace(/\/+$/, "");

export function downloadUrl(file: string): string | undefined {
  return base ? `${base}/latest/${file}` : undefined;
}
