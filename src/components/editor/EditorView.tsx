"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Briefcase,
  ChevronRight,
  Download,
  FileText,
  FolderKanban,
  GraduationCap,
  GripVertical,
  Highlighter,
  Languages,
  Palette,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  User,
  Users,
  Wrench,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  ActiveJobDraft,
  CvStyleConfig,
  JobApplication,
  MasterProfile,
  ProfileEntry,
} from "@/types";
import {
  analyzeBulletFormula,
  FORMULA_META,
} from "@/lib/bullet-formula";
import {
  FADE_TRANSITION,
  popItemVariants,
  SNAPPY_SPRING,
} from "@/lib/motion";
import { createEntry } from "@/lib/parser";
import { tailorProfile } from "@/lib/tailor";
import { createId, nowIso } from "@/lib/utils";
import { CvPreview } from "@/components/export/CvPreview";
import { JdDrawer } from "@/components/editor/JdDrawer";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui/primitives";

type EditorSectionId =
  | "Kontak"
  | "Ringkasan"
  | "Pengalaman"
  | "Proyek"
  | "Pendidikan"
  | "Skill"
  | "Sertifikasi"
  | "Organisasi"
  | "Prestasi"
  | "Bahasa";

const EDITOR_SECTIONS: Array<{
  id: EditorSectionId;
  label: string;
  icon: typeof User;
}> = [
  { id: "Kontak", label: "Kontak", icon: User },
  { id: "Ringkasan", label: "Ringkasan", icon: FileText },
  { id: "Pengalaman", label: "Pengalaman", icon: Briefcase },
  { id: "Proyek", label: "Proyek", icon: FolderKanban },
  { id: "Pendidikan", label: "Pendidikan", icon: GraduationCap },
  { id: "Skill", label: "Skill", icon: Wrench },
  { id: "Sertifikasi", label: "Sertifikasi", icon: Award },
  { id: "Organisasi", label: "Organisasi", icon: Users },
  { id: "Prestasi", label: "Prestasi", icon: Trophy },
  { id: "Bahasa", label: "Bahasa", icon: Languages },
];

const FLAT_SECTIONS = new Set<string>([
  "Ringkasan",
  "Skill",
  "Sertifikasi",
  "Prestasi",
  "Bahasa",
]);

const FORMULA_GUIDED_SECTIONS = new Set<string>([
  "Pengalaman",
  "Proyek",
  "Organisasi",
  "Prestasi",
]);

interface EditorViewProps {
  profile: MasterProfile;
  onProfileChange: (next: MasterProfile) => void;
  draft: ActiveJobDraft;
  onDraftChange: (next: ActiveJobDraft) => void;
  styleConfig: CvStyleConfig;
  onOpenTemplates: () => void;
  onOpenExport: () => void;
  onSaveApplication: (app: JobApplication) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function EditorView({
  profile,
  onProfileChange,
  draft,
  onDraftChange,
  styleConfig,
  onOpenTemplates,
  onOpenExport,
  onSaveApplication,
  onNotify,
}: EditorViewProps) {
  const [activeSec, setActiveSec] = useState<EditorSectionId>("Pengalaman");
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>(
    {}
  );
  const [newContact, setNewContact] = useState("");
  const [zoom, setZoom] = useState(100);
  const [showFormula, setShowFormula] = useState(true);
  const [jdOpen, setJdOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragState, setDragState] = useState<{
    entryId: string;
    index: number;
  } | null>(null);

  const tailored = useMemo(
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

  const sectionFilled = (id: EditorSectionId): boolean => {
    if (id === "Kontak") {
      return Boolean(profile.name.trim()) && profile.contacts.length > 0;
    }
    const entries = profile.sections[id] ?? [];
    return entries.some(
      (e) =>
        Boolean(e.title.trim()) ||
        e.bullets.some((b) => Boolean(b.text.trim()))
    );
  };

  const coreChecks: EditorSectionId[] = [
    "Kontak",
    "Ringkasan",
    "Pengalaman",
    "Proyek",
    "Pendidikan",
    "Skill",
  ];
  const filledCoreCount = coreChecks.filter(sectionFilled).length;
  const completeness = Math.round((filledCoreCount / coreChecks.length) * 100);

  const updateSectionEntries = (sec: string, entries: ProfileEntry[]) => {
    onProfileChange({
      ...profile,
      sections: {
        ...profile.sections,
        [sec]: entries,
      },
    });
  };

  const entries =
    activeSec === "Kontak" ? [] : (profile.sections[activeSec] ?? []);
  const isFlat = FLAT_SECTIONS.has(activeSec);

  const isAccordionOpen = (id: string, idx: number) =>
    openAccordions[id] ?? idx === 0;

  const toggleAccordion = (id: string, idx: number) => {
    const currentlyOpen = isAccordionOpen(id, idx);
    setOpenAccordions((prev) => ({ ...prev, [id]: !currentlyOpen }));
  };

  const addEntryOrItem = () => {
    if (activeSec === "Kontak") return;
    if (isFlat && entries.length > 0) {
      const updated = entries.map((e, i) =>
        i === 0
          ? { ...e, bullets: [...e.bullets, { id: createId("bul"), text: "" }] }
          : e
      );
      updateSectionEntries(activeSec, updated);
      return;
    }
    const next = createEntry(
      isFlat ? "" : "Posisi / Nama Proyek — Perusahaan | 2024 – Sekarang",
      [""]
    );
    updateSectionEntries(activeSec, [...entries, next]);
    setOpenAccordions((prev) => ({ ...prev, [next.id]: true }));
  };

  const splitTitleAndDate = (full: string): [string, string] => {
    const idx = full.lastIndexOf("|");
    if (idx === -1) return [full, ""];
    return [full.slice(0, idx).trim(), full.slice(idx + 1).trim()];
  };

  const combineTitleAndDate = (titlePart: string, datePart: string): string => {
    const t = titlePart.trim();
    const d = datePart.trim();
    if (!d) return t;
    return `${t} | ${d}`;
  };

  const updateEntryTitle = (entryId: string, fullTitle: string) => {
    updateSectionEntries(
      activeSec,
      entries.map((e) => (e.id === entryId ? { ...e, title: fullTitle } : e))
    );
  };

  const removeEntry = (entryId: string) => {
    updateSectionEntries(
      activeSec,
      entries.filter((e) => e.id !== entryId)
    );
  };

  const addBullet = (entryId: string) => {
    updateSectionEntries(
      activeSec,
      entries.map((e) =>
        e.id === entryId
          ? { ...e, bullets: [...e.bullets, { id: createId("bul"), text: "" }] }
          : e
      )
    );
  };

  const updateBullet = (entryId: string, bulletId: string, text: string) => {
    updateSectionEntries(
      activeSec,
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
      activeSec,
      entries.map((e) =>
        e.id === entryId
          ? { ...e, bullets: e.bullets.filter((b) => b.id !== bulletId) }
          : e
      )
    );
  };

  const reorderBullet = (entryId: string, fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    updateSectionEntries(
      activeSec,
      entries.map((e) => {
        if (e.id !== entryId) return e;
        const copy = [...e.bullets];
        const [moved] = copy.splice(fromIdx, 1);
        copy.splice(toIdx, 0, moved);
        return { ...e, bullets: copy };
      })
    );
  };

  const handleSaveVersion = async () => {
    setSaving(true);
    try {
      const ts = nowIso();
      const id = draft.id ?? createId("app");
      const app: JobApplication = {
        id,
        company: draft.company.trim() || "Versi CV Tersimpan",
        role: draft.role.trim() || "Umum",
        jdText: draft.jdText,
        maxBullets: draft.maxBullets,
        maxProjects: draft.maxProjects,
        templateId: styleConfig.templateId,
        accentHex: styleConfig.accentHex,
        fontId: styleConfig.fontId,
        excludedIds: draft.excludedIds,
        tailoredSnapshot: tailored.profile,
        matchReport: tailored.report,
        savedAnswers: [],
        createdAt: ts,
        updatedAt: ts,
      };
      await onSaveApplication(app);
      onDraftChange({ ...draft, id });
      onNotify(`Versi "${app.company}" tersimpan.`);
    } finally {
      setSaving(false);
    }
  };

  const addContact = () => {
    const v = newContact.trim();
    if (!v) return;
    onProfileChange({ ...profile, contacts: [...profile.contacts, v] });
    setNewContact("");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      {/* KOLOM KIRI: Progres Kelengkapan + Daftar Seksi dengan layoutId */}
      <aside className="no-print space-y-4 lg:col-span-3 xl:col-span-2">
        <Card className="p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#23263A]">Kelengkapan</span>
            <span className="font-semibold text-[#4C5BD4]">{completeness}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF0FF]">
            <motion.div
              initial={false}
              animate={{ scaleX: completeness / 100 }}
              transition={SNAPPY_SPRING}
              className="h-full w-full origin-left rounded-full bg-[#4C5BD4]"
            />
          </div>
        </Card>

        <Card className="p-2">
          <nav className="space-y-0.5">
            {EDITOR_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = activeSec === sec.id;
              const filled = sectionFilled(sec.id);
              return (
                <motion.button
                  key={sec.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  transition={SNAPPY_SPRING}
                  onClick={() => setActiveSec(sec.id)}
                  className={`relative flex w-full items-center justify-between rounded-[12px] px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                    active
                      ? "font-semibold text-[#4C5BD4]"
                      : "text-[#6B7089] hover:text-[#23263A]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="editor-section-pill"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-[12px] bg-[#EEF0FF]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="truncate">{sec.label}</span>
                  </span>
                  <span
                    className={`relative z-10 h-2 w-2 shrink-0 rounded-full transition-colors ${
                      filled ? "bg-[#1F6B50]" : "bg-[#DCE0EE]"
                    }`}
                    title={filled ? "Terisi" : "Kosong"}
                  />
                </motion.button>
              );
            })}
          </nav>
        </Card>
      </aside>

      {/* KOLOM TENGAH: Form Seksi Aktif */}
      <section className="no-print space-y-4 lg:col-span-5 xl:col-span-5">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#23263A]">
            {activeSec}
          </h1>
          {activeSec !== "Kontak" && (
            <Button size="sm" onClick={addEntryOrItem}>
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Tambah
            </Button>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeSec}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={FADE_TRANSITION}
          >
            {activeSec === "Kontak" ? (
              <Card className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Nama Lengkap
                  </label>
                  <Input
                    placeholder="Burhan Abdur Rahman"
                    value={profile.name}
                    onChange={(e) =>
                      onProfileChange({ ...profile, name: e.target.value })
                    }
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#6B7089]">
                      Headline
                    </label>
                    <Input
                      placeholder="AI / Machine Learning Engineer"
                      value={profile.headline ?? ""}
                      onChange={(e) =>
                        onProfileChange({
                          ...profile,
                          headline: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#6B7089]">
                      Status Target
                    </label>
                    <Input
                      placeholder="Seeking AI/ML Internship"
                      value={profile.targetStatus ?? ""}
                      onChange={(e) =>
                        onProfileChange({
                          ...profile,
                          targetStatus: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Kontak
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Email, telepon, atau tautan..."
                      value={newContact}
                      onChange={(e) => setNewContact(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addContact();
                        }
                      }}
                    />
                    <Button variant="secondary" onClick={addContact}>
                      <Plus className="h-4 w-4" strokeWidth={1.5} />
                      Tambah
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <AnimatePresence mode="popLayout">
                      {profile.contacts.map((c, idx) => (
                        <motion.span
                          key={`${c}-${idx}`}
                          layout
                          variants={popItemVariants}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#F2F3F9] px-3 py-1 text-xs font-medium text-[#23263A]"
                        >
                          {c}
                          <button
                            type="button"
                            onClick={() =>
                              onProfileChange({
                                ...profile,
                                contacts: profile.contacts.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="text-[#6B7089] hover:text-[#8A1F3A] cursor-pointer"
                          >
                            ×
                          </button>
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              </Card>
            ) : entries.length === 0 ? (
              <Card className="p-8 text-center space-y-3">
                <p className="text-sm text-[#6B7089]">Belum ada isi.</p>
                <Button size="sm" variant="secondary" onClick={addEntryOrItem}>
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Tambah
                </Button>
              </Card>
            ) : (
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {entries.map((entry, entryIdx) => {
                    const opened = isFlat || isAccordionOpen(entry.id, entryIdx);
                    const [titlePart, datePart] = splitTitleAndDate(entry.title);

                    return (
                      <motion.div
                        key={entry.id}
                        layout
                        variants={popItemVariants}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                      >
                        <Card className="overflow-hidden">
                          {!isFlat && (
                            <div className="flex items-center justify-between gap-2 px-4 py-3.5 bg-[#FAFBFD] border-b border-[#E7E8F0]">
                              <button
                                type="button"
                                onClick={() =>
                                  toggleAccordion(entry.id, entryIdx)
                                }
                                className="flex flex-1 items-center gap-2 text-left min-w-0 cursor-pointer"
                              >
                                <motion.span
                                  animate={{ rotate: opened ? 90 : 0 }}
                                  transition={SNAPPY_SPRING}
                                  className="shrink-0"
                                >
                                  <ChevronRight
                                    className={`h-4 w-4 ${
                                      opened
                                        ? "text-[#4C5BD4]"
                                        : "text-[#6B7089]"
                                    }`}
                                    strokeWidth={1.75}
                                  />
                                </motion.span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#23263A]">
                                    {titlePart || "Entri baru"}
                                  </p>
                                  <p className="text-[11px] text-[#6B7089]">
                                    {datePart || `${entry.bullets.length} poin`}
                                  </p>
                                </div>
                              </button>

                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => removeEntry(entry.id)}
                                aria-label="Hapus entri"
                              >
                                <Trash2
                                  className="h-4 w-4 text-[#9398B0] hover:text-[#8A1F3A]"
                                  strokeWidth={1.5}
                                />
                              </Button>
                            </div>
                          )}

                          <AnimatePresence initial={false}>
                            {opened && (
                              <motion.div
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={FADE_TRANSITION}
                                className="p-4 space-y-3.5"
                              >
                                {!isFlat && (
                                  <div className="grid gap-2.5 sm:grid-cols-3">
                                    <div className="sm:col-span-2 space-y-1">
                                      <label className="text-[11px] font-medium text-[#6B7089]">
                                        Judul / Perusahaan
                                      </label>
                                      <Input
                                        value={titlePart}
                                        placeholder="Frontend Engineer — PT Nusantara"
                                        onChange={(e) =>
                                          updateEntryTitle(
                                            entry.id,
                                            combineTitleAndDate(
                                              e.target.value,
                                              datePart
                                            )
                                          )
                                        }
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <label className="text-[11px] font-medium text-[#6B7089]">
                                        Periode
                                      </label>
                                      <Input
                                        value={datePart}
                                        placeholder="2023 – Sekarang"
                                        onChange={(e) =>
                                          updateEntryTitle(
                                            entry.id,
                                            combineTitleAndDate(
                                              titlePart,
                                              e.target.value
                                            )
                                          )
                                        }
                                      />
                                    </div>
                                  </div>
                                )}

                                {/* Daftar Poin (Draggable + popLayout) */}
                                <div className="space-y-2">
                                  <AnimatePresence mode="popLayout">
                                    {entry.bullets.map((b, bIdx) => {
                                      const score =
                                        tailored.bulletScores[b.id] ?? 0;
                                      const isRecommended =
                                        Boolean(draft.jdText.trim()) &&
                                        score > 0;

                                      return (
                                        <motion.div
                                          key={b.id}
                                          layout
                                          variants={popItemVariants}
                                          initial="initial"
                                          animate="animate"
                                          exit="exit"
                                          draggable
                                          onDragStart={() =>
                                            setDragState({
                                              entryId: entry.id,
                                              index: bIdx,
                                            })
                                          }
                                          onDragOver={(e) => e.preventDefault()}
                                          onDrop={() => {
                                            if (
                                              dragState &&
                                              dragState.entryId === entry.id
                                            ) {
                                              reorderBullet(
                                                entry.id,
                                                dragState.index,
                                                bIdx
                                              );
                                            }
                                            setDragState(null);
                                          }}
                                          className="group rounded-[12px] border border-[#E7E8F0] bg-white p-2.5 transition-colors hover:border-[#C9D0F0]"
                                        >
                                          <div className="flex items-start gap-2">
                                            <span
                                              className="mt-2 cursor-grab text-[#9398B0] hover:text-[#4C5BD4]"
                                              title="Tarik untuk ubah urutan"
                                            >
                                              <GripVertical
                                                className="h-4 w-4"
                                                strokeWidth={1.5}
                                              />
                                            </span>
                                            <div className="flex-1 space-y-1.5">
                                              {isRecommended && (
                                                <div className="flex items-center gap-1.5">
                                                  <Badge tone="mint">
                                                    <Sparkles
                                                      className="h-3 w-3"
                                                      strokeWidth={1.75}
                                                    />
                                                    Relevan +{score}
                                                  </Badge>
                                                </div>
                                              )}
                                              <Textarea
                                                rows={
                                                  activeSec === "Ringkasan"
                                                    ? 3
                                                    : 2
                                                }
                                                value={b.text}
                                                placeholder={
                                                  FORMULA_GUIDED_SECTIONS.has(
                                                    activeSec
                                                  )
                                                    ? "Rumus: Kata Kerja + Tools + Tugas + Dampak + Angka..."
                                                    : "Tulis poin..."
                                                }
                                                onChange={(e) =>
                                                  updateBullet(
                                                    entry.id,
                                                    b.id,
                                                    e.target.value
                                                  )
                                                }
                                                className="border-0 bg-transparent p-0 shadow-none focus:ring-0"
                                              />
                                              {FORMULA_GUIDED_SECTIONS.has(
                                                activeSec
                                              ) &&
                                                b.text.trim().length > 0 && (() => {
                                                  const f =
                                                    analyzeBulletFormula(b.text);
                                                  return (
                                                    <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-[#F2F3F9]">
                                                      {FORMULA_META.map((m) => {
                                                        const ok = f.flags[m.id];
                                                        return (
                                                          <span
                                                            key={m.id}
                                                            title={m.hint}
                                                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                                                              ok
                                                                ? m.chipClass
                                                                : "border-[#E7E8F0] bg-[#F7F7FB] text-[#9398B0]"
                                                            }`}
                                                          >
                                                            <span
                                                              className={`h-1.5 w-1.5 rounded-full ${
                                                                ok
                                                                  ? m.dotClass
                                                                  : "bg-[#CBD0E4]"
                                                              }`}
                                                            />
                                                            {m.shortLabel}
                                                          </span>
                                                        );
                                                      })}
                                                      <span
                                                        className={`ml-auto text-[10px] font-semibold ${
                                                          f.score >= 4
                                                            ? "text-[#166534]"
                                                            : f.score >= 2
                                                              ? "text-[#854D0E]"
                                                              : "text-[#991B1B]"
                                                        }`}
                                                      >
                                                        {f.score}/5
                                                      </span>
                                                    </div>
                                                  );
                                                })()}
                                            </div>
                                            <Button
                                              size="icon"
                                              variant="ghost"
                                              onClick={() =>
                                                removeBullet(entry.id, b.id)
                                              }
                                              aria-label="Hapus poin"
                                            >
                                              <Trash2
                                                className="h-3.5 w-3.5 text-[#9398B0] hover:text-[#8A1F3A]"
                                                strokeWidth={1.5}
                                              />
                                            </Button>
                                          </div>
                                        </motion.div>
                                      );
                                    })}
                                  </AnimatePresence>
                                </div>

                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => addBullet(entry.id)}
                                >
                                  <Plus
                                    className="h-3.5 w-3.5"
                                    strokeWidth={1.75}
                                  />
                                  Tambah poin
                                </Button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </Card>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* KOLOM KANAN: Preview CV A4 Langsung + Toolbar */}
      <section className="print-only-container lg:col-span-4 xl:col-span-5 lg:sticky lg:top-6 space-y-3">
        <Card className="no-print flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setZoom((z) => Math.max(60, z - 10))}
              title="Perkecil"
            >
              <ZoomOut className="h-4 w-4" strokeWidth={1.5} />
            </Button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={SNAPPY_SPRING}
              onClick={() => setZoom(100)}
              title="Reset 100%"
              className="w-11 text-center text-xs font-medium text-[#6B7089] hover:text-[#23263A] cursor-pointer"
            >
              {zoom}%
            </motion.button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setZoom((z) => Math.min(140, z + 10))}
              title="Perbesar"
            >
              <ZoomIn className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              variant={showFormula ? "soft" : "secondary"}
              onClick={() => setShowFormula((v) => !v)}
              title="Sorot Rumus 5 Warna (tidak ikut tercetak di PDF)"
            >
              <Highlighter className="h-3.5 w-3.5" strokeWidth={1.5} />
              5 Warna
            </Button>
            <Button
              size="sm"
              variant={draft.jdText.trim() ? "soft" : "secondary"}
              onClick={() => setJdOpen(true)}
            >
              <Target className="h-3.5 w-3.5" strokeWidth={1.5} />
              Lowongan
              {tailored.report.totalKeywords > 0 && (
                <Badge tone="mint" className="ml-0.5 px-1.5 py-0 text-[10px]">
                  {tailored.report.matchScore}%
                </Badge>
              )}
            </Button>
            <Button size="sm" variant="secondary" onClick={onOpenTemplates}>
              <Palette className="h-3.5 w-3.5" strokeWidth={1.5} />
              Template
            </Button>
            <Button size="sm" onClick={onOpenExport}>
              <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              Export
            </Button>
          </div>
        </Card>

        {/* Legend Rumus 5 Warna */}
        <AnimatePresence>
          {showFormula && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={FADE_TRANSITION}
              className="no-print flex flex-wrap items-center justify-between gap-1.5 rounded-[12px] border border-[#E7E8F0] bg-white px-3 py-2 shadow-[var(--shadow-control)]"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {FORMULA_META.map((m) => (
                  <span
                    key={m.id}
                    title={m.hint}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${m.chipClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${m.dotClass}`} />
                    {m.label}
                  </span>
                ))}
              </div>
              <span className="text-[10px] text-[#9398B0]">
                Hilang saat ekspor PDF
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Kanvas A4 */}
        <div
          className={`rounded-[16px] bg-[#ECEEF7] p-4 max-h-[calc(100vh-140px)] print:bg-white print:p-0 print:max-h-none ${
            zoom > 100 ? "overflow-auto" : "overflow-y-auto overflow-x-hidden"
          }`}
        >
          <motion.div
            animate={
              zoom === 100
                ? { scale: 1 }
                : zoom < 100
                  ? { scale: zoom / 100 }
                  : { scale: 1 }
            }
            transition={SNAPPY_SPRING}
            style={{
              width: zoom > 100 ? `${zoom}%` : "100%",
              transformOrigin: "top center",
            }}
            className="mx-auto print:transform-none print:w-full"
          >
            <CvPreview
              profile={tailored.profile}
              templateId={styleConfig.templateId}
              accentHex={styleConfig.accentHex}
              fontId={styleConfig.fontId}
              language={styleConfig.language ?? "en"}
              highlightFormula={showFormula}
              className="max-w-none"
            />
          </motion.div>
        </div>
      </section>

      {/* Drawer Layar 4: Sesuaikan dengan Lowongan */}
      <JdDrawer
        open={jdOpen}
        onClose={() => setJdOpen(false)}
        draft={draft}
        onDraftChange={onDraftChange}
        report={tailored.report}
        onSaveVersion={handleSaveVersion}
        saving={saving}
        onNotify={onNotify}
      />
    </div>
  );
}
