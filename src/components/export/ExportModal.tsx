"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, FileText, Printer, X } from "lucide-react";
import type { CvFontId, MasterProfile, TemplateId } from "@/types";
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
  defaultFileName,
  onNotify,
}: ExportModalProps) {
  const [format, setFormat] = useState<"docx" | "pdf">("docx");
  const [fileName, setFileName] = useState(defaultFileName);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (open) setFileName(defaultFileName);
  }, [open, defaultFileName]);

  const templateMeta =
    CV_TEMPLATES.find((t) => t.id === templateId) ?? CV_TEMPLATES[0];
  const fontMeta = getFontOption(fontId);

  const handleDownload = async () => {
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
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#23263A]/30 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_TRANSITION}
            className="w-full max-w-md"
          >
            <Card className="w-full p-6 shadow-[var(--shadow-float)] space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-semibold text-[#23263A]">
                    Export CV
                  </h2>
                  <Badge tone="lavender">A4</Badge>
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
                      ? "border-[#4C5BD4] bg-[#EEF0FF]/70"
                      : "border-[#E7E8F0] bg-white hover:bg-[#F7F7FB]"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <FileText
                      className="h-5 w-5 text-[#4C5BD4]"
                      strokeWidth={1.5}
                    />
                    <Badge tone="mint">ATS</Badge>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#23263A]">DOCX</p>
                    <p className="text-[11px] text-[#6B7089]">Word siap edit</p>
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
                      ? "border-[#4C5BD4] bg-[#EEF0FF]/70"
                      : "border-[#E7E8F0] bg-white hover:bg-[#F7F7FB]"
                  }`}
                >
                  <Printer
                    className="h-5 w-5 text-[#4C5BD4]"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#23263A]">PDF</p>
                    <p className="text-[11px] text-[#6B7089]">Siap kirim A4</p>
                  </div>
                </motion.button>
              </div>

              {/* Nama file */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#6B7089]">
                  Nama File
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="CV-Nama"
                  />
                  <span className="text-xs font-medium text-[#6B7089]">
                    .{format}
                  </span>
                </div>
              </div>

              {/* Ringkasan */}
              <div className="flex flex-wrap items-center gap-2 rounded-[12px] bg-[#F7F7FB] px-3.5 py-2.5 text-xs text-[#6B7089]">
                <span
                  className="h-3 w-3 rounded-full border border-white shadow-xs"
                  style={{ backgroundColor: accentHex }}
                />
                <strong className="text-[#23263A]">{templateMeta.name}</strong>
                <span>·</span>
                <span>{fontMeta.label}</span>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>
                  Batal
                </Button>
                <Button onClick={handleDownload} disabled={exporting}>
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
