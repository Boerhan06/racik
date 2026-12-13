"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Plus, Search, Trash2 } from "lucide-react";
import type { AnswerTemplate } from "@/types";
import { renderAnswerTemplate } from "@/lib/answers";
import {
  CARD_HOVER,
  FADE_TRANSITION,
  popItemVariants,
  SNAPPY_SPRING,
} from "@/lib/motion";
import { createId, nowIso } from "@/lib/utils";
import { PastelBlobEmpty } from "@/components/ui/PastelBlob";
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
      onNotify("Disalin ke clipboard.");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify("Gagal menyalin otomatis.");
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
      onNotify("Pertanyaan dan jawaban wajib diisi.");
      return;
    }
    await onSaveTemplate({
      ...editing,
      question: editing.question.trim(),
      body: editing.body.trim(),
      updatedAt: nowIso(),
    });
    setEditing(null);
    onNotify("Template disimpan.");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[28px] font-semibold tracking-tight text-[#23263A]">
            Bank Jawaban
          </h1>
          <Badge tone="lavender">{"{{company}}"}</Badge>
          <Badge tone="lavender">{"{{role}}"}</Badge>
          <Badge tone="lavender">{"{{top_skills}}"}</Badge>
        </div>

        <Button onClick={startNew}>
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          Tambah
        </Button>
      </div>

      {/* Konteks Variabel */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#6B7089]">
              Perusahaan
            </label>
            <Input
              placeholder={company || "PT Nusantara"}
              value={ctxCompany}
              onChange={(e) => setCtxCompany(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#6B7089]">Posisi</label>
            <Input
              placeholder={role || "Data Engineer"}
              value={ctxRole}
              onChange={(e) => setCtxRole(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#6B7089]">
              Skill Cocok
            </label>
            <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-[12px] border border-[#E7E8F0] bg-[#F7F7FB] px-3 py-1.5">
              {topSkills.length > 0 ? (
                topSkills.slice(0, 4).map((s) => (
                  <Badge key={s} tone="mint">
                    {s}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-[#9398B0]">Otomatis dari JD</span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Form Tambah / Edit dengan AnimatePresence */}
      <AnimatePresence mode="wait">
        {editing && (
          <motion.div
            key="answer-editor-form"
            initial={{ opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={FADE_TRANSITION}
          >
            <Card className="border-[#BFC8FF] bg-[#FAFBFD] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-semibold text-[#23263A]">
                  Edit Template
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
                  <label className="text-xs font-medium text-[#6B7089]">
                    Pertanyaan
                  </label>
                  <Input
                    placeholder="Kenapa tertarik di posisi ini?"
                    value={editing.question}
                    onChange={(e) =>
                      setEditing({ ...editing, question: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Kategori
                  </label>
                  <select
                    className="flex h-10 w-full rounded-[12px] border border-[#E7E8F0] bg-white px-3 text-sm text-[#23263A] focus:border-[#AAB6FF] focus:outline-none"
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
                <label className="text-xs font-medium text-[#6B7089]">
                  Tag
                </label>
                <Input
                  placeholder="motivasi, star"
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
                <label className="text-xs font-medium text-[#6B7089]">
                  Jawaban
                </label>
                <Textarea
                  rows={4}
                  value={editing.body}
                  onChange={(e) =>
                    setEditing({ ...editing, body: e.target.value })
                  }
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setEditing(null)}>
                  Batal
                </Button>
                <Button onClick={handleSubmitEdit}>Simpan</Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter & Search dengan shared layoutId */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <motion.button
                key={cat}
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SNAPPY_SPRING}
                onClick={() => setSelectedCategory(cat)}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "text-[#23263A]"
                    : "bg-white text-[#6B7089] border border-[#E7E8F0] hover:bg-[#F2F3F9]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="answer-category-pill"
                    transition={SNAPPY_SPRING}
                    className="absolute inset-0 rounded-full bg-[#BFC8FF]"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </motion.button>
            );
          })}
        </div>
        <div className="relative w-full sm:w-60">
          <Search
            className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9398B0]"
            strokeWidth={1.5}
          />
          <Input
            className="pl-9"
            placeholder="Cari..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Daftar Template dengan AnimatePresence popLayout */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <PastelBlobEmpty variant="answers" />
          <p className="text-sm font-semibold text-[#23263A]">
            Tidak ada hasil
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {filtered.map((t) => {
              const rendered = renderAnswerTemplate(t.body, {
                company: effectiveCompany,
                role: effectiveRole,
                topSkills,
                name: profileName,
              });
              return (
                <motion.div
                  key={t.id}
                  layout
                  variants={popItemVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  whileHover={CARD_HOVER}
                  transition={SNAPPY_SPRING}
                >
                  <Card className="flex h-full flex-col justify-between p-5 space-y-4 transition-colors hover:border-[#C9D0F0]">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1.5">
                          <Badge tone="lavender">{t.category}</Badge>
                          <h3 className="text-sm font-semibold text-[#23263A]">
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
                            title="Hapus"
                          >
                            <Trash2
                              className="h-3.5 w-3.5 text-[#9398B0] hover:text-[#8A1F3A]"
                              strokeWidth={1.5}
                            />
                          </Button>
                        </div>
                      </div>

                      <p className="rounded-[12px] bg-[#F7F7FB] p-3.5 text-xs leading-relaxed text-[#23263A] whitespace-pre-wrap">
                        {rendered}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {t.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="text-[11px] text-[#9398B0]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <Button size="sm" onClick={() => handleCopy(t)}>
                        {copiedId === t.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                            Salin
                          </>
                        )}
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
