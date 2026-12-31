import { isTauriRuntime } from "@/db/repository";

export const FALLBACK_APP_VERSION = "0.2.11";

export type AppUpdateState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "uptodate" }
  | { status: "available"; version: string; notes?: string }
  | { status: "downloading"; version: string; progress: number }
  | { status: "error"; message: string };

export async function getCurrentAppVersion(): Promise<string> {
  if (!isTauriRuntime()) return FALLBACK_APP_VERSION;
  try {
    const { getVersion } = await import("@tauri-apps/api/app");
    return await getVersion();
  } catch {
    return FALLBACK_APP_VERSION;
  }
}

export async function checkForAppUpdate(): Promise<
  { available: false } | { available: true; version: string; notes?: string }
> {
  if (!isTauriRuntime()) {
    return { available: false };
  }
  const { check } = await import("@tauri-apps/plugin-updater");
  const update = await check();
  if (!update) {
    return { available: false };
  }
  return {
    available: true,
    version: update.version,
    notes: update.body ?? undefined,
  };
}

export async function downloadAndInstallAppUpdate(
  onProgress: (pct: number) => void
): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  const { check } = await import("@tauri-apps/plugin-updater");
  const { relaunch } = await import("@tauri-apps/plugin-process");
  const update = await check();
  if (!update) return false;

  let downloaded = 0;
  let total = 0;
  await update.downloadAndInstall((event) => {
    if (event.event === "Started") {
      total = event.data.contentLength ?? 0;
    } else if (event.event === "Progress") {
      downloaded += event.data.chunkLength;
      const pct =
        total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : 50;
      onProgress(pct);
    } else if (event.event === "Finished") {
      onProgress(100);
    }
  });

  await relaunch();
  return true;
}
