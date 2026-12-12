import { isTauriRuntime } from "@/db/repository";

export async function saveBinaryFile(
  defaultFileName: string,
  bytes: Uint8Array,
  filterName: string,
  extensions: string[]
): Promise<string | null> {
  if (isTauriRuntime()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const { writeFile } = await import("@tauri-apps/plugin-fs");
    const targetPath = await save({
      defaultPath: defaultFileName,
      filters: [{ name: filterName, extensions }],
    });
    if (!targetPath) return null;
    await writeFile(targetPath, bytes);
    return targetPath;
  }

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = defaultFileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return defaultFileName;
}

export async function saveTextFile(
  defaultFileName: string,
  content: string,
  filterName: string,
  extensions: string[]
): Promise<string | null> {
  const bytes = new TextEncoder().encode(content);
  return saveBinaryFile(defaultFileName, bytes, filterName, extensions);
}
