"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownAZ,
  ArrowUpDown,
  Banknote,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  FolderKanban,
  ListTodo,
  MapPin,
  Search,
  SlidersHorizontal,
  StickyNote,
  Trash2,
} from "lucide-react";
import type {
  ApplicationStatus,
  JobListing,
  StarredJob,
  StarredJobCategory,
  StarredSortMode,
} from "@/types";
import {
  APPLICATION_STATUS_OPTIONS,
  formatRelativePosted,
  openExternalJobUrl,
  sortStarredJobs,
  STARRED_CATEGORIES,
  STARRED_SORT_OPTIONS,
} from "@/lib/job-search";
import { SNAPPY_SPRING } from "@/lib/motion";
import { PastelBlobEmpty } from "@/components/ui/PastelBlob";
import { Badge, Button, Card, Input } from "@/components/ui/primitives";

interface StarredJobsLayerProps {
  starredJobs: StarredJob[];
  onToggleStar: (job: JobListing) => void;
  onUpdateCategory: (url: string, category: StarredJobCategory) => void;
  onUpdateStatus: (url: string, status: ApplicationStatus) => void;
  onUpdateNotes: (url: string, notes: string) => void;
  onOpenJob: (job: JobListing) => void;
  onBackToExplore: () => void;
}

const STARRED_TYPES = ["Semua", "Magang", "Full-time", "Remote", "Beasiswa"];

const STATUS_STYLE: Record<ApplicationStatus, string> = {
  todo: "border-[#E2E4EE] bg-[#F5F6FA] text-[#4B506B]",
  applied: "border-[#C9D0F8] bg-[#EEF0FF] text-[#4C5BD4]",
  interview: "border-[#FDE68A] bg-[#FEF3C7] text-[#B45309]",
  offer: "border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]",
  rejected: "border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C]",
};

function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function StarredJobsLayer({
  starredJobs,
  onToggleStar,
  onUpdateCategory,
  onUpdateStatus,
  onUpdateNotes,
  onOpenJob,
  onBackToExplore,
}: StarredJobsLayerProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ApplicationStatus>(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [typeFilter, setTypeFilter] = useState<string>("Semua");
  const [sortMode, setSortMode] =
    useState<StarredSortMode>("status_todo_first");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [editingNoteUrl, setEditingNoteUrl] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filterOpen && !sortOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        filterOpen &&
        filterRef.current &&
        !filterRef.current.contains(e.target as Node)
      ) {
        setFilterOpen(false);
      }
      if (
        sortOpen &&
        sortRef.current &&
        !sortRef.current.contains(e.target as Node)
      ) {
        setSortOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFilterOpen(false);
        setSortOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [filterOpen, sortOpen]);

  const statusCounts = useMemo(() => {
    const counts: Record<ApplicationStatus, number> = {
      todo: 0,
      applied: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    };
    for (const j of starredJobs) {
      const s = j.applyStatus || "todo";
      counts[s] = (counts[s] ?? 0) + 1;
    }
    return counts;
  }, [starredJobs]);

  const doneCount = starredJobs.length - statusCounts.todo;
  const progressPct =
    starredJobs.length > 0
      ? Math.round((doneCount / starredJobs.length) * 100)
      : 0;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = starredJobs.filter((j) => {
      const st = j.applyStatus || "todo";
      if (statusFilter !== "all" && st !== statusFilter) {
        return false;
      }
      if (categoryFilter !== "Semua" && j.category !== categoryFilter) {
        return false;
      }
      if (typeFilter !== "Semua" && j.jobType !== typeFilter) {
        return false;
      }
      if (q) {
        const hay = `${j.title} ${j.company} ${j.location} ${j.category} ${j.source} ${j.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortStarredJobs(list, sortMode);
  }, [starredJobs, search, statusFilter, categoryFilter, typeFilter, sortMode]);

  const activeFilterCount =
    (categoryFilter !== "Semua" ? 1 : 0) + (typeFilter !== "Semua" ? 1 : 0);
  const activeSortLabel =
    STARRED_SORT_OPTIONS.find((o) => o.id === sortMode)?.label ??
    "Belum Dilamar Dulu";

  const renderSortIcon = (id: StarredSortMode, active: boolean) => {
    const cls = `h-3.5 w-3.5 shrink-0 ${active ? "text-[#4C5BD4]" : "text-[#6B7089]"}`;
    switch (id) {
      case "status_todo_first":
        return <ListTodo className={cls} strokeWidth={1.75} />;
      case "status_applied_first":
        return <CheckCircle2 className={cls} strokeWidth={1.75} />;
      case "posted_newest":
      case "starred_newest":
        return <Clock className={cls} strokeWidth={1.75} />;
      case "category_az":
        return <FolderKanban className={cls} strokeWidth={1.75} />;
      case "salary_desc":
        return <Banknote className={cls} strokeWidth={1.75} />;
      default:
        return <ArrowDownAZ className={cls} strokeWidth={1.75} />;
    }
  };

  if (starredJobs.length === 0) {
    return (
      <Card className="p-12 text-center space-y-3">
        <PastelBlobEmpty variant="documents" />
        <p className="text-sm font-semibold text-[#23263A]">
          Daftar Target Lamar masih kosong
        </p>
        <p className="text-xs text-[#6B7089]">
          Klik ikon bintang pada kartu lowongan di tab Jelajahi untuk memasukkannya ke daftar target lamaran kamu.
        </p>
        <div className="pt-1">
          <Button size="sm" onClick={onBackToExplore}>
            Jelajahi Lowongan
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Ringkasan Progres + Tab Filter Status Cepat */}
      <Card className="p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#EEF0FF] text-[#4C5BD4]">
              <ListTodo className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#23263A]">
                Progres Lamaran: {doneCount} / {starredJobs.length} sudah diproses
              </p>
              <p className="text-[11px] text-[#6B7089]">
                Centang baris saat sudah melamar, atau ubah statusnya langsung di tabel.
              </p>
            </div>
          </div>

          <div className="flex w-full sm:w-auto items-center gap-2.5 sm:min-w-[180px]">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#ECEEF5]">
              <div
                className="h-full rounded-full bg-[#4C5BD4] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-[#4C5BD4] tabular-nums">
              {progressPct}%
            </span>
          </div>
        </div>

        {/* Chip Filter Status */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              statusFilter === "all"
                ? "border-[#4C5BD4] bg-[#4C5BD4] text-white"
                : "border-[#E7E8F0] bg-white text-[#4B506B] hover:border-[#C9D0F0]"
            }`}
          >
            <span>Semua</span>
            <span
              className={`rounded-full px-1.5 text-[10px] font-semibold ${
                statusFilter === "all"
                  ? "bg-white/20 text-white"
                  : "bg-[#F2F3F9] text-[#6B7089]"
              }`}
            >
              {starredJobs.length}
            </span>
          </button>

          {APPLICATION_STATUS_OPTIONS.map((opt) => {
            const active = statusFilter === opt.id;
            const count = statusCounts[opt.id];
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[#4C5BD4] bg-[#EEF0FF] font-semibold text-[#4C5BD4]"
                    : "border-[#E7E8F0] bg-white text-[#4B506B] hover:border-[#C9D0F0]"
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`rounded-full px-1.5 text-[10px] font-semibold ${
                    active
                      ? "bg-[#4C5BD4] text-white"
                      : "bg-[#F2F3F9] text-[#6B7089]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Bar Pencarian + Filter Kategori/Tipe + Urutkan */}
      <Card className="p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#9398B0]"
              strokeWidth={1.5}
            />
            <Input
              className="pl-10"
              placeholder="Cari posisi, perusahaan, lokasi, atau catatan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Dropdown Filter Kategori & Tipe */}
          <div ref={filterRef} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={filterOpen}
              onClick={() => setFilterOpen((o) => !o)}
              className={`inline-flex h-10 items-center gap-2 rounded-[12px] border bg-white px-3.5 text-xs font-medium text-[#23263A] shadow-[var(--shadow-control)] transition-colors cursor-pointer ${
                filterOpen || activeFilterCount > 0
                  ? "border-[#AAB6FF] bg-[#F7F8FF] text-[#4C5BD4]"
                  : "border-[#E7E8F0] hover:border-[#C9D0F0]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>
                Filter
                {activeFilterCount > 0
                  ? `: ${[
                      categoryFilter !== "Semua" ? categoryFilter : null,
                      typeFilter !== "Semua" ? typeFilter : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}`
                  : ""}
              </span>
              {activeFilterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#4C5BD4] px-1 text-[10px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className="h-3.5 w-3.5 text-[#6B7089]" />
            </button>

            <AnimatePresence>
              {filterOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={SNAPPY_SPRING}
                  className="absolute left-0 sm:left-auto sm:right-0 z-40 mt-2 w-64 max-w-[calc(100vw-2.5rem)] origin-top-left sm:origin-top-right rounded-[16px] border border-[#E7E8F0] bg-white p-2 shadow-[var(--shadow-float)] space-y-2"
                >
                  <div>
                    <div className="flex items-center justify-between px-2.5 py-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9398B0]">
                        Kategori Pekerjaan
                      </span>
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryFilter("Semua");
                            setTypeFilter("Semua");
                          }}
                          className="text-[11px] font-medium text-[#4C5BD4] hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    <div className="space-y-0.5">
                      {["Semua", ...STARRED_CATEGORIES].map((cat) => {
                        const active = categoryFilter === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCategoryFilter(cat)}
                            className={`flex w-full items-center justify-between rounded-[10px] px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                              active
                                ? "bg-[#EEF0FF] font-semibold text-[#4C5BD4]"
                                : "font-medium text-[#23263A] hover:bg-[#F2F3F9]"
                            }`}
                          >
                            <span>{cat}</span>
                            {active && (
                              <Check className="h-3.5 w-3.5 text-[#4C5BD4]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-[#ECEEF5] pt-2">
                    <div className="px-2.5 py-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9398B0]">
                        Tipe Lowongan
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      {STARRED_TYPES.map((t) => {
                        const active = typeFilter === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTypeFilter(t)}
                            className={`flex w-full items-center justify-between rounded-[10px] px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                              active
                                ? "bg-[#EEF0FF] font-semibold text-[#4C5BD4]"
                                : "font-medium text-[#23263A] hover:bg-[#F2F3F9]"
                            }`}
                          >
                            <span>{t}</span>
                            {active && (
                              <Check className="h-3.5 w-3.5 text-[#4C5BD4]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dropdown Urutkan */}
          <div ref={sortRef} className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={sortOpen}
              onClick={() => setSortOpen((o) => !o)}
              className={`inline-flex h-10 items-center gap-2 rounded-[12px] border bg-white px-3.5 text-xs font-medium text-[#23263A] shadow-[var(--shadow-control)] transition-colors cursor-pointer ${
                sortOpen
                  ? "border-[#AAB6FF] ring-3 ring-[#BFC8FF]/45"
                  : "border-[#E7E8F0] hover:border-[#C9D0F0]"
              }`}
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[#4C5BD4]" />
              <span className="text-[#6B7089]">Urutkan:</span>
              <span className="font-semibold text-[#23263A]">
                {activeSortLabel}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#6B7089]" />
            </button>

            <AnimatePresence>
              {sortOpen && (
                <motion.div
                  role="listbox"
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={SNAPPY_SPRING}
                  className="absolute right-0 z-40 mt-2 w-60 max-w-[calc(100vw-2.5rem)] origin-top-right rounded-[16px] border border-[#E7E8F0] bg-white p-1.5 shadow-[var(--shadow-float)]"
                >
                  {STARRED_SORT_OPTIONS.map((opt) => {
                    const active = sortMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSortMode(opt.id);
                          setSortOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                          active
                            ? "bg-[#EEF0FF] font-semibold text-[#4C5BD4]"
                            : "font-medium text-[#23263A] hover:bg-[#F2F3F9]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {renderSortIcon(opt.id, active)}
                          <span>{opt.label}</span>
                        </span>
                        {active && (
                          <Check className="h-3.5 w-3.5 text-[#4C5BD4]" />
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Card>

      {/* Tabel To-Do List & Tracker Lamaran */}
      {filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#23263A]">
            Tidak ada lowongan yang cocok dengan filter ini
          </p>
          <p className="text-xs text-[#6B7089]">
            Coba ubah status, kata kunci, atau reset filter kategori dan tipe.
          </p>
        </Card>
      ) : (
        <>
          {/* Mobile Card List (< md) */}
          <div className="space-y-3 md:hidden">
            {filtered.map((job) => {
              const status: ApplicationStatus = job.applyStatus || "todo";
              const isDone = status !== "todo";
              const isRejected = status === "rejected";
              const isEditingNote = editingNoteUrl === job.url;

              return (
                <Card
                  key={job.url}
                  className={`p-3.5 space-y-3 ${isRejected ? "opacity-65" : ""}`}
                >
                  {/* Baris Atas: Checkbox 44x44px + Judul & Info Perusahaan */}
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isDone}
                      aria-label={
                        isDone
                          ? "Tandai belum dilamar"
                          : "Tandai sudah dilamar"
                      }
                      onClick={() =>
                        onUpdateStatus(job.url, isDone ? "todo" : "applied")
                      }
                      className="flex h-11 w-11 -ml-2 -mt-1.5 shrink-0 items-center justify-center rounded-[10px] cursor-pointer"
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-[6px] border transition-colors ${
                          isDone
                            ? status === "rejected"
                              ? "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]"
                              : status === "offer"
                              ? "border-[#16A34A] bg-[#16A34A] text-white"
                              : "border-[#4C5BD4] bg-[#4C5BD4] text-white"
                            : "border-[#CBD0E0] bg-white"
                        }`}
                      >
                        {isDone && (
                          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                        )}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <button
                        type="button"
                        onClick={() => onOpenJob(job)}
                        className={`block w-full text-left text-sm font-semibold leading-snug break-words transition-colors active:text-[#4C5BD4] cursor-pointer ${
                          isRejected
                            ? "line-through text-[#6B7089]"
                            : "text-[#23263A]"
                        }`}
                      >
                        {job.title}
                      </button>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7089]">
                        <span className="font-medium text-[#4B506B]">
                          {job.company}
                        </span>
                        {job.location && (
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="h-3 w-3 shrink-0 text-[#9398B0]" />
                            <span className="break-words">{job.location}</span>
                          </span>
                        )}
                        <span className="rounded bg-[#F2F3F9] px-1.5 py-0.5 text-[10px] font-medium text-[#6B7089]">
                          {job.source}
                        </span>
                        <Badge
                          tone={job.jobType === "Magang" ? "peach" : "mint"}
                        >
                          {job.jobType}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Baris Tengah: Select Status & Kategori */}
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      aria-label="Ubah status lamaran"
                      value={status}
                      onChange={(e) =>
                        onUpdateStatus(
                          job.url,
                          e.target.value as ApplicationStatus
                        )
                      }
                      className={`h-10 w-full min-w-0 rounded-[10px] border px-2.5 text-xs font-semibold cursor-pointer focus:outline-none ${STATUS_STYLE[status]}`}
                    >
                      {APPLICATION_STATUS_OPTIONS.map((opt) => (
                        <option
                          key={opt.id}
                          value={opt.id}
                          className="bg-white text-[#23263A]"
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Ubah kategori lowongan"
                      value={job.category}
                      onChange={(e) =>
                        onUpdateCategory(
                          job.url,
                          e.target.value as StarredJobCategory
                        )
                      }
                      className="h-10 w-full min-w-0 rounded-[10px] border border-[#E7E8F0] bg-white px-2.5 text-xs font-medium text-[#4C5BD4] cursor-pointer focus:border-[#AAB6FF] focus:outline-none"
                    >
                      {STARRED_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Editor / Tampilan Catatan Inline */}
                  {isEditingNote ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            onUpdateNotes(job.url, noteDraft.trim());
                            setEditingNoteUrl(null);
                          } else if (e.key === "Escape") {
                            setEditingNoteUrl(null);
                          }
                        }}
                        placeholder="Tulis catatan (jadwal tes, link form, HR)..."
                        className="h-10 min-w-0 flex-1 rounded-[10px] border border-[#AAB6FF] bg-white px-3 text-xs text-[#23263A] focus:outline-none"
                      />
                      <Button
                        size="sm"
                        className="h-10 shrink-0 px-3 text-xs"
                        onClick={() => {
                          onUpdateNotes(job.url, noteDraft.trim());
                          setEditingNoteUrl(null);
                        }}
                      >
                        Simpan
                      </Button>
                    </div>
                  ) : (
                    job.notes && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteUrl(job.url);
                          setNoteDraft(job.notes || "");
                        }}
                        className="flex w-full items-start gap-1.5 rounded-[10px] bg-[#FFFBEB] px-2.5 py-2 text-left text-xs text-[#92400E] cursor-pointer active:bg-[#FEF3C7]"
                      >
                        <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span className="break-words">{job.notes}</span>
                      </button>
                    )
                  )}

                  {/* Baris Bawah: Tanggal / Gaji + Aksi 44x44px */}
                  <div className="flex items-center justify-between gap-2 border-t border-[#ECEEF5] pt-2">
                    <div className="min-w-0 space-y-0.5 text-[11px] text-[#6B7089]">
                      <p className="truncate">
                        {formatRelativePosted(job.postedTs, job.postedAt)}
                        {job.appliedAt && status !== "todo"
                          ? ` · Dilamar ${formatShortDate(job.appliedAt)}`
                          : ""}
                      </p>
                      {job.salary && (
                        <p className="truncate font-medium text-[#15803D]">
                          {job.salary}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        title="Tambah / edit catatan"
                        aria-label="Tambah atau edit catatan"
                        onClick={() => {
                          if (isEditingNote) {
                            setEditingNoteUrl(null);
                          } else {
                            setEditingNoteUrl(job.url);
                            setNoteDraft(job.notes || "");
                          }
                        }}
                        className={`flex h-11 w-11 items-center justify-center rounded-[10px] transition-colors cursor-pointer ${
                          job.notes || isEditingNote
                            ? "bg-[#FEF3C7] text-[#B45309]"
                            : "text-[#6B7089] active:bg-[#ECEEF5]"
                        }`}
                      >
                        <StickyNote className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="Buka link lowongan"
                        aria-label="Buka link lowongan"
                        onClick={() => void openExternalJobUrl(job.url)}
                        className="flex h-11 w-11 items-center justify-center rounded-[10px] text-[#6B7089] transition-colors active:bg-[#EEF0FF] active:text-[#4C5BD4] cursor-pointer"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="Hapus dari Target Lamar"
                        aria-label="Hapus dari Target Lamar"
                        onClick={() => onToggleStar(job)}
                        className="flex h-11 w-11 items-center justify-center rounded-[10px] text-[#9398B0] transition-colors active:bg-[#FEE2E2] active:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Desktop Table (>= md) */}
          <Card className="hidden md:block overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E7E8F0] bg-[#FAFBFD] text-[11px] font-semibold uppercase tracking-wider text-[#6B7089]">
                  <th className="w-11 px-4 py-3 text-center" title="Tandai sudah dilamar">
                    <Check className="mx-auto h-3.5 w-3.5 text-[#9398B0]" />
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setSortMode("company_az")}
                      className="inline-flex items-center gap-1 hover:text-[#4C5BD4] cursor-pointer"
                    >
                      <span>Posisi & Perusahaan</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </button>
                  </th>
                  <th className="w-44 px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setSortMode("category_az")}
                      className="inline-flex items-center gap-1 hover:text-[#4C5BD4] cursor-pointer"
                    >
                      <span>Kategori & Tipe</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </button>
                  </th>
                  <th className="w-44 px-3 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSortMode((prev) =>
                          prev === "status_todo_first"
                            ? "status_applied_first"
                            : "status_todo_first"
                        )
                      }
                      className="inline-flex items-center gap-1 hover:text-[#4C5BD4] cursor-pointer"
                    >
                      <span>Status</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </button>
                  </th>
                  <th className="w-32 px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setSortMode("posted_newest")}
                      className="inline-flex items-center gap-1 hover:text-[#4C5BD4] cursor-pointer"
                    >
                      <span>Tanggal</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </button>
                  </th>
                  <th className="w-28 px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#ECEEF5] text-xs">
                {filtered.map((job) => {
                  const status: ApplicationStatus = job.applyStatus || "todo";
                  const isDone = status !== "todo";
                  const isRejected = status === "rejected";
                  const isEditingNote = editingNoteUrl === job.url;

                  return (
                    <tr
                      key={job.url}
                      className={`group transition-colors hover:bg-[#F7F8FC] ${
                        isRejected ? "opacity-65" : ""
                      }`}
                    >
                      {/* Checkbox To-Do */}
                      <td className="px-4 py-3.5 text-center align-top">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isDone}
                          aria-label={
                            isDone
                              ? "Tandai belum dilamar"
                              : "Tandai sudah dilamar"
                          }
                          title={
                            isDone
                              ? "Klik untuk kembalikan ke Belum Dilamar"
                              : "Tandai Sudah Dilamar"
                          }
                          onClick={() =>
                            onUpdateStatus(job.url, isDone ? "todo" : "applied")
                          }
                          className={`mt-0.5 flex h-5 w-5 mx-auto items-center justify-center rounded-[6px] border transition-colors cursor-pointer ${
                            isDone
                              ? status === "rejected"
                                ? "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]"
                                : status === "offer"
                                ? "border-[#16A34A] bg-[#16A34A] text-white"
                                : "border-[#4C5BD4] bg-[#4C5BD4] text-white"
                              : "border-[#CBD0E0] bg-white hover:border-[#4C5BD4]"
                          }`}
                        >
                          {isDone && (
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          )}
                        </button>
                      </td>

                      {/* Posisi, Perusahaan, Lokasi, Catatan */}
                      <td className="px-3 py-3.5 align-top">
                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => onOpenJob(job)}
                            className={`text-left text-[13px] font-semibold leading-snug transition-colors hover:text-[#4C5BD4] cursor-pointer ${
                              isRejected
                                ? "line-through text-[#6B7089]"
                                : "text-[#23263A]"
                            }`}
                          >
                            {job.title}
                          </button>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#6B7089]">
                            <span className="font-medium text-[#4B506B]">
                              {job.company}
                            </span>
                            {job.location && (
                              <span className="inline-flex items-center gap-0.5">
                                <MapPin className="h-3 w-3 text-[#9398B0]" />
                                {job.location}
                              </span>
                            )}
                            <span className="rounded bg-[#F2F3F9] px-1.5 py-0.5 text-[10px] font-medium text-[#6B7089]">
                              {job.source}
                            </span>
                          </div>

                          {isEditingNote ? (
                            <div className="flex items-center gap-1.5 pt-1">
                              <input
                                type="text"
                                autoFocus
                                value={noteDraft}
                                onChange={(e) => setNoteDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    onUpdateNotes(job.url, noteDraft.trim());
                                    setEditingNoteUrl(null);
                                  } else if (e.key === "Escape") {
                                    setEditingNoteUrl(null);
                                  }
                                }}
                                placeholder="Tulis catatan (jadwal tes, link form, HR)..."
                                className="h-7 flex-1 rounded-[8px] border border-[#AAB6FF] bg-white px-2.5 text-[11px] text-[#23263A] focus:outline-none"
                              />
                              <Button
                                size="sm"
                                className="h-7 px-2.5 text-[11px]"
                                onClick={() => {
                                  onUpdateNotes(job.url, noteDraft.trim());
                                  setEditingNoteUrl(null);
                                }}
                              >
                                Simpan
                              </Button>
                            </div>
                          ) : (
                            job.notes && (
                              <p
                                onClick={() => {
                                  setEditingNoteUrl(job.url);
                                  setNoteDraft(job.notes || "");
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-[#FFFBEB] px-2 py-0.5 text-[11px] text-[#92400E] cursor-pointer hover:bg-[#FEF3C7]"
                              >
                                <StickyNote className="h-3 w-3 shrink-0" />
                                <span>{job.notes}</span>
                              </p>
                            )
                          )}
                        </div>
                      </td>

                      {/* Kategori & Tipe */}
                      <td className="px-3 py-3.5 align-top">
                        <div className="flex flex-col items-start gap-1.5">
                          <select
                            aria-label="Ubah kategori lowongan"
                            value={job.category}
                            onChange={(e) =>
                              onUpdateCategory(
                                job.url,
                                e.target.value as StarredJobCategory
                              )
                            }
                            className="max-w-full rounded-[8px] border border-[#E7E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#4C5BD4] cursor-pointer focus:border-[#AAB6FF] focus:outline-none"
                          >
                            {STARRED_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <Badge
                            tone={job.jobType === "Magang" ? "peach" : "mint"}
                          >
                            {job.jobType}
                          </Badge>
                        </div>
                      </td>

                      {/* Status Dropdown */}
                      <td className="px-3 py-3.5 align-top">
                        <div className="space-y-1">
                          <select
                            aria-label="Ubah status lamaran"
                            value={status}
                            onChange={(e) =>
                              onUpdateStatus(
                                job.url,
                                e.target.value as ApplicationStatus
                              )
                            }
                            className={`w-full rounded-[10px] border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer focus:outline-none ${STATUS_STYLE[status]}`}
                          >
                            {APPLICATION_STATUS_OPTIONS.map((opt) => (
                              <option
                                key={opt.id}
                                value={opt.id}
                                className="bg-white text-[#23263A]"
                              >
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          {job.appliedAt && status !== "todo" && (
                            <p className="px-1 text-[10px] text-[#9398B0]">
                              Dilamar {formatShortDate(job.appliedAt)}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Tanggal / Gaji */}
                      <td className="px-3 py-3.5 align-top text-[11px] text-[#6B7089]">
                        <div className="space-y-0.5">
                          <p>
                            {formatRelativePosted(job.postedTs, job.postedAt)}
                          </p>
                          {job.salary && (
                            <p className="font-medium text-[#15803D]">
                              {job.salary}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Aksi Cepat */}
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            title="Tambah / edit catatan"
                            aria-label="Tambah atau edit catatan"
                            onClick={() => {
                              if (isEditingNote) {
                                setEditingNoteUrl(null);
                              } else {
                                setEditingNoteUrl(job.url);
                                setNoteDraft(job.notes || "");
                              }
                            }}
                            className={`flex h-7 w-7 items-center justify-center rounded-[8px] transition-colors cursor-pointer ${
                              job.notes || isEditingNote
                                ? "bg-[#FEF3C7] text-[#B45309]"
                                : "text-[#6B7089] hover:bg-[#ECEEF5] hover:text-[#23263A]"
                            }`}
                          >
                            <StickyNote className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Buka link lowongan"
                            aria-label="Buka link lowongan"
                            onClick={() => void openExternalJobUrl(job.url)}
                            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#6B7089] transition-colors hover:bg-[#EEF0FF] hover:text-[#4C5BD4] cursor-pointer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Hapus dari Target Lamar"
                            aria-label="Hapus dari Target Lamar"
                            onClick={() => onToggleStar(job)}
                            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#9398B0] transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </Card>
        </>
      )}
    </div>
  );
}
