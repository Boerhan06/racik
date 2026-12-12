import { useMemo, useState } from "react";
import { Check, Copy, Plus, Search, Trash2 } from "lucide-react";
import type { AnswerTemplate } from "@/types";
import { renderAnswerTemplate } from "@/lib/answers";
import { createId, nowIso } from "@/lib/utils";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui/primitives";

interface AnswersViewProps {
  templates: AnswerTemplate[];
  company: string;
  role: string;
  topSkills: string[];
  profileName: string;
  onSaveTemplate: (template: AnswerTemplate) => Promise<void>;
  onDeleteTemplate: (id: string) => Promise<void>;
  onNotify: (message: string) => void;
}

const CATEGORIES = [
  "Semua",
  "Motivasi",
  "Pengalaman",
  "Teknis",
  "Gaji & Ketersediaan",
  "Umum",
];

export function AnswersView({
  templates,
  company,
  role,
  topSkills,
  profileName,
  onSaveTemplate,
  onDeleteTemplate,
  onNotify,
}: AnswersViewProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<AnswerTemplate | null>(null);

  // Override cepat untuk konteks variabel di halaman ini
  const [ctxCompany, setCtxCompany] = useState(company);
  const [ctxRole, setCtxRole] = useState(role);

  const effectiveCompany = ctxCompany || company;
  const effectiveRole = ctxRole || role;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templates.filter((t) => {
      if (selectedCategory !== "Semua" && t.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        t.question.toLowerCase().includes(q) ||
        t.body.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [templates, query, selectedCategory]);

  const handleCopy = async (t: AnswerTemplate) => {
    const rendered = renderAnswerTemplate(t.body, {
      company: effectiveCompany,
      role: effectiveRole,
      topSkills,
      name: profileName,
    });
    try {
      await navigator.clipboard.writeText(rendered);
      setCopiedId(t.id);
      onNotify("Jawaban disalin ke clipboard.");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify("Gagal menyalin otomatis. Salin manual dari kotak pratinjau.");
    }
  };

  const startNew = () => {
    const ts = nowIso();
    setEditing({
      id: createId("ans"),
      question: "",
      category: "Umum",
      tags: [],
      body: "",
      createdAt: ts,
      updatedAt: ts,
    });
  };

  const handleSubmitEdit = async () => {
    if (!editing || !editing.question.trim() || !editing.body.trim()) {
      onNotify("Pertanyaan dan isi template jawaban tidak boleh kosong.");
      return;
    }
    await onSaveTemplate({
      ...editing,
      question: editing.question.trim(),
      body: editing.body.trim(),
      updatedAt: nowIso(),
    });
    setEditing(null);
    onNotify("Template jawaban berhasil disimpan.");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900">
            Bank Jawaban
          </h1>
          <p className="text-sm text-stone-500">
            Simpan template jawaban pertanyaan form lamaran. Variabel{" "}
            <code className="rounded bg-stone-200/70 px-1 text-xs">
              {"{{company}}"}
            </code>
            ,{" "}
            <code className="rounded bg-stone-200/70 px-1 text-xs">
              {"{{role}}"}
            </code>
            ,{" "}
            <code className="rounded bg-stone-200/70 px-1 text-xs">
              {"{{top_skills}}"}
            </code>
            , dan{" "}
            <code className="rounded bg-stone-200/70 px-1 text-xs">
              {"{{name}}"}
            </code>{" "}
            terisi otomatis.
          </p>
        </div>

        <Button onClick={startNew}>
          <Plus className="h-4 w-4" />
          Tambah Template
        </Button>
      </div>

      {/* Konteks Variabel Aktif */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-stone-600">
              Variabel {"{{company}}"}
            </label>
            <Input
              placeholder={company || "Nama Perusahaan"}
              value={ctxCompany}
              onChange={(e) => setCtxCompany(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-stone-600">
              Variabel {"{{role}}"}
            </label>
            <Input
              placeholder={role || "Nama Posisi"}
              value={ctxRole}
              onChange={(e) => setCtxRole(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-stone-600">
              {"{{top_skills}}"} (otomatis dari JD cocok)
            </label>
            <div className="flex min-h-9 flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5">
              {topSkills.length > 0 ? (
                topSkills.slice(0, 5).map((s) => (
                  <Badge key={s} tone="accent">
                    {s}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-stone-400">
                  Isi JD di tab Racik CV untuk mengisi otomatis
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Form Tambah / Edit */}
      {editing && (
        <Card className="border-teal-200 bg-teal-50/30 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-stone-900">
              Editor Template Jawaban
            </h2>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setEditing(null)}
            >
              Batal
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-medium text-stone-600">
                Pertanyaan
              </label>
              <Input
                placeholder="Mengapa kamu tertarik bergabung dengan perusahaan ini?"
                value={editing.question}
                onChange={(e) =>
                  setEditing({ ...editing, question: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-stone-600">
                Kategori
              </label>
              <select
                className="flex h-9 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:border-teal-600 focus:outline-none"
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value })
                }
              >
                {CATEGORIES.filter((c) => c !== "Semua").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-stone-600">
              Tag (pisahkan dengan koma)
            </label>
            <Input
              placeholder="motivasi, perusahaan, star"
              value={editing.tags.join(", ")}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  tags: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-stone-600">
              Isi Jawaban (gunakan {"{{company}}"}, {"{{role}}"},{" "}
              {"{{top_skills}}"}, {"{{name}}"})
            </label>
            <Textarea
              rows={4}
              value={editing.body}
              onChange={(e) => setEditing({ ...editing, body: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={() => setEditing(null)}>
              Batal
            </Button>
            <Button size="sm" onClick={handleSubmitEdit}>
              Simpan Template
            </Button>
          </div>
        </Card>
      )}

      {/* Filter & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-stone-900 text-white"
                  : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
          <Input
            className="pl-8"
            placeholder="Cari pertanyaan atau tag..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Daftar Template */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((t) => {
          const rendered = renderAnswerTemplate(t.body, {
            company: effectiveCompany,
            role: effectiveRole,
            topSkills,
            name: profileName,
          });
          return (
            <Card key={t.id} className="flex flex-col justify-between p-4 space-y-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge tone="neutral" className="mb-1.5">
                      {t.category}
                    </Badge>
                    <h3 className="text-sm font-semibold text-stone-900">
                      {t.question}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditing(t)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onDeleteTemplate(t.id)}
                      title="Hapus template"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-stone-400 hover:text-red-600" />
                    </Button>
                  </div>
                </div>

                <p className="rounded-lg bg-stone-50 p-3 text-xs leading-relaxed text-stone-700 whitespace-pre-wrap border border-stone-100">
                  {rendered}
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex flex-wrap gap-1">
                  {t.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] text-stone-400"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <Button size="sm" onClick={() => handleCopy(t)}>
                  {copiedId === t.id ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Salin Jawaban
                    </>
                  )}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
