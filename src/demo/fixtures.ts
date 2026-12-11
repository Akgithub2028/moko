// The sample project, edit and command used by the island demo and its landing-page previews.

export const DEMO_PROJECT = "moko-demo";
export const DEMO_CWD = `/projects/${DEMO_PROJECT}`;

export const EDIT_CLIENT = {
  file_path: `${DEMO_CWD}/src/upload/client.ts`,
  old_string: [
    "export async function upload(file: Blob, url: string) {",
    "  const res = await fetch(url, { method: \"PUT\", body: file });",
    "  if (!res.ok) throw new Error(`Upload failed: ${res.status}`);",
    "  return res;",
    "}",
  ].join("\n"),
  new_string: [
    "const MAX_RETRIES = 3;",
    "",
    "export async function upload(file: Blob, url: string) {",
    "  for (let attempt = 0; ; attempt++) {",
    "    const res = await fetch(url, { method: \"PUT\", body: file });",
    "    if (res.ok) return res;",
    "    if (attempt >= MAX_RETRIES || res.status < 500) {",
    "      throw new Error(`Upload failed: ${res.status}`);",
    "    }",
    "    await sleep(250 * 2 ** attempt);",
    "  }",
    "}",
  ].join("\n"),
};

export const TEST_COMMAND = { command: "npm test", description: "Run the test suite" };
