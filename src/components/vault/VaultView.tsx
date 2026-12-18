"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderGit2,
  FolderKanban,
  Globe,
  Link2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { VaultCategory, VaultItem } from "@/types";
import { readDocumentLines } from "@/lib/doc-reader";
import {
  CARD_HOVER,
  CARD_TAP,
  FADE_TRANSITION,
  MODAL_TRANSITION,
  popItemVariants,
  SNAPPY_SPRING,
} from "@/lib/motion";
import { openExternalJobUrl } from "@/lib/job-search";
import {
  compactDisplayUrl,
  fetchGithubReposAsVaultItems,
  normalizeExternalUrl,
  VAULT_CATEGORIES,
  VAULT_CATEGORY_LABEL,
} from "@/lib/vault";
import { createId, nowIso } from "@/lib/utils";
import { PastelBlobEmpty } from "@/components/ui/PastelBlob";
import {
  Badge,
  type BadgeTone,
  Button,
  Card,
  Input,
  Textarea,
} from "@/components/ui/primitives";
import { ShelfSkeletonGrid } from "@/components/ui/Skeleton";

interface VaultViewProps {
  items: VaultItem[];
  onSaveItem: (item: VaultItem) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onApplyItemToCv: (item: VaultItem) => void;
  onNotify: (msg: string) => void;
}

const CATEGORY_STYLE: Record<
  VaultCategory,
  { tint: string; tone: BadgeTone; icon: typeof FolderKanban }
> = {
  cv_lama: { tint: "bg-[#FFF1C2]/65", tone: "butter", icon: FileText },
  proyek: { tint: "bg-[#EEF0FF]", tone: "lavender", icon: FolderKanban },
  github: { tint: "bg-[#CFF1E3]/65", tone: "mint", icon: FolderGit2 },
  portofolio: { tint: "bg-[#FFD9E6]/65", tone: "pink", icon: Globe },
  catatan: { tint: "bg-[#FFE0CF]/65", tone: "peach", icon: StickyNote },
};

const TARGET_SECTIONS: Array<NonNullable<VaultItem["targetSection"]>> = [
  "Proyek",
  "Pengalaman",
  "Organisasi",
  "Sertifikasi",
  "Prestasi",
  "Ringkasan",
];

interface EditorFormState {
  id: string | null;
  title: string;
  category: VaultCategory;
  period: string;
  tagsText: string;
  githubUrl: string;
  liveUrl: string;
  fileName: string;
  content: string;
  targetSection: NonNullable<VaultItem["targetSection"]>;
}

const EMPTY_FORM: EditorFormState = {
  id: null,
  title: "",
  category: "proyek",
  period: String(new Date().getFullYear()),
  tagsText: "",
  githubUrl: "",
  liveUrl: "",
  fileName: "",
  content: "",
  targetSection: "Proyek",
};

export function VaultView({
  items,
  onSaveItem,
  onDeleteItem,
  onApplyItemToCv,
  onNotify,
}: VaultViewProps) {
  const [activeCategory, setActiveCategory] = useState<"all" | VaultCategory>(
    "all"
  );
  const [search, setSearch] = useState("");
  const [githubInput, setGithubInput] = useState("");
  const [importingGh, setImportingGh] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<EditorFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q)) ||
        (item.githubUrl ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, activeCategory, search]);

  const openNewModal = (presetCategory?: VaultCategory) => {
    setForm({
      ...EMPTY_FORM,
      category: presetCategory ?? "proyek",
      targetSection:
        presetCategory === "catatan" ? "Organisasi" : "Proyek",
    });
    setModalOpen(true);
  };

  const openEditModal = (item: VaultItem) => {
    setForm({
      id: item.id,
      title: item.title,
      category: item.category,
      period: item.period ?? "",
      tagsText: item.tags.join(", "),
      githubUrl: item.githubUrl ?? "",
      liveUrl: item.liveUrl ?? "",
      fileName: item.fileName ?? "",
      content: item.content,
      targetSection: item.targetSection ?? "Proyek",
    });
    setModalOpen(true);
  };

  const handleSaveForm = async () => {
    if (!form.title.trim()) {
      onNotify("Judul data wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const now = nowIso();
      const existing = form.id ? items.find((i) => i.id === form.id) : null;
      const tags = form.tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const item: VaultItem = {
        id: form.id ?? createId("vault"),
        title: form.title.trim(),
        category: form.category,
        period: form.period.trim() || undefined,
        tags,
        githubUrl: form.githubUrl.trim() || undefined,
        liveUrl: form.liveUrl.trim() || undefined,
        fileName: form.fileName.trim() || undefined,
        content: form.content.trim(),
        targetSection: form.targetSection,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      await onSaveItem(item);
      setModalOpen(false);
      onNotify(form.id ? "Data Brankas diperbarui." : "Data tersimpan ke Brankas.");
    } finally {
      setSaving(false);
    }
  };

  const handleImportGithub = async () => {
    if (!githubInput.trim()) {
      onNotify("Masukkan username atau link profil GitHub.");
      return;
    }
    setImportingGh(true);
    try {
      const { username, items: repoItems } =
        await fetchGithubReposAsVaultItems(githubInput);
      const existingUrls = new Set(
        items
          .map((i) => compactDisplayUrl(i.githubUrl).toLowerCase())
          .filter(Boolean)
      );

      let added = 0;
      for (const repoItem of repoItems) {
        const key = compactDisplayUrl(repoItem.githubUrl).toLowerCase();
        if (!existingUrls.has(key)) {
          await onSaveItem(repoItem);
          existingUrls.add(key);
          added++;
        }
      }

      setActiveCategory("github");
      onNotify(
        added > 0
          ? `${added} repo dari @${username} disimpan ke Brankas.`
          : `Semua repo @${username} sudah ada di Brankas.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menarik repo GitHub.");
    } finally {
      setImportingGh(false);
    }
  };

  const handleUploadOldCv = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingCv(true);
    try {
      let savedCount = 0;
      for (const file of Array.from(files)) {
        const buffer = await file.arrayBuffer();
        const lines = await readDocumentLines({ name: file.name, data: buffer });
        const now = nowIso();
        const title = file.name.replace(/\.[^.]+$/, "");
        await onSaveItem({
          id: createId("vault"),
          title,
          category: "cv_lama",
          period: String(new Date().getFullYear()),
          tags: [file.name.split(".").pop()?.toUpperCase() || "DOC"],
          fileName: file.name,
          content: lines.join("\n").trim(),
          targetSection: "Pengalaman",
          createdAt: now,
          updatedAt: now,
        });
        savedCount++;
      }
      setActiveCategory("cv_lama");
      onNotify(`${savedCount} file CV lama tersimpan di Brankas.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal membaca dokumen CV."
      );
    } finally {
      setUploadingCv(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[28px] font-semibold tracking-tight text-[#23263A]">
            Brankas Diri
          </h1>
          <Badge tone="lavender">{items.length} arsip</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".docx,.pdf,.txt,.md"
            className="hidden"
            onChange={(e) => void handleUploadOldCv(e.target.files)}
          />
          <Button
            variant="secondary"
            disabled={uploadingCv}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" strokeWidth={1.5} />
            {uploadingCv ? "Membaca..." : "Simpan CV Lama"}
          </Button>
          <Button onClick={() => openNewModal("proyek")}>
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Tambah Data
          </Button>
        </div>
      </div>

      {/* Bar Impor GitHub + Pencarian */}
      <Card className="p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <FolderGit2
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#4C5BD4]"
              strokeWidth={1.5}
            />
            <Input
              className="pl-10"
              placeholder="Username / URL GitHub (mis. username-kamu)"
              value={githubInput}
              onChange={(e) => setGithubInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleImportGithub();
              }}
            />
          </div>
          <div className="md:col-span-3">
            <Button
              variant="soft"
              className="w-full"
              disabled={importingGh}
              onClick={() => void handleImportGithub()}
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.5} />
              {importingGh ? "Menarik..." : "Tarik Repo GitHub"}
            </Button>
          </div>
          <div className="relative md:col-span-4">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#9398B0]"
              strokeWidth={1.5}
            />
            <Input
              className="pl-10"
              placeholder="Cari proyek, CV lama, stack..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Filter Kategori Pill dengan layoutId */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1 rounded-full bg-[#F2F3F9] p-1">
            {VAULT_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`relative rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "text-[#4C5BD4]"
                      : "text-[#6B7089] hover:text-[#23263A]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="vault-cat-pill"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-full bg-white shadow-[var(--shadow-control)]"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#6B7089]">
            100% lokal · Klik &ldquo;Masukkan ke CV&rdquo; untuk menarik ke Master Profile
          </span>
        </div>
      </Card>

      {/* Grid Kartu Arsip */}
      {importingGh || uploadingCv ? (
        <ShelfSkeletonGrid count={6} />
      ) : filteredItems.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <PastelBlobEmpty variant="documents" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[#23263A]">
              Brankas Diri masih kosong
            </h3>
            <p className="text-xs text-[#6B7089]">
              Simpan CV lama, proyek, link portofolio, atau tarik repo GitHub kamu sebagai bahan baku CV.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" strokeWidth={1.5} />
              Unggah CV Lama
            </Button>
            <Button onClick={() => openNewModal("proyek")}>
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              Tambah Proyek / Portofolio
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => {
              const style = CATEGORY_STYLE[item.category];
              const Icon = style.icon;
              const ghShort = compactDisplayUrl(item.githubUrl);
              const liveShort = compactDisplayUrl(item.liveUrl);

              return (
                <motion.div
                  key={item.id}
                  layout
                  variants={popItemVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  whileHover={CARD_HOVER}
                  whileTap={CARD_TAP}
                  transition={SNAPPY_SPRING}
                >
                  <Card className="group flex h-full flex-col overflow-hidden hover:border-[#AAB6FF] hover:shadow-[var(--shadow-hover)]">
                    {/* Header Tint */}
                    <div
                      className={`flex items-center justify-between px-4 py-3.5 ${style.tint}`}
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-white text-[#23263A] shadow-[var(--shadow-control)]">
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={style.tone}>
                          {VAULT_CATEGORY_LABEL[item.category]}
                        </Badge>
                        {item.period && (
                          <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-[#6B7089]">
                            {item.period}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Body */}
                    <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                      <div className="space-y-2">
                        <h3 className="line-clamp-1 text-sm font-semibold text-[#23263A]">
                          {item.title}
                        </h3>
                        <p className="line-clamp-3 text-xs leading-relaxed text-[#6B7089] whitespace-pre-line">
                          {item.content || "Belum ada catatan detail."}
                        </p>

                        {/* Tags */}
                        {item.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {item.tags.slice(0, 4).map((tag) => (
                              <Badge key={tag} tone="neutral" className="text-[10px]">
                                {tag}
                              </Badge>
                            ))}
                            {item.tags.length > 4 && (
                              <Badge tone="neutral" className="text-[10px]">
                                +{item.tags.length - 4}
                              </Badge>
                            )}
                          </div>
                        )}

                        {/* Referensi Link GitHub / Demo */}
                        {(ghShort || liveShort) && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {ghShort && (
                              <button
                                type="button"
                                onClick={() =>
                                  void openExternalJobUrl(
                                    normalizeExternalUrl(item.githubUrl)
                                  )
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4C5BD4] hover:underline cursor-pointer"
                              >
                                <FolderGit2 className="h-3 w-3" strokeWidth={1.75} />
                                <span className="max-w-[165px] truncate">
                                  {ghShort}
                                </span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </button>
                            )}
                            {liveShort && (
                              <button
                                type="button"
                                onClick={() =>
                                  void openExternalJobUrl(
                                    normalizeExternalUrl(item.liveUrl)
                                  )
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F6B50] hover:underline cursor-pointer"
                              >
                                <Link2 className="h-3 w-3" strokeWidth={1.75} />
                                <span>Demo</span>
                                <ArrowUpRight className="h-2.5 w-2.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Aksi Bawah */}
                      <div className="flex items-center justify-between gap-2 border-t border-[#F2F3F9] pt-3">
                        <Button
                          size="sm"
                          onClick={() => onApplyItemToCv(item)}
                          className="flex-1"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {item.category === "cv_lama"
                            ? "Gabung ke CV"
                            : "Masukkan ke CV"}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEditModal(item)}
                          aria-label="Edit item"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => void onDeleteItem(item.id)}
                          aria-label="Hapus item"
                        >
                          <Trash2
                            className="h-3.5 w-3.5 text-[#9398B0] hover:text-[#8A1F3A]"
                            strokeWidth={1.5}
                          />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Modal Tambah / Edit Data Brankas */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={FADE_TRANSITION}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#23263A]/35 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={MODAL_TRANSITION}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl"
            >
              <Card className="max-h-[88vh] overflow-y-auto p-6 shadow-[var(--shadow-float)] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Archive
                      className="h-4 w-4 text-[#4C5BD4]"
                      strokeWidth={1.75}
                    />
                    <h2 className="text-base font-semibold text-[#23263A]">
                      {form.id ? "Edit Data Brankas" : "Tambah Data ke Brankas"}
                    </h2>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setModalOpen(false)}
                    aria-label="Tutup"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                </div>

                {/* Pilihan Kategori */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Kategori
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        "proyek",
                        "github",
                        "portofolio",
                        "cv_lama",
                        "catatan",
                      ] as VaultCategory[]
                    ).map((cat) => (
                      <Button
                        key={cat}
                        size="sm"
                        variant={form.category === cat ? "primary" : "secondary"}
                        onClick={() => setForm({ ...form, category: cat })}
                      >
                        {VAULT_CATEGORY_LABEL[cat]}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-medium text-[#6B7089]">
                      Judul Proyek / Dokumen / Portofolio
                    </label>
                    <Input
                      placeholder="VibraCheck — CNC Bearing AI"
                      value={form.title}
                      onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#6B7089]">
                      Tahun / Periode
                    </label>
                    <Input
                      placeholder="2026"
                      value={form.period}
                      onChange={(e) =>
                        setForm({ ...form, period: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#6B7089]">
                      Link GitHub (Referensi CV)
                    </label>
                    <Input
                      placeholder="https://github.com/username/nama-repo"
                      value={form.githubUrl}
                      onChange={(e) =>
                        setForm({ ...form, githubUrl: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#6B7089]">
                      Link Portofolio / Live Demo
                    </label>
                    <Input
                      placeholder="https://demo-kamu.vercel.app"
                      value={form.liveUrl}
                      onChange={(e) =>
                        setForm({ ...form, liveUrl: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#6B7089]">
                      Tech Stack / Tag (pisah koma)
                    </label>
                    <Input
                      placeholder="Python, React, ESP32-S3, FFT"
                      value={form.tagsText}
                      onChange={(e) =>
                        setForm({ ...form, tagsText: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#6B7089]">
                      Masuk ke Seksi CV
                    </label>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {TARGET_SECTIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() =>
                            setForm({ ...form, targetSection: sec })
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            form.targetSection === sec
                              ? "bg-[#EEF0FF] text-[#4C5BD4]"
                              : "bg-[#F2F3F9] text-[#6B7089] hover:text-[#23263A]"
                          }`}
                        >
                          {sec}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#6B7089]">
                    Detail / Poin Pencapaian / Isi Dokumen (1 baris = 1 poin CV)
                  </label>
                  <Textarea
                    rows={5}
                    placeholder="Tulis poin pakai Rumus 5 Warna (Kata Kerja + Tools + Tugas + Dampak + Angka)..."
                    value={form.content}
                    onChange={(e) =>
                      setForm({ ...form, content: e.target.value })
                    }
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="secondary"
                    onClick={() => setModalOpen(false)}
                  >
                    Batal
                  </Button>
                  <Button disabled={saving} onClick={() => void handleSaveForm()}>
                    {saving ? "Menyimpan..." : "Simpan ke Brankas"}
                  </Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
