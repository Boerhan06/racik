"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookmarkCheck,
  FileUp,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { ActiveJobDraft, KeywordReport } from "@/types";
import { readDocumentLines } from "@/lib/doc-reader";
import {
  FADE_TRANSITION,
  MODAL_TRANSITION,
  SNAPPY_SPRING,
  staggerContainer,
  staggerItem,
} from "@/lib/motion";
import { Badge, Button, Input, Textarea } from "@/components/ui/primitives";

interface JdDrawerProps {
  open: boolean;
  onClose: () => void;
  draft: ActiveJobDraft;
  onDraftChange: (next: ActiveJobDraft) => void;
  report: KeywordReport;
  onSaveVersion: () => void;
  saving: boolean;
  onNotify: (msg: string) => void;
}

export function JdDrawer({
  open,
  onClose,
  draft,
  onDraftChange,
  report,
  onSaveVersion,
  saving,
  onNotify,
}: JdDrawerProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, report.matchScore));
  const strokeOffset = circumference - (pct / 100) * circumference;

  const handleLoadFile = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const f = files[0];
      const data = await f.arrayBuffer();
      const lines = await readDocumentLines({ name: f.name, data });
      onDraftChange({ ...draft, jdText: lines.join("\n") });
      onNotify(`JD dimuat dari ${f.name}`);
    } catch (err) {
      onNotify(
        `Gagal membaca: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <AnimatePresence mode="wait">
      {open && (
        <motion.div
          key="jd-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FADE_TRANSITION}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="no-print fixed inset-0 z-40 flex justify-end bg-[#23263A]/25 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={MODAL_TRANSITION}
            className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-[var(--shadow-float)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E7E8F0] px-6 py-4">
              <h2 className="text-[18px] font-semibold text-[#23263A]">
                Sesuaikan Lowongan
              </h2>
              <Button
                size="icon"
                variant="ghost"
                onClick={onClose}
                aria-label="Tutup"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>

            {/* Konten */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Perusahaan
                  </label>
                  <Input
                    placeholder="PT Nusantara"
                    value={draft.company}
                    onChange={(e) =>
                      onDraftChange({ ...draft, company: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Posisi
                  </label>
                  <Input
                    placeholder="Data Engineer"
                    value={draft.role}
                    onChange={(e) =>
                      onDraftChange({ ...draft, role: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Job Description
                  </label>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".txt,.md,.docx,.pdf"
                    className="hidden"
                    onChange={(e) => void handleLoadFile(e.target.files)}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => fileRef.current?.click()}
                  >
                    <FileUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Muat File
                  </Button>
                </div>
                <Textarea
                  rows={6}
                  placeholder="Tempel deskripsi lowongan..."
                  value={draft.jdText}
                  onChange={(e) =>
                    onDraftChange({ ...draft, jdText: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Maks poin
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={20}
                    value={draft.maxBullets}
                    onChange={(e) =>
                      onDraftChange({
                        ...draft,
                        maxBullets: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Maks proyek
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={20}
                    value={draft.maxProjects}
                    onChange={(e) =>
                      onDraftChange({
                        ...draft,
                        maxProjects: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  className="flex-1"
                  onClick={() =>
                    onNotify(
                      draft.jdText.trim()
                        ? `Kecocokan ${report.matchScore}% (${report.matched.length}/${report.totalKeywords}).`
                        : "Tempel deskripsi lowongan dulu."
                    )
                  }
                >
                  <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                  Analisis
                </Button>
                {draft.jdText.trim() && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDraftChange({ ...draft, jdText: "" })}
                    title="Reset"
                  >
                    <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                )}
              </div>

              {/* Skor & Chip */}
              <div className="rounded-[16px] border border-[#E7E8F0] bg-[#F7F7FB] p-5 space-y-5">
                <div className="flex items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0">
                    <svg className="h-20 w-20 -rotate-90" viewBox="0 0 96 96">
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        fill="none"
                        stroke="#E7E8F0"
                        strokeWidth="8"
                      />
                      <motion.circle
                        cx="48"
                        cy="48"
                        r={radius}
                        fill="none"
                        stroke={pct >= 60 ? "#1F6B50" : "#4C5BD4"}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: strokeOffset }}
                        transition={SNAPPY_SPRING}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-base font-semibold text-[#23263A]">
                        {pct}%
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#23263A]">
                      Kecocokan JD
                    </p>
                    <p className="text-xs text-[#6B7089]">
                      {report.totalKeywords > 0
                        ? `${report.matched.length}/${report.totalKeywords} kata kunci cocok`
                        : "Belum ada JD"}
                    </p>
                  </div>
                </div>

                {report.totalKeywords > 0 && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#1F6B50]">
                        Sudah ada ({report.matched.length})
                      </p>
                      <motion.div
                        variants={staggerContainer}
                        initial="hidden"
                        animate="visible"
                        className="flex flex-wrap gap-1.5"
                      >
                        {report.matched.length > 0 ? (
                          report.matched.map((k) => (
                            <motion.span key={k} variants={staggerItem}>
                              <Badge tone="mint">{k}</Badge>
                            </motion.span>
                          ))
                        ) : (
                          <span className="text-xs text-[#9398B0]">—</span>
                        )}
                      </motion.div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#8A3D1C]">
                        Belum ada ({report.missing.length})
                      </p>
                      <motion.div
                        variants={staggerContainer}
                        initial="hidden"
                        animate="visible"
                        className="flex flex-wrap gap-1.5"
                      >
                        {report.missing.length > 0 ? (
                          report.missing.map((k) => (
                            <motion.span key={k} variants={staggerItem}>
                              <Badge tone="peach">{k}</Badge>
                            </motion.span>
                          ))
                        ) : (
                          <Badge tone="mint">Lengkap</Badge>
                        )}
                      </motion.div>
                    </div>

                    <div className="flex items-center gap-2 rounded-[10px] bg-white px-3 py-2 text-[11px] text-[#6B7089]">
                      <ShieldCheck
                        className="h-3.5 w-3.5 shrink-0 text-[#4C5BD4]"
                        strokeWidth={1.75}
                      />
                      <span>
                        Tambahkan hanya jika kamu memang punya pengalamannya.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-[#E7E8F0] px-6 py-4">
              <Button variant="secondary" onClick={onClose}>
                Tutup
              </Button>
              <Button onClick={onSaveVersion} disabled={saving}>
                <BookmarkCheck className="h-4 w-4" strokeWidth={1.5} />
                {saving ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
