"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Download, RefreshCw, Sparkles } from "lucide-react";
import { isTauriRuntime } from "@/db/repository";
import {
  checkForAppUpdate,
  downloadAndInstallAppUpdate,
  FALLBACK_APP_VERSION,
  getCurrentAppVersion,
  type AppUpdateState,
} from "@/lib/updater";
import { SNAPPY_SPRING } from "@/lib/motion";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface AppUpdaterCardProps {
  onNotify: (msg: string) => void;
}

export function AppUpdaterCard({ onNotify }: AppUpdaterCardProps) {
  const [appVersion, setAppVersion] = useState(FALLBACK_APP_VERSION);
  const [state, setState] = useState<AppUpdateState>({ status: "idle" });
  const inTauri = isTauriRuntime();

  useEffect(() => {
    void getCurrentAppVersion().then(setAppVersion);
  }, []);

  const handleCheckUpdate = async () => {
    if (!inTauri) {
      onNotify("Auto-update aktif di aplikasi desktop Tauri (.exe/.msi).");
      return;
    }

    setState({ status: "checking" });
    try {
      const res = await checkForAppUpdate();
      if (!res.available) {
        setState({ status: "uptodate" });
        onNotify("Racik sudah versi terbaru.");
        return;
      }
      setState({
        status: "available",
        version: res.version,
        notes: res.notes,
      });
      onNotify(`Versi ${res.version} tersedia.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setState({ status: "error", message: msg });
      onNotify("Gagal memeriksa pembaruan.");
    }
  };

  const handleInstallUpdate = async () => {
    if (!inTauri || state.status !== "available") return;
    const targetVersion = state.version;
    setState({ status: "downloading", version: targetVersion, progress: 0 });

    try {
      const ok = await downloadAndInstallAppUpdate((pct) => {
        setState({
          status: "downloading",
          version: targetVersion,
          progress: pct,
        });
      });
      if (!ok) {
        setState({ status: "uptodate" });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setState({ status: "error", message: msg });
      onNotify("Gagal memasang pembaruan.");
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[18px] font-semibold text-[#23263A]">
            Pembaruan Aplikasi
          </h2>
          <Badge tone="lavender">v{appVersion}</Badge>
          {state.status === "uptodate" && <Badge tone="mint">Terbaru</Badge>}
          {state.status === "available" && (
            <Badge tone="mint">v{state.version} tersedia</Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {state.status === "available" ? (
            <Button size="sm" onClick={() => void handleInstallUpdate()}>
              <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              Pasang & Restart
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              disabled={
                state.status === "checking" || state.status === "downloading"
              }
              onClick={() => void handleCheckUpdate()}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  state.status === "checking" ? "animate-spin" : ""
                }`}
                strokeWidth={1.5}
              />
              {state.status === "checking" ? "Memeriksa..." : "Cek Update"}
            </Button>
          )}
        </div>
      </div>

      {state.status === "downloading" && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#6B7089]">
            <span>Mengunduh v{state.version}...</span>
            <span className="font-semibold text-[#4C5BD4]">
              {state.progress}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF0FF]">
            <motion.div
              initial={false}
              animate={{ scaleX: state.progress / 100 }}
              transition={SNAPPY_SPRING}
              className="h-full w-full origin-left rounded-full bg-[#4C5BD4]"
            />
          </div>
        </div>
      )}

      {state.status === "available" && state.notes && (
        <div className="flex items-start gap-2 rounded-[12px] bg-[#F7F7FB] px-3.5 py-2.5 text-xs text-[#23263A]">
          <Sparkles
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4C5BD4]"
            strokeWidth={1.5}
          />
          <p className="whitespace-pre-wrap leading-relaxed">{state.notes}</p>
        </div>
      )}

      {state.status === "error" && (
        <p className="rounded-[10px] bg-[#FFF1C2] px-3 py-2 text-xs text-[#7A5B00]">
          {state.message}
        </p>
      )}
    </Card>
  );
}
