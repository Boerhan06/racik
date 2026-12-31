"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  ShieldAlert,
  X,
} from "lucide-react";
import type { CvFontId, CvLanguage, MasterProfile, TemplateId } from "@/types";
import { runAtsAudit } from "@/lib/ats-audit";
import { generateDocxBytes } from "@/lib/export-docx";
import { saveBinaryFile } from "@/lib/file-io";
import {
  FADE_TRANSITION,
  MODAL_TRANSITION,
  SNAPPY_SPRING,
} from "@/lib/motion";
import { CV_TEMPLATES, getFontOption } from "@/lib/templates";
import { Badge, Button, Card, Input } from "@/components/ui/primitives";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  profile: MasterProfile;
  templateId: TemplateId;
  accentHex: string;
  fontId: CvFontId;
  language: CvLanguage;
  onLanguageChange: (lang: CvLanguage) => void;
  defaultFileName: string;
  onNotify: (msg: string) => void;
}

export function ExportModal({
  open,
  onClose,
  profile,
  templateId,
  accentHex,
  fontId,
  language,
  onLanguageChange,
  defaultFileName,
  onNotify,
}: ExportModalProps) {
  const [format, setFormat] = useState<"docx" | "pdf">("docx");
  const [fileName, setFileName] = useState(defaultFileName);
  const [exporting, setExporting] = useState(false);
  const [overrideGate, setOverrideGate] = useState(false);

  useEffect(() => {
    if (open) {
      setFileName(defaultFileName);
      setOverrideGate(false);
    }
  }, [open, defaultFileName]);

  const audit = useMemo(
    () => runAtsAudit(profile, templateId),
    [profile, templateId]
  );
  const blocked = !audit.passed && !overrideGate;

  const templateMeta =
    CV_TEMPLATES.find((t) => t.id === templateId) ?? CV_TEMPLATES[0];
  const fontMeta = getFontOption(fontId);

  const handleDownload = async () => {
    if (blocked) {
      onNotify("Perbaiki error ATS dulu atau aktifkan konfirmasi override.");
      return;
    }

    const cleanName =
      fileName.trim().replace(/\.(docx|pdf)$/i, "") || "CV-Racik";

    if (format === "pdf") {
      onClose();
      setTimeout(() => {
        window.print();
      }, 180);
      onNotify("Pilih 'Save as PDF' ukuran A4.");
      return;
    }

    setExporting(true);
    try {
      const bytes = await generateDocxBytes(profile, {
        templateId,
        accentHex,
        fontId,
        language,
      });
      const saved = await saveBinaryFile(
        `${cleanName}.docx`,
        bytes,
        "Dokumen Word",
        ["docx"]
      );
      if (saved) {
        onNotify(`Diunduh: ${saved}`);
        onClose();
      }
    } catch (err) {
      onNotify(
        `Gagal ekspor: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {open && (
        <motion.div
          key="export-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FADE_TRANSITION}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1B0F2E]/30 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_TRANSITION}
            className="w-full max-w-lg"
          >
            <Card className="w-full max-h-[90vh] overflow-y-auto p-6 shadow-[var(--shadow-float)] space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-semibold text-[#1B0F2E]">
                    Export CV
                  </h2>
                  <Badge tone="lavender">A4</Badge>
                  <Badge tone={audit.passed ? "mint" : "rose"}>
                    ATS {audit.score}%
                  </Badge>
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

              {/* Gerbang ATS Self-Test */}
              <div
                className={`rounded-[14px] p-4 space-y-2.5 ${
                  audit.passed
                    ? "bg-[#F3EEF9]/60 text-[#6D28D9]"
                    : "bg-[#F3EEF9]/50 text-[#6D28D9]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    {audit.passed ? (
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                    ) : (
                      <ShieldAlert className="h-4 w-4" strokeWidth={1.75} />
                    )}
                    {audit.passed
                      ? "Lolos ATS Self-Test"
                      : `${audit.errors.length} Error Kritis ATS (Export Diblokir)`}
                  </span>
                  <span>~{audit.estimatedPages} hal</span>
                </div>

                {audit.errors.length > 0 && (
                  <ul className="list-disc pl-4 space-y-1 text-xs">
                    {audit.errors.slice(0, 5).map((err) => (
                      <li key={err.id}>
                        <strong>{err.category}:</strong> {err.message}
                      </li>
                    ))}
                  </ul>
                )}

                {audit.warnings.length > 0 && (
                  <div className="rounded-[10px] bg-[#F3EEF9] px-3 py-2 text-xs text-[#6D28D9] space-y-1">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Catatan ({audit.warnings.length})
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {audit.warnings.slice(0, 3).map((w) => (
                        <li key={w.id}>{w.message}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {!audit.passed && (
                  <label className="flex items-center gap-2 pt-1 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={overrideGate}
                      onChange={(e) => setOverrideGate(e.target.checked)}
                      className="rounded border-[#6D28D9]/40"
                    />
                    <span>Saya sudah review dan tetap ingin export</span>
                  </label>
                )}
              </div>

              {/* Bahasa Heading Tunggal */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#5C4D73]">
                  Bahasa Heading CV
                </span>
                <div className="flex rounded-full border border-[#E6DDF2] bg-[#FAF8FD] p-0.5">
                  {(
                    [
                      { id: "en", label: "English (ATS)" },
                      { id: "id", label: "Indonesia" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onLanguageChange(opt.id)}
                      className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                        language === opt.id
                          ? "bg-[#6D28D9] text-white"
                          : "text-[#5C4D73]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Format */}
              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SNAPPY_SPRING}
                  onClick={() => setFormat("docx")}
                  className={`flex flex-col items-start gap-2 rounded-[14px] border p-3.5 text-left transition-colors cursor-pointer ${
                    format === "docx"
                      ? "border-[#6D28D9] bg-[#F3EEF9]/70"
                      : "border-[#E6DDF2] bg-white hover:bg-[#FAF8FD]"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <FileText
                      className="h-5 w-5 text-[#6D28D9]"
                      strokeWidth={1.5}
                    />
                    <Badge tone="mint">ATS</Badge>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1B0F2E]">DOCX</p>
                    <p className="text-[11px] text-[#5C4D73]">Word siap edit</p>
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SNAPPY_SPRING}
                  onClick={() => setFormat("pdf")}
                  className={`flex flex-col items-start gap-2 rounded-[14px] border p-3.5 text-left transition-colors cursor-pointer ${
                    format === "pdf"
                      ? "border-[#6D28D9] bg-[#F3EEF9]/70"
                      : "border-[#E6DDF2] bg-white hover:bg-[#FAF8FD]"
                  }`}
                >
                  <Printer
                    className="h-5 w-5 text-[#6D28D9]"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1B0F2E]">PDF</p>
                    <p className="text-[11px] text-[#5C4D73]">Siap kirim A4</p>
                  </div>
                </motion.button>
              </div>

              {/* Nama file */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#5C4D73]">
                  Nama File
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="Burhan_Abdur_Rahman_CV"
                  />
                  <span className="text-xs font-medium text-[#5C4D73]">
                    .{format}
                  </span>
                </div>
              </div>

              {/* Ringkasan */}
              <div className="flex flex-wrap items-center gap-2 rounded-[12px] bg-[#FAF8FD] px-3.5 py-2.5 text-xs text-[#5C4D73]">
                <span
                  className="h-3 w-3 rounded-full border border-white shadow-xs"
                  style={{ backgroundColor: accentHex }}
                />
                <strong className="text-[#1B0F2E]">{templateMeta.name}</strong>
                <span>·</span>
                <span>{fontMeta.label}</span>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>
                  Batal
                </Button>
                <Button
                  onClick={handleDownload}
                  disabled={exporting || blocked}
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  {exporting ? "Menyiapkan..." : "Unduh"}
                </Button>
              </div>
            </Card>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
