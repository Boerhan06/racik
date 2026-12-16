"use client";

import { useEffect, useState } from "react";
import { Copy, Minus, Square, X } from "lucide-react";
import { isTauriRuntime } from "@/db/repository";
import { RacikLogo } from "@/components/ui/RacikLogo";

interface TitleBarProps {
  activeScreenLabel: string;
  contextLabel?: string;
}

export function TitleBar({ activeScreenLabel, contextLabel }: TitleBarProps) {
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

      {/* Kanan: Badge status lokal + kontrol window Windows 11 */}
      <div className="flex h-full items-center">
        <div
          data-tauri-drag-region
          className="hidden h-full items-center pr-3 md:flex"
        >
          <span className="pointer-events-none inline-flex items-center gap-1.5 rounded-full bg-[#CFF1E3]/70 px-2.5 py-0.5 text-[10px] font-semibold text-[#1F6B50]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1F6B50]" />
            Lokal · Offline
          </span>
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
