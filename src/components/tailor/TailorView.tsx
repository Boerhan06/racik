import { useMemo, useRef, useState } from "react";
import {
  BookmarkCheck,
  CheckCircle2,
  Download,
  Eye,
  FileUp,
  Printer,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type {
  JobApplication,
  MasterProfile,
  TailoredResult,
  TemplateId,
} from "@/types";
import { readDocumentLines } from "@/lib/doc-reader";
import { generateDocxBytes } from "@/lib/export-docx";
import { saveBinaryFile } from "@/lib/file-io";
import { orderedSectionNames } from "@/lib/parser";
import { tailorProfile } from "@/lib/tailor";
import { createId, nowIso } from "@/lib/utils";
import { CvPreview } from "@/components/export/CvPreview";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui/primitives";

export interface ActiveJobDraft {
  id: string | null;
  company: string;
  role: string;
  jdText: string;
  maxBullets: number;
  maxProjects: number;
  templateId: TemplateId;
  excludedIds: string[];
}

interface TailorViewProps {
  profile: MasterProfile;
  draft: ActiveJobDraft;
  onDraftChange: (next: ActiveJobDraft) => void;
  onSaveApplication: (app: JobApplication) => Promise<void>;
  onNotify: (message: string) => void;
}

export function TailorView({
  profile,
  draft,
  onDraftChange,
  onSaveApplication,
  onNotify,
}: TailorViewProps) {
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const jdFileRef = useRef<HTMLInputElement>(null);

  const tailored: TailoredResult = useMemo(
    () =>
      tailorProfile(profile, draft.jdText, {
        maxBullets: draft.maxBullets,
        maxProjects: draft.maxProjects,
        excludedIds: draft.excludedIds,
      }),
    [
      profile,
      draft.jdText,
      draft.maxBullets,
      draft.maxProjects,
      draft.excludedIds,
    ]
  );

  // Hitung skor semua bullet (tanpa filter excluded) agar pengguna bisa mencentang ulang item yang disembunyikan
  const allScores = useMemo(
    () => tailorProfile(profile, draft.jdText, { maxBullets: 0, maxProjects: 0 }),
    [profile, draft.jdText]
  );

  const excludedSet = useMemo(
    () => new Set(draft.excludedIds),
    [draft.excludedIds]
  );

  const toggleExclude = (id: string) => {
    const next = new Set(draft.excludedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onDraftChange({ ...draft, excludedIds: [...next] });
  };

  const handleLoadJdFile = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const f = files[0];
      const data = await f.arrayBuffer();
      const lines = await readDocumentLines({ name: f.name, data });
      onDraftChange({ ...draft, jdText: lines.join("\n") });
      onNotify(`Teks JD dimuat dari ${f.name}`);
    } catch (err) {
      onNotify(
        `Gagal membaca file JD: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      if (jdFileRef.current) jdFileRef.current.value = "";
    }
  };

  const handleExportDocx = async () => {
    setExporting(true);
    try {
      const bytes = await generateDocxBytes(tailored.profile, draft.templateId);
      const slug = [profile.name || "CV", draft.company, draft.role]
        .filter(Boolean)
        .join("-")
        .replace(/[^a-zA-Z0-9-]+/g, "_")
        .slice(0, 60);
      const saved = await saveBinaryFile(
        `${slug || "CV-Racik"}.docx`,
        bytes,
        "Dokumen Word",
        ["docx"]
      );
      if (saved) onNotify(`CV DOCX berhasil disimpan: ${saved}`);
    } catch (err) {
      onNotify(
        `Gagal ekspor DOCX: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleSaveHistory = async () => {
    if (!draft.company.trim() && !draft.role.trim()) {
      onNotify("Isi minimal nama Perusahaan atau Posisi sebelum menyimpan.");
      return;
    }
    setSaving(true);
    try {
      const ts = nowIso();
      const id = draft.id ?? createId("app");
      const app: JobApplication = {
        id,
        company: draft.company.trim() || "Perusahaan Tanpa Nama",
        role: draft.role.trim() || "Posisi Umum",
        jdText: draft.jdText,
        maxBullets: draft.maxBullets,
        maxProjects: draft.maxProjects,
        templateId: draft.templateId,
        excludedIds: draft.excludedIds,
        tailoredSnapshot: tailored.profile,
        matchReport: tailored.report,
        savedAnswers: [],
        createdAt: ts,
        updatedAt: ts,
      };
      await onSaveApplication(app);
      onDraftChange({ ...draft, id });
      onNotify(`Lamaran untuk ${app.company} disimpan ke Riwayat.`);
    } finally {
      setSaving(false);
    }
  };

  const sections = orderedSectionNames(profile);

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900">
            Racik CV
          </h1>
          <p className="text-sm text-stone-500">
            Urutkan poin paling relevan terhadap Job Description secara offline
            — 0% halusinasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-stone-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => onDraftChange({ ...draft, templateId: "classic" })}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                draft.templateId === "classic"
                  ? "bg-teal-700 text-white"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Klasik ATS
            </button>
            <button
              type="button"
              onClick={() => onDraftChange({ ...draft, templateId: "modern" })}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                draft.templateId === "modern"
                  ? "bg-teal-700 text-white"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Modern Bersih
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleSaveHistory}
            disabled={saving}
          >
            <BookmarkCheck className="h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Riwayat"}
          </Button>
          <Button variant="secondary" size="sm" onClick={handlePrintPdf}>
            <Printer className="h-4 w-4" />
            Cetak / PDF
          </Button>
          <Button size="sm" onClick={handleExportDocx} disabled={exporting}>
            <Download className="h-4 w-4" />
            {exporting ? "Mengekspor..." : "Ekspor DOCX"}
          </Button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Kiri: Input JD, Laporan Kata Kunci & Filter Manual */}
        <div className="no-print space-y-4 xl:col-span-5">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">
                Target Lowongan
              </h2>
              <input
                ref={jdFileRef}
                type="file"
                accept=".txt,.md,.docx,.pdf"
                className="hidden"
                onChange={(e) => handleLoadJdFile(e.target.files)}
              />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => jdFileRef.current?.click()}
              >
                <FileUp className="h-3.5 w-3.5" />
                Muat File JD
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-stone-600">
                  Perusahaan
                </label>
                <Input
                  placeholder="PT Nusantara Digital"
                  value={draft.company}
                  onChange={(e) =>
                    onDraftChange({ ...draft, company: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-stone-600">
                  Posisi / Role
                </label>
                <Input
                  placeholder="Frontend Engineer"
                  value={draft.role}
                  onChange={(e) =>
                    onDraftChange({ ...draft, role: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-stone-600">
                Job Description (ID / EN)
              </label>
              <Textarea
                rows={7}
                placeholder="Tempel teks kualifikasi & tanggung jawab lowongan di sini..."
                value={draft.jdText}
                onChange={(e) =>
                  onDraftChange({ ...draft, jdText: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-medium text-stone-600">
                  Maks poin / entri (0 = semua)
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
                <label className="text-xs font-medium text-stone-600">
                  Maks proyek (0 = semua)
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
          </Card>

          {/* Laporan Kata Kunci */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">
                Laporan Kata Kunci JD
              </h2>
              {tailored.report.totalKeywords > 0 && (
                <Badge
                  tone={
                    tailored.report.matchScore >= 60
                      ? "success"
                      : tailored.report.matchScore >= 35
                        ? "accent"
                        : "warning"
                  }
                >
                  Cocok {tailored.report.matchScore}% ({tailored.report.matched.length}/
                  {tailored.report.totalKeywords})
                </Badge>
              )}
            </div>

            {tailored.report.totalKeywords === 0 ? (
              <p className="text-xs text-stone-500">
                Tempel teks Job Description di atas untuk melihat analisis kata
                kunci dan urutan poin paling relevan.
              </p>
            ) : (
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-xs font-medium text-emerald-800">
                    Sudah ada di CV ({tailored.report.matched.length})
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {tailored.report.matched.length > 0 ? (
                      tailored.report.matched.map((k) => (
                        <Badge key={k} tone="success">
                          {k}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-stone-400">Belum ada</span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-amber-800">
                    Belum ada di CV ({tailored.report.missing.length})
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {tailored.report.missing.length > 0 ? (
                      tailored.report.missing.map((k) => (
                        <Badge key={k} tone="warning">
                          {k}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-emerald-700">
                        Semua kata kunci utama sudah tercakup!
                      </span>
                    )}
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-stone-500">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                    Tambahkan ke Master Profile hanya jika kamu memang punya
                    pengalamannya.
                  </p>
                </div>
              </div>
            )}
          </Card>

          {/* Kontrol Human-in-the-Loop (Pilih/Sembunyikan Poin) */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">
                Kontrol Poin (Tampilkan / Sembunyikan)
              </h2>
              {draft.excludedIds.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onDraftChange({ ...draft, excludedIds: [] })}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset ({draft.excludedIds.length})
                </Button>
              )}
            </div>

            <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
              {sections.map((sec) => {
                const entries = allScores.profile.sections[sec] ?? [];
                if (entries.length === 0) return null;
                return (
                  <div key={sec} className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      {sec}
                    </p>
                    {entries.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-lg border border-stone-200/80 bg-stone-50/50 p-2.5 space-y-1.5"
                      >
                        {entry.title && (
                          <label className="flex items-center gap-2 text-xs font-semibold text-stone-800 cursor-pointer">
                            <input
                              type="checkbox"
                              className="rounded border-stone-300 text-teal-700 focus:ring-teal-600"
                              checked={!excludedSet.has(entry.id)}
                              onChange={() => toggleExclude(entry.id)}
                            />
                            <span className="flex-1">{entry.title}</span>
                          </label>
                        )}
                        {!excludedSet.has(entry.id) && (
                          <div className="space-y-1 pl-1">
                            {entry.bullets.map((b) => {
                              const sc = allScores.bulletScores[b.id] ?? 0;
                              return (
                                <label
                                  key={b.id}
                                  className="flex items-start gap-2 text-xs text-stone-700 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    className="mt-0.5 rounded border-stone-300 text-teal-700 focus:ring-teal-600"
                                    checked={!excludedSet.has(b.id)}
                                    onChange={() => toggleExclude(b.id)}
                                  />
                                  <span
                                    className={`flex-1 leading-snug ${
                                      excludedSet.has(b.id)
                                        ? "line-through text-stone-400"
                                        : ""
                                    }`}
                                  >
                                    {b.text}
                                  </span>
                                  {sc > 0 && (
                                    <Badge tone="accent" className="shrink-0">
                                      +{sc}
                                    </Badge>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Kanan: Live Preview A4 */}
        <div className="print-only-container xl:col-span-7">
          <div className="no-print mb-2 flex items-center justify-between text-xs text-stone-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-stone-700">
              <Eye className="h-3.5 w-3.5 text-teal-700" />
              Pratinjau Langsung A4 ({draft.templateId === "modern" ? "Modern Bersih" : "Klasik ATS"})
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              100% fakta dari Master Profile
            </span>
          </div>
          <CvPreview profile={tailored.profile} templateId={draft.templateId} />
        </div>
      </div>
    </div>
  );
}
