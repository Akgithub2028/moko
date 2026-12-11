// Set by the desktop build. Development and private candidates can leave it unset.
const base = import.meta.env?.VITE_MOKO_DOWNLOAD_URL?.replace(/\/+$/, "");

export function downloadUrl(file: string): string | undefined {
  return base ? `${base}/${file}` : undefined;
}
