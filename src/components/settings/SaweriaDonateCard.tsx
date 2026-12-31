"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Coffee,
  Copy,
  ExternalLink,
  Heart,
  Scale,
  X,
} from "lucide-react";
import { openExternalJobUrl } from "@/lib/job-search";
import { FADE_TRANSITION, MODAL_TRANSITION } from "@/lib/motion";
import { Badge, Button, Card } from "@/components/ui/primitives";

export const SAWERIA_URL = "https://saweria.co/Boerhan06";

interface SaweriaProps {
  onNotify: (msg: string) => void;
}

export function SaweriaDonateCard({ onNotify }: SaweriaProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SAWERIA_URL);
      setCopied(true);
      onNotify("Link Saweria disalin.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify("Gagal menyalin link.");
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#F3EEF9]/65 via-[#F3EEF9]/45 to-[#F3EEF9]/55 px-5 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-white text-[#6D28D9] shadow-[var(--shadow-control)]">
            <Coffee className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#1B0F2E]">
                Dukung Racik via Saweria
              </h2>
              <Badge tone="mint">
                <Scale className="h-3 w-3" strokeWidth={1.75} />
                Lisensi MIT
              </Badge>
            </div>
            <p className="text-xs text-[#5C4D73]">
              Gratis, 100% offline, tanpa iklan. Dukung pengembangan fitur baru lewat Saweria.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => void handleCopy()}>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#6D28D9]" strokeWidth={2} />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            {copied ? "Tersalin" : "Salin Link"}
          </Button>
          <Button
            size="sm"
            onClick={() => void openExternalJobUrl(SAWERIA_URL)}
            className="bg-[#F3EEF9] text-[#6D28D9] hover:bg-[#FFE699] shadow-[var(--shadow-control)]"
          >
            <Heart className="h-3.5 w-3.5 fill-[#6D28D9] text-[#6D28D9]" />
            Traktir via Saweria
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function SaweriaDonateModal({
  open,
  onClose,
  onNotify,
}: SaweriaProps & { open: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SAWERIA_URL);
      setCopied(true);
      onNotify("Link Saweria disalin.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify("Gagal menyalin link.");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FADE_TRANSITION}
          onClick={onClose}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1B0F2E]/35 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={MODAL_TRANSITION}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md"
          >
            <Card className="overflow-hidden shadow-[var(--shadow-float)]">
              <div className="flex items-center justify-between bg-gradient-to-r from-[#F3EEF9]/75 via-[#F3EEF9]/55 to-[#F3EEF9]/65 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-white text-[#6D28D9] shadow-[var(--shadow-control)]">
                    <Coffee className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#1B0F2E]">
                      Dukung Racik
                    </h2>
                    <p className="text-[11px] text-[#5C4D73]">
                      Open-source · Lisensi MIT
                    </p>
                  </div>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={onClose}
                  aria-label="Tutup"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs leading-relaxed text-[#5C4D73]">
                  Racik selalu gratis dan 100% offline. Kalau aplikasi ini membantumu menyusun CV dan melamar kerja, kamu bisa dukung pengembangannya lewat Saweria.
                </p>

                <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E6DDF2] bg-[#FAF8FD] px-3.5 py-2.5">
                  <span className="truncate font-mono text-xs text-[#1B0F2E]">
                    {SAWERIA_URL}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[8px] bg-white px-2.5 py-1 text-[11px] font-medium text-[#6D28D9] shadow-[var(--shadow-control)] hover:bg-[#F3EEF9] cursor-pointer"
                  >
                    {copied ? (
                      <Check className="h-3 w-3 text-[#6D28D9]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copied ? "Disalin" : "Salin"}
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button variant="secondary" size="sm" onClick={onClose}>
                    Nanti Saja
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      void openExternalJobUrl(SAWERIA_URL);
                      onClose();
                    }}
                    className="bg-[#F3EEF9] text-[#6D28D9] hover:bg-[#FFE699] shadow-[var(--shadow-control)]"
                  >
                    <Heart className="h-3.5 w-3.5 fill-[#6D28D9] text-[#6D28D9]" />
                    Buka Saweria
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
