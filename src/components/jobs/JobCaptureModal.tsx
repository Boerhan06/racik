"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  Check,
  ClipboardPaste,
  Copy,
  FileText,
  Loader2,
  Sparkles,
  Target,
  Upload,
  X,
} from "lucide-react";
import type { AnswerTemplate, MasterProfile } from "@/types";
import {
  extractCaptureFile,
  parseCapturedApplication,
  type DetectedFormQuestion,
} from "@/lib/job-capture";
import { FADE_TRANSITION, MODAL_TRANSITION } from "@/lib/motion";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui/primitives";

interface JobCaptureModalProps {
  open: boolean;
  onClose: () => void;
  profile: MasterProfile;
  answers: AnswerTemplate[];
  onApplyToEditor: (job: {
    company: string;
    role: string;
    jdText: string;
  }) => void;
  onNotify: (msg: string) => void;
}

export function JobCaptureModal({
  open,
  onClose,
  profile,
  answers,
  onApplyToEditor,
  onNotify,
}: JobCaptureModalProps) {
  const [rawText, setRawText] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [questions, setQuestions] = useState<DetectedFormQuestion[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const runParse = (text: string) => {
    const parsed = parseCapturedApplication(text, profile, answers);
    setCompany(parsed.company);
    setRole(parsed.role);
    setLocation(parsed.location);
    setQuestions(parsed.questions);
    return parsed;
  };

  const handleFile = async (file: File) => {
    setExtracting(true);
    if (file.type.startsWith("image/")) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
    } else {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }

    try {
      const extracted = await extractCaptureFile(file);
      const combined = rawText.trim()
        ? `${rawText.trim()}\n\n${extracted}`
        : extracted;
      setRawText(combined);
      const parsed = runParse(combined);
      onNotify(
        `Berhasil membaca ${file.name} (${parsed.questions.length} isian form terdeteksi).`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal membaca file/screenshot."
      );
    } finally {
      setExtracting(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            const imgFile = new File([blob], `screenshot-${Date.now()}.png`, {
              type: blob.type || "image/png",
            });
            void handleFile(imgFile);
            return;
          }
        }
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("paste", onPaste);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, rawText, profile, answers]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleCopyAnswer = async (q: DetectedFormQuestion) => {
    if (!q.answer.trim()) return;
    try {
      await navigator.clipboard.writeText(q.answer);
      setCopiedId(q.id);
      onNotify("Jawaban disalin ke clipboard.");
      setTimeout(() => setCopiedId((cur) => (cur === q.id ? null : cur)), 1800);
    } catch {
      onNotify("Gagal menyalin jawaban.");
    }
  };

  const handlePrepareCv = () => {
    const jd = rawText.trim();
    if (!jd) {
      onNotify("Tempel teks lowongan atau screenshot terlebih dahulu.");
      return;
    }
    onApplyToEditor({
      company: company.trim() || "Perusahaan Target",
      role: role.trim() || "Posisi Target",
      jdText: jd,
    });
    onClose();
  };

  const handleReset = () => {
    setRawText("");
    setCompany("");
    setRole("");
    setLocation("");
    setQuestions([]);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {open && (
        <motion.div
          key="job-capture-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FADE_TRANSITION}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#23263A]/35 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            key="job-capture-dialog"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={MODAL_TRANSITION}
            className="w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Card className="flex max-h-[88vh] flex-col overflow-hidden p-0">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-[#ECEEF5] bg-[#F7F8FC] px-6 py-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="lavender">
                      <Camera className="mr-1 h-3 w-3" />
                      OCR Offline + Parser Form
                    </Badge>
                    <Badge tone="mint">0% Halusinasi</Badge>
                  </div>
                  <h2 className="text-lg font-semibold text-[#23263A]">
                    Tangkap Lowongan & Isian Form (SS / Copas / PDF)
                  </h2>
                  <p className="text-xs text-[#6B7089]">
                    Tekan <strong className="text-[#23263A]">Ctrl+V</strong> untuk
                    menempel screenshot langsung, unggah gambar/PDF, atau copas teks
                    lowongan & pertanyaan form.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full p-1.5 text-[#6B7089] hover:bg-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Body */}
              <div className="grid flex-1 gap-5 overflow-y-auto p-6 lg:grid-cols-12">
                {/* Kolom Kiri: Input SS / File / Copas Teks */}
                <div className="space-y-3 lg:col-span-6">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,.docx,.txt,.md"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFile(file);
                      e.target.value = "";
                    }}
                  />

                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file) void handleFile(file);
                    }}
                    className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#C7CCF0] bg-[#F8F9FE] p-4 text-center"
                  >
                    {extracting ? (
                      <div className="flex items-center gap-2 py-2 text-xs font-medium text-[#4C5BD4]">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Membaca teks dari gambar/dokumen secara lokal...
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <Button
                            size="sm"
                            variant="soft"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Unggah SS / PDF
                          </Button>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#6B7089] border border-[#E7E8F0]">
                            <ClipboardPaste className="h-3 w-3 text-[#4C5BD4]" />
                            Atau Ctrl+V Screenshot di sini
                          </span>
                        </div>
                        {previewUrl && (
                          <img
                            src={previewUrl}
                            alt="Preview screenshot"
                            className="mt-1 max-h-28 rounded-xl border border-[#E7E8F0] object-contain"
                          />
                        )}
                      </>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#23263A]">
                        Teks Lowongan & Isian Form
                      </label>
                      <div className="flex items-center gap-1.5">
                        {rawText && (
                          <button
                            type="button"
                            onClick={handleReset}
                            className="text-[11px] font-medium text-[#6B7089] hover:text-[#23263A] cursor-pointer"
                          >
                            Bersihkan
                          </button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={!rawText.trim()}
                          onClick={() => {
                            const parsed = runParse(rawText);
                            onNotify(
                              `Analisis selesai (${parsed.questions.length} isian form terdeteksi).`
                            );
                          }}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Analisis Ulang
                        </Button>
                      </div>
                    </div>
                    <Textarea
                      rows={11}
                      placeholder="Tempel (Ctrl+V) detail lowongan, kualifikasi, atau daftar pertanyaan dari Google Form / LinkedIn / poster..."
                      value={rawText}
                      onChange={(e) => setRawText(e.target.value)}
                    />
                  </div>
                </div>

                {/* Kolom Kanan: Info Terdeteksi + Jawaban Form */}
                <div className="flex flex-col space-y-4 lg:col-span-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-[#6B7089]">
                        Perusahaan
                      </label>
                      <Input
                        placeholder="Misal: Kalbe Consumer Health"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-[#6B7089]">
                        Posisi / Role
                      </label>
                      <Input
                        placeholder="Misal: Software Developer Intern"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                      />
                    </div>
                  </div>

                  {location && (
                    <p className="rounded-xl bg-[#F7F8FC] px-3 py-2 text-xs text-[#6B7089]">
                      <strong className="text-[#23263A]">Lokasi/Mode:</strong>{" "}
                      {location}
                    </p>
                  )}

                  <div className="flex-1 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B7089]">
                        <FileText className="h-3.5 w-3.5 text-[#4C5BD4]" />
                        Isian & Pertanyaan Form Terdeteksi ({questions.length})
                      </h3>
                    </div>

                    {questions.length === 0 ? (
                      <div className="rounded-2xl border border-[#ECEEF5] bg-[#FAFAFD] p-4 text-xs leading-relaxed text-[#6B7089]">
                        Tempel teks/screenshot form lamaran lalu klik{" "}
                        <strong className="text-[#23263A]">Analisis Ulang</strong>.
                        Pertanyaan (seperti Email, LinkedIn, motivasi, atau notice
                        period) akan otomatis dicocokkan dengan Master Profile &
                        Bank Jawaban kamu.
                      </div>
                    ) : (
                      <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                        {questions.map((q) => (
                          <div
                            key={q.id}
                            className="rounded-2xl border border-[#E7E8F0] bg-white p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-semibold text-[#23263A]">
                                  {q.question}
                                </p>
                                <span className="text-[11px] text-[#6B7089]">
                                  {q.sourceLabel}
                                </span>
                              </div>
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={!q.answer.trim()}
                                onClick={() => void handleCopyAnswer(q)}
                              >
                                {copiedId === q.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-[#2E7D5B]" />
                                    Disalin
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    Salin
                                  </>
                                )}
                              </Button>
                            </div>
                            <Textarea
                              rows={q.kind === "fact" ? 1 : 3}
                              value={q.answer}
                              placeholder="Belum ada template cocok — tulis manual di sini..."
                              onChange={(e) => {
                                const val = e.target.value;
                                setQuestions((prev) =>
                                  prev.map((item) =>
                                    item.id === q.id
                                      ? { ...item, answer: val }
                                      : item
                                  )
                                );
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEEF5] bg-[#FAFAFD] px-6 py-4">
                <p className="text-xs text-[#6B7089]">
                  Semua teks diproses 100% lokal di perangkatmu tanpa API key.
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" onClick={onClose}>
                    Tutup
                  </Button>
                  <Button disabled={!rawText.trim()} onClick={handlePrepareCv}>
                    <Target className="h-4 w-4" />
                    Siapkan CV Khusus Lamaran Ini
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
