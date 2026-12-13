"use client";

import { useRef, useState, type DragEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  File,
  FileCode2,
  FileText,
  FileUp,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { MasterProfile } from "@/types";
import {
  extractFromDocuments,
  readDocumentLines,
  type RawDocumentInput,
} from "@/lib/doc-reader";
import { saveTextFile } from "@/lib/file-io";
import { profileFromMarkdown, profileToMarkdown } from "@/lib/markdown";
import {
  popItemVariants,
  SNAPPY_SPRING,
  VIEWPORT_ONCE,
} from "@/lib/motion";
import { PastelBlobEmpty } from "@/components/ui/PastelBlob";
import { Badge, Button, Card, Toggle } from "@/components/ui/primitives";

interface QueuedDoc {
  id: string;
  name: string;
  size: number;
  data: ArrayBuffer;
  status: "ready" | "warning" | "error";
  note?: string;
}

interface ImportViewProps {
  profile: MasterProfile;
  onProfileMerged: (next: MasterProfile) => void;
  onNotify: (msg: string) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function fileIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".md") || lower.endsWith(".txt")) return FileCode2;
  if (lower.endsWith(".docx") || lower.endsWith(".pdf")) return FileText;
  return File;
}

export function ImportView({
  profile,
  onProfileMerged,
  onNotify,
}: ImportViewProps) {
  const [queue, setQueue] = useState<QueuedDoc[]>([]);
  const [dragging, setDragging] = useState(false);
  const [mergeWithExisting, setMergeWithExisting] = useState(true);
  const [processing, setProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const addFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const incoming: QueuedDoc[] = [];
    for (const f of Array.from(fileList)) {
      const data = await f.arrayBuffer();
      const id = `${f.name}-${f.size}-${Date.now()}-${Math.random()}`;
      let status: QueuedDoc["status"] = "ready";
      let note: string | undefined;

      try {
        const lines = await readDocumentLines({ name: f.name, data });
        if (lines.length === 0) {
          status = "warning";
          note = "Tanpa lapisan teks";
        }
      } catch (err) {
        status = "error";
        note = err instanceof Error ? err.message : "Gagal dibaca";
      }

      incoming.push({
        id,
        name: f.name,
        size: f.size,
        data,
        status,
        note,
      });
    }

    setQueue((prev) => [...prev, ...incoming]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void addFiles(e.dataTransfer.files);
  };

  const handleMergeToMaster = async () => {
    const validDocs: RawDocumentInput[] = queue
      .filter((q) => q.status === "ready")
      .map((q) => ({ name: q.name, data: q.data }));

    if (validDocs.length === 0) {
      onNotify("Pilih minimal 1 dokumen terbaca.");
      return;
    }

    setProcessing(true);
    try {
      const hasExisting =
        mergeWithExisting &&
        (Boolean(profile.name.trim()) ||
          Object.keys(profile.sections).length > 0);
      const res = await extractFromDocuments(
        validDocs,
        hasExisting ? profile : undefined
      );
      onProfileMerged({ ...res.profile, id: profile.id });
      onNotify(`${res.filesProcessed} dokumen dirapikan ke Master CV.`);
      setQueue([]);
    } catch (err) {
      onNotify(
        `Gagal merapikan: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleImportBackup = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const f = files[0];
    try {
      const text = await f.text();
      if (f.name.toLowerCase().endsWith(".json")) {
        const parsed = JSON.parse(text) as MasterProfile;
        if (!parsed?.sections) throw new Error("Format JSON tidak valid.");
        onProfileMerged({ ...parsed, id: profile.id });
        onNotify("Backup JSON dimuat.");
      } else {
        const parsed = profileFromMarkdown(text);
        onProfileMerged({ ...parsed, id: profile.id });
        onNotify("File master.md dimuat.");
      }
    } catch (err) {
      onNotify(
        `Gagal memuat: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = "";
    }
  };

  const scanWarnings = queue.filter((q) => q.status === "warning");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] font-semibold tracking-tight text-[#23263A]">
          Import Dokumen
        </h1>

        <div className="flex items-center gap-2">
          <input
            ref={backupInputRef}
            type="file"
            accept=".md,.json"
            className="hidden"
            onChange={(e) => void handleImportBackup(e.target.files)}
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => backupInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
            Buka Backup
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              const saved = await saveTextFile(
                "master.md",
                profileToMarkdown(profile),
                "Markdown",
                ["md"]
              );
              if (saved) onNotify(`Disimpan ke ${saved}`);
            }}
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
            Unduh MD
          </Button>
        </div>
      </div>

      {/* Dropzone dengan spring feedback */}
      <motion.div
        animate={{ scale: dragging ? 1.01 : 1 }}
        transition={SNAPPY_SPRING}
      >
        <Card
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed p-10 text-center transition-colors ${
            dragging
              ? "border-[#4C5BD4] bg-[#EEF0FF]/70"
              : "border-[#D5D9EE] bg-white hover:border-[#AAB6FF]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".docx,.pdf,.txt,.md"
            className="hidden"
            onChange={(e) => void addFiles(e.target.files)}
          />

          <div className="mx-auto max-w-sm space-y-4">
            <PastelBlobEmpty variant="upload" />
            <div className="space-y-2">
              <p className="text-base font-semibold text-[#23263A]">
                Tarik dokumen ke sini
              </p>
              <div className="flex justify-center gap-1.5">
                <Badge>.docx</Badge>
                <Badge>.pdf</Badge>
                <Badge>.txt</Badge>
                <Badge>.md</Badge>
              </div>
            </div>
            <Button onClick={() => fileInputRef.current?.click()}>
              <FileUp className="h-4 w-4" strokeWidth={1.5} />
              Pilih File
            </Button>
          </div>
        </Card>
      </motion.div>

      {/* Peringatan PDF scan */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SNAPPY_SPRING}
        className="flex items-center gap-2.5 rounded-[12px] bg-[#FFF1C2] px-4 py-3 text-xs font-medium text-[#7A5B00]"
      >
        <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
        <span>
          {scanWarnings.length > 0
            ? `${scanWarnings.length} PDF hasil scan tidak terbaca. Gunakan .docx atau PDF teks.`
            : "PDF hasil scan tidak terbaca offline. Gunakan .docx atau PDF teks."}
        </span>
      </motion.div>

      {/* Daftar File dengan AnimatePresence popLayout */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={SNAPPY_SPRING}
      >
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[18px] font-semibold text-[#23263A]">
                Daftar File
              </h2>
              <Badge tone="lavender">{queue.length}</Badge>
            </div>

            <Toggle
              checked={mergeWithExisting}
              onChange={setMergeWithExisting}
              label="Gabung Master CV"
            />
          </div>

          {queue.length === 0 ? (
            <div className="rounded-[12px] bg-[#F7F7FB] px-4 py-6 text-center text-sm text-[#6B7089]">
              Belum ada file dipilih.
            </div>
          ) : (
            <div className="divide-y divide-[#E7E8F0] rounded-[14px] border border-[#E7E8F0] overflow-hidden">
              <AnimatePresence mode="popLayout">
                {queue.map((item) => {
                  const Icon = fileIcon(item.name);
                  return (
                    <motion.div
                      key={item.id}
                      layout
                      variants={popItemVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#EEF0FF] text-[#4C5BD4]">
                          <Icon className="h-4 w-4" strokeWidth={1.5} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#23263A]">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#6B7089]">
                            {formatFileSize(item.size)}
                            {item.note ? ` · ${item.note}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.status === "ready" && (
                          <Badge tone="mint">
                            <CheckCircle2
                              className="h-3 w-3"
                              strokeWidth={1.75}
                            />
                            Terbaca
                          </Badge>
                        )}
                        {item.status === "warning" && (
                          <Badge tone="butter">PDF Scan</Badge>
                        )}
                        {item.status === "error" && (
                          <Badge tone="rose">Gagal</Badge>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setQueue((prev) =>
                              prev.filter((q) => q.id !== item.id)
                            )
                          }
                          aria-label={`Hapus ${item.name}`}
                        >
                          <Trash2
                            className="h-4 w-4 text-[#9398B0]"
                            strokeWidth={1.5}
                          />
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={queue.length === 0}
              onClick={() => setQueue([])}
            >
              Kosongkan
            </Button>
            <Button
              size="lg"
              disabled={
                processing ||
                queue.filter((q) => q.status === "ready").length === 0
              }
              onClick={handleMergeToMaster}
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.5} />
              {processing ? "Memproses..." : "Rapikan CV"}
            </Button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
