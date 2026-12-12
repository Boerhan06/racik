import { useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  FileText,
  FileUp,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { MasterProfile, ProfileEntry } from "@/types";
import { extractFromDocuments, type RawDocumentInput } from "@/lib/doc-reader";
import { saveTextFile } from "@/lib/file-io";
import { profileFromMarkdown, profileToMarkdown } from "@/lib/markdown";
import { createEntry, SECTION_ORDER } from "@/lib/parser";
import { createSampleProfile } from "@/lib/sample-data";
import { createId } from "@/lib/utils";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui/primitives";

interface ProfileViewProps {
  profile: MasterProfile;
  onChange: (next: MasterProfile) => void;
  onNotify: (message: string) => void;
}

export function ProfileView({ profile, onChange, onNotify }: ProfileViewProps) {
  const [editorMode, setEditorMode] = useState<"form" | "markdown">("form");
  const [markdownDraft, setMarkdownDraft] = useState("");
  const [activeSection, setActiveSection] = useState<string>("Pengalaman");
  const [newContact, setNewContact] = useState("");
  const [importing, setImporting] = useState(false);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);

  const multiFileRef = useRef<HTMLInputElement>(null);
  const backupFileRef = useRef<HTMLInputElement>(null);

  const switchToMarkdown = () => {
    setMarkdownDraft(profileToMarkdown(profile));
    setEditorMode("markdown");
  };

  const applyMarkdownChanges = () => {
    const parsed = profileFromMarkdown(markdownDraft);
    onChange({ ...parsed, id: profile.id });
    setEditorMode("form");
    onNotify("Perubahan dari editor Markdown berhasil diterapkan.");
  };

  const handleMultiDocUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setImporting(true);
    setImportWarnings([]);
    try {
      const inputs: RawDocumentInput[] = [];
      for (const file of Array.from(files)) {
        const data = await file.arrayBuffer();
        inputs.push({ name: file.name, data });
      }
      const hasExisting =
        Boolean(profile.name) || Object.keys(profile.sections).length > 0;
      const result = await extractFromDocuments(
        inputs,
        hasExisting ? profile : undefined
      );
      onChange({ ...result.profile, id: profile.id });
      setImportWarnings(result.warnings);
      onNotify(
        `${result.filesProcessed} dokumen berhasil dirapikan & digabung ke Master Profile.`
      );
    } catch (err) {
      onNotify(
        `Gagal membaca dokumen: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setImporting(false);
      if (multiFileRef.current) multiFileRef.current.value = "";
    }
  };

  const handleBackupImport = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const text = await file.text();
    try {
      if (file.name.toLowerCase().endsWith(".json")) {
        const parsed = JSON.parse(text) as MasterProfile;
        if (!parsed || typeof parsed !== "object" || !parsed.sections) {
          throw new Error("Struktur JSON bukan Master Profile Racik.");
        }
        onChange({ ...parsed, id: profile.id });
        onNotify("Backup JSON berhasil dimuat.");
      } else {
        const parsed = profileFromMarkdown(text);
        onChange({ ...parsed, id: profile.id });
        onNotify("File Markdown master.md berhasil dimuat.");
      }
    } catch (err) {
      onNotify(
        `Gagal mengimpor backup: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      if (backupFileRef.current) backupFileRef.current.value = "";
    }
  };

  const handleExportMarkdown = async () => {
    const md = profileToMarkdown(profile);
    const saved = await saveTextFile("master.md", md, "Markdown", ["md"]);
    if (saved) onNotify(`Master Profile diekspor ke ${saved}`);
  };

  const handleExportJson = async () => {
    const json = JSON.stringify(profile, null, 2);
    const saved = await saveTextFile(
      "racik-master-backup.json",
      json,
      "JSON",
      ["json"]
    );
    if (saved) onNotify(`Backup JSON disimpan ke ${saved}`);
  };

  const addContact = () => {
    const trimmed = newContact.trim();
    if (!trimmed) return;
    onChange({ ...profile, contacts: [...profile.contacts, trimmed] });
    setNewContact("");
  };

  const removeContact = (idx: number) => {
    onChange({
      ...profile,
      contacts: profile.contacts.filter((_, i) => i !== idx),
    });
  };

  const updateSectionEntries = (sec: string, entries: ProfileEntry[]) => {
    onChange({
      ...profile,
      sections: {
        ...profile.sections,
        [sec]: entries,
      },
    });
  };

  const entries = profile.sections[activeSection] ?? [];
  const isFlatSection =
    activeSection === "Ringkasan" ||
    activeSection === "Skill" ||
    activeSection === "Sertifikasi" ||
    activeSection === "Prestasi" ||
    activeSection === "Bahasa" ||
    activeSection === "Lainnya";

  const addEntry = () => {
    if (isFlatSection && entries.length > 0) {
      const updated = entries.map((e, i) =>
        i === 0
          ? { ...e, bullets: [...e.bullets, { id: createId("bul"), text: "" }] }
          : e
      );
      updateSectionEntries(activeSection, updated);
      return;
    }
    const nextEntry = createEntry(
      isFlatSection ? "" : "Judul Posisi / Proyek — Perusahaan | Tahun",
      [""]
    );
    updateSectionEntries(activeSection, [...entries, nextEntry]);
  };

  const updateEntryTitle = (entryId: string, title: string) => {
    updateSectionEntries(
      activeSection,
      entries.map((e) => (e.id === entryId ? { ...e, title } : e))
    );
  };

  const removeEntry = (entryId: string) => {
    updateSectionEntries(
      activeSection,
      entries.filter((e) => e.id !== entryId)
    );
  };

  const addBullet = (entryId: string) => {
    updateSectionEntries(
      activeSection,
      entries.map((e) =>
        e.id === entryId
          ? { ...e, bullets: [...e.bullets, { id: createId("bul"), text: "" }] }
          : e
      )
    );
  };

  const updateBullet = (entryId: string, bulletId: string, text: string) => {
    updateSectionEntries(
      activeSection,
      entries.map((e) =>
        e.id === entryId
          ? {
              ...e,
              bullets: e.bullets.map((b) =>
                b.id === bulletId ? { ...b, text } : b
              ),
            }
          : e
      )
    );
  };

  const removeBullet = (entryId: string, bulletId: string) => {
    updateSectionEntries(
      activeSection,
      entries.map((e) =>
        e.id === entryId
          ? { ...e, bullets: e.bullets.filter((b) => b.id !== bulletId) }
          : e
      )
    );
  };

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900">
            Master Profile
          </h1>
          <p className="text-sm text-stone-500">
            Satu sumber kebenaran karier kamu. Semua CV diracik dari data di
            sini tanpa mengarang klaim.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={multiFileRef}
            type="file"
            multiple
            accept=".docx,.pdf,.txt,.md"
            className="hidden"
            onChange={(e) => handleMultiDocUpload(e.target.files)}
          />
          <input
            ref={backupFileRef}
            type="file"
            accept=".json,.md"
            className="hidden"
            onChange={(e) => handleBackupImport(e.target.files)}
          />

          <Button
            onClick={() => multiFileRef.current?.click()}
            disabled={importing}
          >
            <FileUp className="h-4 w-4" />
            {importing ? "Membaca dokumen..." : "Impor Multi-Dokumen"}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              onChange(createSampleProfile());
              onNotify("Contoh Master Profile berhasil dimuat.");
            }}
          >
            <Sparkles className="h-4 w-4" />
            Contoh Profil
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => backupFileRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Impor MD/JSON
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportMarkdown}>
            <Download className="h-3.5 w-3.5" />
            Ekspor MD
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportJson}>
            <Download className="h-3.5 w-3.5" />
            Backup JSON
          </Button>
        </div>
      </div>

      {importWarnings.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/70 p-3.5">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="space-y-1">
              <p className="font-medium">Catatan impor dokumen:</p>
              <ul className="list-disc pl-4 text-xs space-y-0.5">
                {importWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* Mode Switch */}
      <div className="flex items-center justify-between border-b border-stone-200 pb-3">
        <div className="flex gap-1.5">
          <Button
            size="sm"
            variant={editorMode === "form" ? "primary" : "secondary"}
            onClick={() => setEditorMode("form")}
          >
            Form Terstruktur
          </Button>
          <Button
            size="sm"
            variant={editorMode === "markdown" ? "primary" : "secondary"}
            onClick={switchToMarkdown}
          >
            <FileText className="h-3.5 w-3.5" />
            Editor Markdown (master.md)
          </Button>
        </div>
        <span className="text-xs text-stone-400">
          Mendukung .docx, .pdf (teks), .txt, .md — duplikat digabung otomatis
        </span>
      </div>

      {editorMode === "markdown" ? (
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500">
              Format: <code># Nama</code>, baris kontak,{" "}
              <code>## Bagian</code>, <code>### Judul Entri</code>,{" "}
              <code>- Poin</code>.
            </p>
            <Button size="sm" onClick={applyMarkdownChanges}>
              Terapkan ke Master Profile
            </Button>
          </div>
          <Textarea
            rows={22}
            className="font-mono text-xs leading-relaxed"
            value={markdownDraft}
            onChange={(e) => setMarkdownDraft(e.target.value)}
          />
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Identitas & Daftar Section */}
          <div className="space-y-4 lg:col-span-4">
            <Card className="p-4 space-y-3">
              <h2 className="text-sm font-semibold text-stone-900">
                Identitas & Kontak
              </h2>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-600">
                  Nama Lengkap
                </label>
                <Input
                  placeholder="Misal: Burhan Pratama"
                  value={profile.name}
                  onChange={(e) =>
                    onChange({ ...profile, name: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-stone-600">
                  Kontak (Email, HP, Lokasi, LinkedIn, GitHub)
                </label>
                <div className="flex gap-1.5">
                  <Input
                    placeholder="Tambah kontak..."
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addContact();
                      }
                    }}
                  />
                  <Button size="sm" variant="secondary" onClick={addContact}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {profile.contacts.map((c, idx) => (
                    <span
                      key={`${c}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-xs text-stone-700"
                    >
                      {c}
                      <button
                        type="button"
                        onClick={() => removeContact(idx)}
                        className="text-stone-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Hapus kontak ${c}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="p-3">
              <h2 className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-stone-400">
                Bagian CV
              </h2>
              <div className="space-y-1">
                {SECTION_ORDER.map((sec) => {
                  const count = (profile.sections[sec] ?? []).reduce(
                    (acc, e) => acc + e.bullets.length,
                    0
                  );
                  const active = activeSection === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setActiveSection(sec)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer ${
                        active
                          ? "bg-teal-50 font-medium text-teal-800"
                          : "text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      <span>{sec}</span>
                      <Badge tone={active ? "accent" : "neutral"}>
                        {count}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Editor Section Aktif */}
          <div className="space-y-3 lg:col-span-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-stone-900">
                  {activeSection}
                </h2>
                <p className="text-xs text-stone-500">
                  {activeSection === "Skill"
                    ? "Tulis satu skill per baris atau pakai format 'Kategori: item1, item2'."
                    : activeSection === "Ringkasan"
                      ? "Tulis 1–2 paragraf singkat profil profesionalmu."
                      : "Setiap entri memiliki judul dan daftar poin pencapaian."}
                </p>
              </div>
              <Button size="sm" onClick={addEntry}>
                <Plus className="h-3.5 w-3.5" />
                {isFlatSection ? "Tambah Item" : "Tambah Entri"}
              </Button>
            </div>

            {entries.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-sm text-stone-500">
                  Belum ada data di bagian <strong>{activeSection}</strong>.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-3"
                  onClick={addEntry}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Mulai tambah {activeSection}
                </Button>
              </Card>
            ) : (
              <div className="space-y-3">
                {entries.map((entry) => (
                  <Card key={entry.id} className="p-4 space-y-3">
                    {!isFlatSection && (
                      <div className="flex items-center gap-2">
                        <Input
                          className="font-medium"
                          placeholder="Contoh: Frontend Engineer — PT Contoh | 2023 – Sekarang"
                          value={entry.title}
                          onChange={(e) =>
                            updateEntryTitle(entry.id, e.target.value)
                          }
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => removeEntry(entry.id)}
                          title="Hapus entri"
                        >
                          <Trash2 className="h-4 w-4 text-stone-400 hover:text-red-600" />
                        </Button>
                      </div>
                    )}

                    <div className="space-y-2">
                      {entry.bullets.map((b) => (
                        <div key={b.id} className="flex items-start gap-2">
                          <span className="mt-2 text-xs text-stone-400">•</span>
                          <Textarea
                            rows={activeSection === "Ringkasan" ? 3 : 2}
                            placeholder="Tulis poin pengalaman/skill berdasarkan fakta..."
                            value={b.text}
                            onChange={(e) =>
                              updateBullet(entry.id, b.id, e.target.value)
                            }
                          />
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => removeBullet(entry.id, b.id)}
                            title="Hapus poin"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-stone-400 hover:text-red-600" />
                          </Button>
                        </div>
                      ))}
                    </div>

                    <div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => addBullet(entry.id)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Tambah Poin
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
