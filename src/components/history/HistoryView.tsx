import { useState } from "react";
import { ArrowUpRight, Download, History, Trash2 } from "lucide-react";
import type { JobApplication } from "@/types";
import { generateDocxBytes } from "@/lib/export-docx";
import { saveBinaryFile } from "@/lib/file-io";
import { formatShortDate } from "@/lib/utils";
import { CvPreview } from "@/components/export/CvPreview";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface HistoryViewProps {
  applications: JobApplication[];
  onLoadToTailor: (app: JobApplication) => void;
  onDelete: (id: string) => Promise<void>;
  onNotify: (message: string) => void;
}

export function HistoryView({
  applications,
  onLoadToTailor,
  onDelete,
  onNotify,
}: HistoryViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    applications[0]?.id ?? null
  );

  const selected =
    applications.find((a) => a.id === selectedId) ?? applications[0] ?? null;

  const handleExportSnapshot = async (app: JobApplication) => {
    try {
      const bytes = await generateDocxBytes(
        app.tailoredSnapshot,
        app.templateId
      );
      const slug = `${app.company}-${app.role}`
        .replace(/[^a-zA-Z0-9-]+/g, "_")
        .slice(0, 60);
      const saved = await saveBinaryFile(
        `CV-${slug}.docx`,
        bytes,
        "Dokumen Word",
        ["docx"]
      );
      if (saved) onNotify(`Snapshot CV disimpan ke ${saved}`);
    } catch (err) {
      onNotify(
        `Gagal ekspor: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-stone-900">
          Riwayat Lamaran
        </h1>
        <p className="text-sm text-stone-500">
          Arsip snapshot CV dan kata kunci JD per perusahaan yang pernah kamu
          racik.
        </p>
      </div>

      {applications.length === 0 ? (
        <Card className="p-12 text-center space-y-2">
          <History className="mx-auto h-8 w-8 text-stone-300" />
          <p className="text-sm font-medium text-stone-700">
            Belum ada riwayat lamaran tersimpan
          </p>
          <p className="text-xs text-stone-500">
            Racik CV untuk sebuah lowongan di tab <strong>Racik CV</strong> lalu
            klik <strong>Simpan Riwayat</strong>.
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* List */}
          <div className="space-y-2.5 lg:col-span-4">
            {applications.map((app) => {
              const active = selected?.id === app.id;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => setSelectedId(app.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-teal-600 bg-teal-50/40"
                      : "border-stone-200 bg-white hover:bg-stone-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-stone-900">
                        {app.company}
                      </p>
                      <p className="text-xs text-stone-600">{app.role}</p>
                    </div>
                    {app.matchReport.totalKeywords > 0 && (
                      <Badge tone="accent">{app.matchReport.matchScore}%</Badge>
                    )}
                  </div>
                  <p className="mt-2 text-[11px] text-stone-400">
                    {formatShortDate(app.updatedAt)} ·{" "}
                    {app.templateId === "modern" ? "Modern Bersih" : "Klasik ATS"}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detail Snapshot */}
          {selected && (
            <div className="space-y-4 lg:col-span-8">
              <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-stone-900">
                    {selected.company} — {selected.role}
                  </h2>
                  <p className="text-xs text-stone-500">
                    Disimpan {formatShortDate(selected.updatedAt)} · Cocok{" "}
                    {selected.matchReport.matched.length}/
                    {selected.matchReport.totalKeywords} kata kunci JD
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => onLoadToTailor(selected)}
                  >
                    <ArrowUpRight className="h-4 w-4" />
                    Muat ke Racik CV
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleExportSnapshot(selected)}
                  >
                    <Download className="h-4 w-4" />
                    Ekspor DOCX
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => onDelete(selected.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>

              <CvPreview
                profile={selected.tailoredSnapshot}
                templateId={selected.templateId}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
