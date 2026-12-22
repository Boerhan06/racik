"use client";

import { useEffect, useState } from "react";
import { Cloud, Copy, Download, LogOut, Minus, Square, X } from "lucide-react";
import { isTauriRuntime } from "@/db/repository";
import type { AppUpdateState } from "@/lib/updater";
import { RacikLogo } from "@/components/ui/RacikLogo";

interface TitleBarProps {
  activeScreenLabel: string;
  contextLabel?: string;
  userEmail?: string | null;
  onSignOut?: () => void;
  updateState?: AppUpdateState;
  onInstallUpdate?: () => void;
}

export function TitleBar({
  activeScreenLabel,
  contextLabel,
  userEmail,
  onSignOut,
  updateState,
  onInstallUpdate,
}: TitleBarProps) {
  const isDesktop = isTauriRuntime();
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!isDesktop) return;
    let unlisten: (() => void) | undefined;

    (async () => {
      try {
        const { getCurrentWindow } = await import("@tauri-apps/api/window");
        const appWindow = getCurrentWindow();
        setMaximized(await appWindow.isMaximized());
        unlisten = await appWindow.onResized(async () => {
          setMaximized(await appWindow.isMaximized());
        });
      } catch {
        // ignore if window API unavailable
      }
    })();

    return () => {
      if (unlisten) unlisten();
    };
  }, [isDesktop]);

  if (!isDesktop) return null;

  const handleMinimize = async () => {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await getCurrentWindow().minimize();
  };

  const handleToggleMaximize = async () => {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    const appWindow = getCurrentWindow();
    await appWindow.toggleMaximize();
    setMaximized(await appWindow.isMaximized());
  };

  const handleClose = async () => {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await getCurrentWindow().close();
  };

  return (
    <header className="no-print flex h-[38px] shrink-0 select-none items-center justify-between border-b border-[#E7E8F0] bg-white/95 backdrop-blur-md">
      {/* Kiri: Brand + Breadcrumb halaman aktif (draggable) */}
      <div
        data-tauri-drag-region
        onDoubleClick={() => void handleToggleMaximize()}
        className="flex h-full flex-1 items-center gap-2.5 pl-3.5 pr-4"
      >
        <RacikLogo className="pointer-events-none h-5 w-5 shrink-0 rounded-[6px]" />
        <span className="pointer-events-none text-xs font-semibold tracking-tight text-[#23263A]">
          Racik
        </span>
        <span className="pointer-events-none text-xs text-[#CBD0E4]">/</span>
        <span className="pointer-events-none text-xs font-medium text-[#6B7089]">
          {activeScreenLabel}
        </span>

        {contextLabel && (
          <span className="pointer-events-none ml-1 hidden max-w-[260px] truncate rounded-full bg-[#EEF0FF] px-2.5 py-0.5 text-[11px] font-medium text-[#4C5BD4] sm:inline-block">
            {contextLabel}
          </span>
        )}
      </div>

      {/* Kanan: Tombol Update (jika ada versi baru) + Akun Google + kontrol window Windows 11 */}
      <div className="flex h-full items-center">
        {updateState?.status === "available" && onInstallUpdate && (
          <button
            type="button"
            onClick={onInstallUpdate}
            className="mr-2 inline-flex items-center gap-1.5 rounded-full bg-[#4C5BD4] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-[#3B49C2] cursor-pointer"
            title={`Pasang pembaruan v${updateState.version}`}
          >
            <Download className="h-3 w-3" strokeWidth={2} />
            Update v{updateState.version}
          </button>
        )}

        {updateState?.status === "downloading" && (
          <span className="mr-2 inline-flex items-center gap-1.5 rounded-full bg-[#EEF0FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4C5BD4]">
            Mengunduh {updateState.progress}%
          </span>
        )}

        <div
          data-tauri-drag-region
          className="hidden h-full items-center gap-2 pr-3 md:flex"
        >
          {userEmail ? (
            <>
              <span className="pointer-events-none inline-flex max-w-[180px] items-center gap-1.5 truncate rounded-full bg-[#EEF0FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#4C5BD4]">
                <Cloud className="h-3 w-3 shrink-0" />
                <span className="truncate">{userEmail}</span>
              </span>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Keluar dari akun Google"
                  className="inline-flex items-center gap-1 rounded-full border border-[#E7E8F0] bg-white px-2 py-0.5 text-[10px] font-medium text-[#6B7089] hover:border-[#FCA5A5] hover:text-[#B91C1C] cursor-pointer"
                >
                  <LogOut className="h-2.5 w-2.5" />
                  Keluar
                </button>
              )}
            </>
          ) : (
            <span className="pointer-events-none inline-flex items-center gap-1.5 rounded-full bg-[#CFF1E3]/70 px-2.5 py-0.5 text-[10px] font-semibold text-[#1F6B50]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1F6B50]" />
              Lokal · Offline
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleMinimize()}
          aria-label="Perkecil jendela"
          className="flex h-full w-11 items-center justify-center text-[#6B7089] transition-colors hover:bg-[#F2F3F9] hover:text-[#23263A] cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => void handleToggleMaximize()}
          aria-label={maximized ? "Pulihkan ukuran" : "Maksimalkan jendela"}
          className="flex h-full w-11 items-center justify-center text-[#6B7089] transition-colors hover:bg-[#F2F3F9] hover:text-[#23263A] cursor-pointer"
        >
          {maximized ? (
            <Copy className="h-3 w-3" strokeWidth={1.75} />
          ) : (
            <Square className="h-3 w-3" strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleClose()}
          aria-label="Tutup aplikasi"
          className="flex h-full w-12 items-center justify-center text-[#6B7089] transition-colors hover:bg-[#E81123] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
}
