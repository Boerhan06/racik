"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownAZ,
  ArrowUpDown,
  Banknote,
  Building2,
  Check,
  ChevronDown,
  Clock,
  FolderKanban,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
} from "lucide-react";
import type {
  JobListing,
  StarredJob,
  StarredJobCategory,
  StarredSortMode,
} from "@/types";
import {
  formatRelativePosted,
  sortStarredJobs,
  STARRED_CATEGORIES,
  STARRED_SORT_OPTIONS,
} from "@/lib/job-search";
import {
  CARD_HOVER,
  CARD_TAP,
  popItemVariants,
  SNAPPY_SPRING,
} from "@/lib/motion";
import { PastelBlobEmpty } from "@/components/ui/PastelBlob";
import { Badge, Button, Card, Input } from "@/components/ui/primitives";

interface StarredJobsLayerProps {
  starredJobs: StarredJob[];
  onToggleStar: (job: JobListing) => void;
  onUpdateCategory: (url: string, category: StarredJobCategory) => void;
  onOpenJob: (job: JobListing) => void;
  onBackToExplore: () => void;
}

const SHELF_TINTS = [
  "bg-[#EEF0FF]",
  "bg-[#CFF1E3]/60",
  "bg-[#FFE0CF]/60",
  "bg-[#FFD9E6]/60",
];

const STARRED_TYPES = ["Semua", "Magang", "Full-time", "Remote", "Beasiswa"];

export function StarredJobsLayer({
  starredJobs,
  onToggleStar,
  onUpdateCategory,
  onOpenJob,
  onBackToExplore,
}: StarredJobsLayerProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [typeFilter, setTypeFilter] = useState<string>("Semua");
  const [sortMode, setSortMode] = useState<StarredSortMode>("starred_newest");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = starredJobs.filter((j) => {
      if (categoryFilter !== "Semua" && j.category !== categoryFilter) {
        return false;
      }
      if (typeFilter !== "Semua" && j.jobType !== typeFilter) {
        return false;
      }
      if (q) {
        const hay = `${j.title} ${j.company} ${j.location} ${j.category} ${j.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortStarredJobs(list, sortMode);
  }, [starredJobs, search, categoryFilter, typeFilter, sortMode]);

  const activeFilterCount =
    (categoryFilter !== "Semua" ? 1 : 0) + (typeFilter !== "Semua" ? 1 : 0);
  const activeSortLabel =
    STARRED_SORT_OPTIONS.find((o) => o.id === sortMode)?.label ??
    "Baru Dibintangi";

  const renderSortIcon = (id: StarredSortMode, active: boolean) => {
    const cls = `h-3.5 w-3.5 shrink-0 ${active ? "text-[#4C5BD4]" : "text-[#6B7089]"}`;
    switch (id) {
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
          Belum ada lowongan yang dibintangi
        </p>
        <p className="text-xs text-[#6B7089]">
          Klik ikon bintang pada kartu lowongan di tab Jelajahi untuk menyimpan
          incaran kamu di sini.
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
    <div className="space-y-5">
      {/* Bar Pencarian + Filter Kategori/Tipe + Urutkan */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#9398B0]"
              strokeWidth={1.5}
            />
            <Input
              className="pl-10"
              placeholder="Cari di lowongan dibintangi (posisi, perusahaan, lokasi)..."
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
                  className="absolute right-0 z-40 mt-2 w-64 origin-top-right rounded-[16px] border border-[#E7E8F0] bg-white p-2 shadow-[var(--shadow-float)] space-y-2"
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
                  className="absolute right-0 z-40 mt-2 w-60 origin-top-right rounded-[16px] border border-[#E7E8F0] bg-white p-1.5 shadow-[var(--shadow-float)]"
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

      {filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#23263A]">
            Tidak ada lowongan yang cocok dengan filter ini
          </p>
          <p className="text-xs text-[#6B7089]">
            Coba ubah kata kunci atau reset filter kategori dan tipe.
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((job, idx) => {
              const tint = SHELF_TINTS[idx % SHELF_TINTS.length];
              const initial = (job.company || "L").charAt(0).toUpperCase();
              return (
                <motion.div
                  key={job.url}
                  layout
                  variants={popItemVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  whileHover={CARD_HOVER}
                  whileTap={CARD_TAP}
                  transition={SNAPPY_SPRING}
                >
                  <Card
                    onClick={() => onOpenJob(job)}
                    className="group flex h-full flex-col overflow-hidden cursor-pointer transition-all hover:border-[#AAB6FF] hover:shadow-[var(--shadow-hover)]"
                  >
                    <div
                      className={`flex items-center justify-between gap-2 px-4 py-3.5 ${tint}`}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white text-sm font-bold text-[#23263A] shadow-[var(--shadow-control)]">
                        {initial}
                      </div>
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Badge
                          className="max-w-[95px] truncate"
                          tone={
                            job.source === "LinkedIn" ? "lavender" : "neutral"
                          }
                        >
                          {job.source}
                        </Badge>
                        <Badge
                          className="shrink-0"
                          tone={job.jobType === "Magang" ? "peach" : "mint"}
                        >
                          {job.jobType}
                        </Badge>
                        <button
                          type="button"
                          aria-label="Hapus dari dibintangi"
                          title="Hapus dari dibintangi"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleStar(job);
                          }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#D97706] shadow-xs transition-colors hover:bg-white cursor-pointer"
                        >
                          <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#D97706]" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <select
                            aria-label="Ubah kategori lowongan"
                            value={job.category}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              onUpdateCategory(
                                job.url,
                                e.target.value as StarredJobCategory
                              )
                            }
                            className="rounded-md border border-[#E7E8F0] bg-[#F7F8FC] px-2 py-0.5 text-[11px] font-medium text-[#4C5BD4] cursor-pointer focus:border-[#AAB6FF] focus:outline-none"
                          >
                            {STARRED_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#23263A] group-hover:text-[#4C5BD4] transition-colors">
                          {job.title}
                        </h3>
                        <p className="flex items-center gap-1.5 truncate text-xs text-[#6B7089]">
                          <Building2
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.5}
                          />
                          <span className="truncate">{job.company}</span>
                        </p>
                        <p className="flex items-center gap-1.5 truncate text-xs text-[#6B7089]">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.5}
                          />
                          <span className="truncate">{job.location}</span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between border-t border-[#E7E8F0] pt-3 text-[11px] text-[#9398B0]">
                        <span className="truncate max-w-[140px]">
                          {job.salary ||
                            formatRelativePosted(job.postedTs, job.postedAt)}
                        </span>
                        <span className="font-semibold text-[#4C5BD4] shrink-0">
                          Lihat detail →
                        </span>
                      </div>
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
