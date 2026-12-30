"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownAZ,
  ArrowUpDown,
  Banknote,
  Briefcase,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  X,
} from "lucide-react";
import type {
  AnswerTemplate,
  ApplicationStatus,
  ExperienceFilterId,
  IslandFilterId,
  JobListing,
  JobSearchMode,
  JobSortMode,
  MasterProfile,
  StarredJob,
  StarredJobCategory,
} from "@/types";
import { JobCaptureModal } from "./JobCaptureModal";
import { StarredJobsLayer } from "./StarredJobsLayer";
import {
  EXPERIENCE_FILTERS,
  fetchJobDetailText,
  formatRelativePosted,
  getExperienceMatchRank,
  INDONESIA_ISLANDS,
  JOB_FIELD_PRESETS_TEKNIK,
  JOB_FIELD_PRESETS_UMUM,
  JOB_PORTAL_FILTERS,
  JOB_SORT_OPTIONS,
  JOB_TYPE_FILTERS,
  JOBS_PER_PAGE,
  matchesIslandFilter,
  matchesPortalFilter,
  openExternalJobUrl,
  searchJobsRealtime,
  sortJobListings,
} from "@/lib/job-search";
import {
  CARD_HOVER,
  CARD_TAP,
  FADE_TRANSITION,
  MODAL_TRANSITION,
  popItemVariants,
  SNAPPY_SPRING,
} from "@/lib/motion";
import { PastelBlobEmpty } from "@/components/ui/PastelBlob";
import { Badge, type BadgeTone, Button, Card, Input } from "@/components/ui/primitives";
import { ShelfSkeletonGrid } from "@/components/ui/Skeleton";

interface JobsViewProps {
  profile: MasterProfile;
  answers: AnswerTemplate[];
  starredJobs: StarredJob[];
  onToggleStar: (job: JobListing) => void;
  onUpdateStarCategory: (url: string, category: StarredJobCategory) => void;
  onUpdateStarStatus: (url: string, status: ApplicationStatus) => void;
  onUpdateStarNotes: (url: string, notes: string) => void;
  onApplyToEditor: (job: {
    company: string;
    role: string;
    jdText: string;
  }) => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_QUERY_TEKNIK = "Software Engineer AI";
const DEFAULT_QUERY_UMUM = "Administrasi Staff";

const SHELF_TINTS = [
  "bg-[#FAF8FD]",
  "bg-[#FAF8FD]",
  "bg-[#FAF8FD]",
  "bg-[#FAF8FD]",
];

function getSourceBadgeTone(source: string): BadgeTone {
  if (source === "LinkedIn") return "lavender";
  return "mint";
}

function getExpBadgeTone(expLabel?: string | null): BadgeTone {
  if (!expLabel) return "neutral";
  const lower = expLabel.toLowerCase();
  if (
    lower.includes("magang") ||
    lower.includes("0–6") ||
    lower.includes("0-6") ||
    lower.includes("< 1") ||
    lower.includes("fresh")
  ) {
    return "peach";
  }
  if (lower.includes("1–2") || lower.includes("1-2")) {
    return "mint";
  }
  if (lower.includes("3–5") || lower.includes("3-5") || lower.includes("5+")) {
    return "lavender";
  }
  return "butter";
}

export function JobsView({
  profile,
  answers,
  starredJobs,
  onToggleStar,
  onUpdateStarCategory,
  onUpdateStarStatus,
  onUpdateStarNotes,
  onApplyToEditor,
  onNotify,
}: JobsViewProps) {
  const [activeLayer, setActiveLayer] = useState<"explore" | "starred">(
    "explore"
  );
  const starredUrlSet = useMemo(
    () => new Set(starredJobs.map((j) => j.url)),
    [starredJobs]
  );
  const [searchMode, setSearchMode] = useState<JobSearchMode>("teknik");
  const [query, setQuery] = useState(DEFAULT_QUERY_TEKNIK);
  const [location, setLocation] = useState("Indonesia");
  const [jobType, setJobType] = useState("all");
  const [portal, setPortal] = useState("linkedin");
  const [sortMode, setSortMode] = useState<JobSortMode>("linkedin_first");
  const [islandFilter, setIslandFilter] = useState<IslandFilterId>("all");
  const [subRegionFilter, setSubRegionFilter] = useState<string>("all");
  const [expFilter, setExpFilter] = useState<ExperienceFilterId>("all");
  const [includeRemoteId, setIncludeRemoteId] = useState<boolean>(true);
  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [remotePage, setRemotePage] = useState(1);
  const [hasMoreRemote, setHasMoreRemote] = useState(true);
  const [activeJob, setActiveJob] = useState<JobListing | null>(null);
  const [detailText, setDetailText] = useState("");
  const [loadingDetail, setLoadingDetail] = useState(false);

  const selectedIsland = useMemo(
    () => INDONESIA_ISLANDS.find((item) => item.id === islandFilter) ?? null,
    [islandFilter]
  );

  const sortedJobs = useMemo(() => {
    const baseSorted = sortJobListings(jobs, sortMode);
    const portalMatched = baseSorted.filter((job) =>
      matchesPortalFilter(job, portal)
    );
    const islandMatched = portalMatched.filter((job) =>
      matchesIslandFilter(job, islandFilter, subRegionFilter, includeRemoteId)
    );
    if (expFilter === "all") return islandMatched;

    const exactMatches: JobListing[] = [];
    const unspecifiedMatches: JobListing[] = [];
    for (const job of islandMatched) {
      const rank = getExperienceMatchRank(job, expFilter);
      if (rank === 0) exactMatches.push(job);
      else if (rank === 1) unspecifiedMatches.push(job);
    }
    return [...exactMatches, ...unspecifiedMatches];
  }, [jobs, sortMode, portal, islandFilter, subRegionFilter, includeRemoteId, expFilter]);

  useEffect(() => {
    if (!sortOpen && !filterOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        sortOpen &&
        sortMenuRef.current &&
        !sortMenuRef.current.contains(event.target as Node)
      ) {
        setSortOpen(false);
      }
      if (
        filterOpen &&
        filterMenuRef.current &&
        !filterMenuRef.current.contains(event.target as Node)
      ) {
        setFilterOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSortOpen(false);
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sortOpen, filterOpen]);

  const activeFilterCount =
    (jobType !== "all" ? 1 : 0) +
    (portal !== "linkedin" ? 1 : 0) +
    (islandFilter !== "all" ? 1 : 0) +
    (subRegionFilter !== "all" ? 1 : 0) +
    (expFilter !== "all" ? 1 : 0);
  const activeTypeLabel =
    JOB_TYPE_FILTERS.find((t) => t.id === jobType)?.label ?? "Semua";
  const activePortalLabel =
    JOB_PORTAL_FILTERS.find((p) => p.id === portal)?.label ?? "LinkedIn (Top 1)";

  const activeSortLabel =
    JOB_SORT_OPTIONS.find((opt) => opt.id === sortMode)?.label ??
    "Prioritas LinkedIn (Top 1)";

  const activeFieldPresets =
    searchMode === "teknik" ? JOB_FIELD_PRESETS_TEKNIK : JOB_FIELD_PRESETS_UMUM;

  const handleSwitchSearchMode = (nextMode: JobSearchMode) => {
    if (nextMode === searchMode) return;
    setSearchMode(nextMode);
    const trimmed = query.trim();
    if (
      nextMode === "umum" &&
      (trimmed === DEFAULT_QUERY_TEKNIK || trimmed === "")
    ) {
      setQuery(DEFAULT_QUERY_UMUM);
    } else if (
      nextMode === "teknik" &&
      (trimmed === DEFAULT_QUERY_UMUM || trimmed === "")
    ) {
      setQuery(DEFAULT_QUERY_TEKNIK);
    }
  };

  const resetAllFilters = () => {
    setJobType("all");
    setPortal("linkedin");
    setIslandFilter("all");
    setSubRegionFilter("all");
    setExpFilter("all");
    setIncludeRemoteId(true);
    setLocation("Indonesia");
    setCurrentPage(1);
  };

  const handleSelectIsland = (nextIsland: IslandFilterId) => {
    setIslandFilter(nextIsland);
    setSubRegionFilter("all");
    setCurrentPage(1);
    const meta = INDONESIA_ISLANDS.find((item) => item.id === nextIsland);
    if (!meta || nextIsland === "all") {
      setLocation("Indonesia");
      return;
    }
    setLocation(meta.searchLocation || meta.label);
  };

  const handleSelectSubRegion = (nextSubId: string, searchLoc?: string) => {
    setSubRegionFilter(nextSubId);
    setCurrentPage(1);
    if (nextSubId === "all") {
      setLocation(selectedIsland?.searchLocation || selectedIsland?.label || "Indonesia");
      return;
    }
    setLocation(searchLoc || nextSubId);
  };

  const renderSortIcon = (id: JobSortMode, active: boolean) => {
    const cls = `h-3.5 w-3.5 shrink-0 ${active ? "text-[#4C1D95]" : "text-[#5C4D73]"}`;
    switch (id) {
      case "newest_top3":
      case "newest":
        return <Clock className={cls} strokeWidth={1.75} />;
      case "salary_desc":
        return <Banknote className={cls} strokeWidth={1.75} />;
      case "company_az":
        return <ArrowDownAZ className={cls} strokeWidth={1.75} />;
      default:
        return <Sparkles className={cls} strokeWidth={1.75} />;
    }
  };

  const totalPages = Math.max(1, Math.ceil(sortedJobs.length / JOBS_PER_PAGE));
  const pagedJobs = useMemo(() => {
    const start = (currentPage - 1) * JOBS_PER_PAGE;
    return sortedJobs.slice(start, start + JOBS_PER_PAGE);
  }, [sortedJobs, currentPage]);

  const handleSearch = async (
    customQuery?: string,
    customLocation?: string,
    customPortal?: string
  ) => {
    const q = (customQuery ?? query).trim();
    if (!q) {
      onNotify("Masukkan kata kunci pencarian.");
      return;
    }
    const targetLocation = (customLocation ?? location).trim() || "Indonesia";
    const targetPortal = customPortal ?? portal;
    setLoading(true);
    setJobs([]);
    setWarnings([]);
    setCurrentPage(1);
    setRemotePage(1);
    try {
      const res = await searchJobsRealtime({
        query: q,
        location: targetLocation,
        jobType,
        portals: [targetPortal],
        page: 1,
        enrichDetails: true,
      });
      const strictJobs = res.jobs.filter((j) =>
        matchesPortalFilter(j, targetPortal)
      );
      setJobs(strictJobs);
      setWarnings(res.warnings);
      setHasMoreRemote(res.hasMore ?? strictJobs.length >= 10);
      setActiveJob(null);
      setDetailText("");
      onNotify(`Ditemukan ${strictJobs.length} lowongan.`);
    } catch (err) {
      onNotify(
        `Gagal mencari: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMoreRemote = async (advancePage = false) => {
    if (!hasMoreRemote || loadingMore) return;

    const nextRemote = remotePage + 1;
    setLoadingMore(true);
    try {
      const res = await searchJobsRealtime({
        query: query.trim(),
        location: location.trim() || "Indonesia",
        jobType,
        portals: [portal],
        page: nextRemote,
        enrichDetails: true,
      });
      const existing = new Set(jobs.map((j) => j.url));
      const fresh = res.jobs.filter((j) => !existing.has(j.url));
      if (fresh.length === 0) {
        setHasMoreRemote(false);
        onNotify("Tidak ada lowongan tambahan.");
      } else {
        setJobs((prev) => [...prev, ...fresh]);
        setRemotePage(nextRemote);
        if (advancePage) {
          setCurrentPage((p) => p + 1);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        onNotify(`+${fresh.length} lowongan baru dimuat.`);
      }
    } catch (err) {
      onNotify(
        `Gagal memuat halaman berikutnya: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const handleNextPage = async () => {
    if (currentPage < totalPages) {
      setCurrentPage((p) => p + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    await handleLoadMoreRemote(true);
  };

  const handleOpenJobModal = async (job: JobListing) => {
    setActiveJob(job);
    setDetailText(job.snippet);
    setLoadingDetail(true);
    try {
      const full = await fetchJobDetailText(job.url, job.source);
      setDetailText(full);
    } catch {
      // tetap tampilkan snippet jika portal butuh login
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] font-semibold tracking-tight text-[#1B0F2E]">
            Lowongan
          </h1>
          <div className="inline-flex rounded-[12px] border border-[#E6DDF2] bg-[#FAF8FD] p-1">
            <button
              type="button"
              onClick={() => setActiveLayer("explore")}
              className={`rounded-[9px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                activeLayer === "explore"
                  ? "bg-white text-[#1B0F2E] shadow-xs"
                  : "text-[#5C4D73] hover:text-[#1B0F2E]"
              }`}
            >
              Jelajahi
            </button>
            <button
              type="button"
              onClick={() => setActiveLayer("starred")}
              className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                activeLayer === "starred"
                  ? "bg-white text-[#1B0F2E] shadow-xs"
                  : "text-[#5C4D73] hover:text-[#1B0F2E]"
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  starredJobs.length > 0
                    ? "fill-[#F59E0B] text-[#4C1D95]"
                    : "text-[#5C4D73]"
                }`}
              />
              <span>Target Lamar</span>
              {starredJobs.length > 0 && (
                <span className="rounded-full bg-[#FEF3C7] px-1.5 py-0.2 text-[10px] font-semibold text-[#4C1D95]">
                  {starredJobs.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="sm"
            variant="soft"
            onClick={() => setCaptureOpen(true)}
          >
            <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
            Tangkap SS / Teks
          </Button>

          {/* Custom Animated Sort Dropdown (hanya di layer Jelajahi) */}
          {activeLayer === "explore" && (
          <div ref={sortMenuRef} className="relative max-w-full">
          <motion.button
            type="button"
            aria-label="Urutkan lowongan"
            aria-haspopup="listbox"
            aria-expanded={sortOpen}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            transition={SNAPPY_SPRING}
            onClick={() => setSortOpen((prev) => !prev)}
            className={`inline-flex min-h-[40px] max-w-full items-center gap-2 rounded-[12px] border bg-white px-3 text-xs font-medium text-[#1B0F2E] shadow-[var(--shadow-control)] transition-colors cursor-pointer sm:gap-2.5 sm:px-3.5 ${
              sortOpen
                ? "border-[#5B21B6] ring-3 ring-[#4C1D95]/45"
                : "border-[#E6DDF2] hover:border-[#CBBBE8]"
            }`}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-[#F3EEF9] text-[#4C1D95]">
              <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.75} />
            </span>
            <span className="hidden text-[#5C4D73] sm:inline">Urutkan:</span>
            <span className="min-w-0 truncate font-semibold text-[#1B0F2E]">
              {activeSortLabel}
            </span>
            <motion.span
              animate={{ rotate: sortOpen ? 180 : 0 }}
              transition={SNAPPY_SPRING}
              className="ml-0.5 shrink-0 text-[#5C4D73]"
            >
              <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
            </motion.span>
          </motion.button>

          <AnimatePresence>
            {sortOpen && (
              <motion.div
                role="listbox"
                aria-label="Pilihan urutan lowongan"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={SNAPPY_SPRING}
                className="absolute left-0 z-40 mt-2 w-56 max-w-[calc(100vw-2rem)] origin-top-left rounded-[16px] border border-[#E6DDF2] bg-white p-1.5 shadow-[var(--shadow-float)] sm:left-auto sm:right-0 sm:origin-top-right"
              >
                {JOB_SORT_OPTIONS.map((opt) => {
                  const active = sortMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setSortMode(opt.id);
                        setCurrentPage(1);
                        setSortOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-[10px] px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? "bg-[#F3EEF9] font-semibold text-[#4C1D95]"
                          : "font-medium text-[#1B0F2E] hover:bg-[#F3EEF9]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        {renderSortIcon(opt.id, active)}
                        <span>{opt.label}</span>
                      </span>
                      {active && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[#4C1D95]"
                          strokeWidth={2.25}
                        />
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
          </div>
          )}
        </div>
      </div>

      {activeLayer === "starred" ? (
        <StarredJobsLayer
          starredJobs={starredJobs}
          onToggleStar={onToggleStar}
          onUpdateCategory={onUpdateStarCategory}
          onUpdateStatus={onUpdateStarStatus}
          onUpdateNotes={onUpdateStarNotes}
          onOpenJob={(job) => void handleOpenJobModal(job)}
          onBackToExplore={() => setActiveLayer("explore")}
        />
      ) : (
      <>
      {/* Bar Pencarian + Preset Bidang */}
      <Card className="p-4 sm:p-5 space-y-4">
        {/* Segmented Toggle Mode Pencarian */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Mode pencarian lowongan"
            className="inline-flex max-w-full flex-wrap rounded-[12px] border border-[#E6DDF2] bg-[#FAF8FD] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={searchMode === "teknik"}
              onClick={() => handleSwitchSearchMode("teknik")}
              className={`min-h-[40px] rounded-[9px] px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                searchMode === "teknik"
                  ? "bg-white font-semibold text-[#4C1D95] shadow-xs"
                  : "font-medium text-[#5C4D73] hover:text-[#1B0F2E]"
              }`}
            >
              Teknik &amp; IT
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={searchMode === "umum"}
              onClick={() => handleSwitchSearchMode("umum")}
              className={`min-h-[40px] rounded-[9px] px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                searchMode === "umum"
                  ? "bg-white font-semibold text-[#4C1D95] shadow-xs"
                  : "font-medium text-[#5C4D73] hover:text-[#1B0F2E]"
              }`}
            >
              Umum
            </button>
          </div>
          <span className="text-[11px] text-[#5C4D73]">
            {searchMode === "teknik"
              ? "Fokus rekayasa, perangkat lunak, AI, dan data"
              : "Fokus administrasi, keuangan, pemasaran, kreatif, dan layanan"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative min-w-0 md:col-span-6">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#8677A1]"
              strokeWidth={1.5}
            />
            <Input
              className="w-full min-w-0 pl-10"
              placeholder={
                searchMode === "teknik"
                  ? "Cari posisi (AI Engineer, Mekatronika, Backend)..."
                  : "Cari posisi (Admin, Akuntansi, Marketing, HRD, CS)..."
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleSearch();
              }}
            />
          </div>
          <div className="relative min-w-0 md:col-span-4">
            <MapPin
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#8677A1]"
              strokeWidth={1.5}
            />
            <Input
              className="w-full min-w-0 pl-10"
              placeholder="Lokasi (Indonesia, Jakarta, Remote)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleSearch();
              }}
            />
          </div>
          <div className="min-w-0 md:col-span-2">
            <Button
              className="min-h-[40px] w-full"
              disabled={loading}
              onClick={() => void handleSearch()}
            >
              <Search className="h-4 w-4" strokeWidth={1.5} />
              {loading ? "Memverifikasi..." : "Cari"}
            </Button>
          </div>
        </div>

        {loading && (
          <p className="text-[11px] font-medium text-[#4C1D95]">
            Mencari &amp; memverifikasi pengalaman dari Top 3 ID...
          </p>
        )}

        {/* Filter Pulau + Pengalaman */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[40px] max-w-full min-w-0 items-center gap-1.5 rounded-[12px] border border-[#E6DDF2] bg-[#FAFBFD] px-2.5 py-1.5 text-xs text-[#5C4D73]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#4C1D95]" strokeWidth={1.75} />
              <span className="shrink-0 font-medium">Pulau</span>
              <select
                aria-label="Filter Pulau"
                value={islandFilter}
                onChange={(e) => handleSelectIsland(e.target.value as IslandFilterId)}
                className="min-w-0 max-w-full truncate bg-transparent font-semibold text-[#1B0F2E] focus:outline-none cursor-pointer"
              >
                {INDONESIA_ISLANDS.map((island) => (
                  <option key={island.id} value={island.id}>
                    {island.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex min-h-[40px] max-w-full min-w-0 items-center gap-1.5 rounded-[12px] border border-[#E6DDF2] bg-[#FAFBFD] px-2.5 py-1.5 text-xs text-[#5C4D73]">
              <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#4C1D95]" strokeWidth={1.75} />
              <span className="shrink-0 font-medium">Pengalaman</span>
              <select
                aria-label="Filter Pengalaman"
                value={expFilter}
                onChange={(e) => {
                  setExpFilter(e.target.value as ExperienceFilterId);
                  setCurrentPage(1);
                }}
                className="min-w-0 max-w-full truncate bg-transparent font-semibold text-[#1B0F2E] focus:outline-none cursor-pointer"
              >
                {EXPERIENCE_FILTERS.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.label}
                  </option>
                ))}
              </select>
            </label>

            {islandFilter !== "all" && islandFilter !== "remote_id" && (
              <button
                type="button"
                aria-pressed={includeRemoteId}
                onClick={() => {
                  setIncludeRemoteId((prev) => !prev);
                  setCurrentPage(1);
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer sm:min-h-[34px] ${
                  includeRemoteId
                    ? "border-[#5B21B6] bg-[#F3EEF9] text-[#4C1D95]"
                    : "border-[#E6DDF2] bg-white text-[#5C4D73] hover:border-[#CBBBE8]"
                }`}
              >
                {includeRemoteId && <Check className="h-3 w-3" strokeWidth={2.25} />}
                <span>Sertakan Remote ID</span>
              </button>
            )}

            <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
              <button
                type="button"
                title="Buka pencarian langsung di JobStreet (browser)"
                onClick={() => {
                  const qSlug = (query.trim() || "software-engineer")
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, "");
                  const locSlug = (location.trim() || "indonesia")
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, "");
                  void openExternalJobUrl(
                    `https://id.jobstreet.com/id/${qSlug}-jobs/in-${locSlug}?sortmode=ListedDate`
                  );
                }}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#E6DDF2] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#5C4D73] transition-colors hover:border-[#5B21B6] hover:text-[#4C1D95] cursor-pointer sm:min-h-0"
              >
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                <span>JobStreet</span>
              </button>
              <button
                type="button"
                title="Buka pencarian langsung di Glints (browser)"
                onClick={() => {
                  const qEnc = encodeURIComponent(query.trim() || "Software Engineer");
                  const locEnc = encodeURIComponent(location.trim() || "Indonesia");
                  void openExternalJobUrl(
                    `https://glints.com/id/opportunities/jobs/explore?keyword=${qEnc}&country=ID&locationName=${locEnc}&sortBy=LATEST`
                  );
                }}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#E6DDF2] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#5C4D73] transition-colors hover:border-[#5B21B6] hover:text-[#4C1D95] cursor-pointer sm:min-h-0"
              >
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                <span>Glints</span>
              </button>
            </div>
          </div>

          {selectedIsland?.subRegions && selectedIsland.subRegions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-[#8677A1]">
                Sub-wilayah:
              </span>
              <button
                type="button"
                onClick={() => handleSelectSubRegion("all")}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  subRegionFilter === "all"
                    ? "border-[#5B21B6] bg-[#F3EEF9] text-[#4C1D95]"
                    : "border-[#E6DDF2] bg-white text-[#5C4D73] hover:border-[#CBBBE8] hover:text-[#1B0F2E]"
                }`}
              >
                Semua {selectedIsland.label}
              </button>
              {selectedIsland.subRegions.map((sub) => {
                const active = subRegionFilter === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() =>
                      handleSelectSubRegion(sub.id, sub.searchLocation)
                    }
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-[#5B21B6] bg-[#F3EEF9] text-[#4C1D95]"
                        : "border-[#E6DDF2] bg-white text-[#5C4D73] hover:border-[#CBBBE8] hover:text-[#1B0F2E]"
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Preset & Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {activeFieldPresets.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant="soft"
                className="min-h-[36px] sm:min-h-0"
                onClick={() => {
                  setQuery(p.query);
                  void handleSearch(p.query);
                }}
              >
                <Sparkles className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                {p.label}
              </Button>
            ))}
          </div>

          <div ref={filterMenuRef} className="relative max-w-full">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={filterOpen}
              onClick={() => setFilterOpen((o) => !o)}
              className={`inline-flex min-h-[40px] max-w-full items-center gap-2 rounded-full border bg-white px-3.5 py-1.5 text-xs font-medium text-[#1B0F2E] shadow-[var(--shadow-control)] transition-colors cursor-pointer sm:min-h-0 ${
                filterOpen || activeFilterCount > 0
                  ? "border-[#5B21B6] bg-[#F7F8FF] text-[#4C1D95]"
                  : "border-[#E6DDF2] hover:border-[#CBBBE8]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span className="min-w-0 truncate">
                Filter
                {activeFilterCount > 0
                  ? `: ${[
                      jobType !== "all" ? activeTypeLabel : null,
                      portal !== "top3" ? activePortalLabel : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || `${activeFilterCount} aktif`}`
                  : ""}
              </span>
              {activeFilterCount > 0 && (
                <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-[#4C1D95] px-1 text-[10px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
              <motion.span
                animate={{ rotate: filterOpen ? 180 : 0 }}
                transition={SNAPPY_SPRING}
                className="shrink-0 text-[#5C4D73]"
              >
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              </motion.span>
            </button>

            <AnimatePresence>
              {filterOpen && (
                <motion.div
                  role="menu"
                  aria-label="Filter tipe dan portal lowongan"
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={SNAPPY_SPRING}
                  className="absolute left-0 z-40 mt-2 w-60 max-w-[calc(100vw-2rem)] origin-top-left rounded-[16px] border border-[#E6DDF2] bg-white p-2 shadow-[var(--shadow-float)] space-y-2 sm:left-auto sm:right-0 sm:origin-top-right"
                >
                  <div>
                    <div className="flex items-center justify-between px-2.5 py-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8677A1]">
                        Tipe Lowongan
                      </span>
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="text-[11px] font-medium text-[#4C1D95] hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    <div className="space-y-0.5">
                      {JOB_TYPE_FILTERS.map((t) => {
                        const active = jobType === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={active}
                            onClick={() => setJobType(t.id)}
                            className={`flex w-full items-center justify-between rounded-[10px] px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                              active
                                ? "bg-[#F3EEF9] font-semibold text-[#4C1D95]"
                                : "font-medium text-[#1B0F2E] hover:bg-[#F3EEF9]"
                            }`}
                          >
                            <span>{t.label}</span>
                            {active && (
                              <Check
                                className="h-3.5 w-3.5 text-[#4C1D95]"
                                strokeWidth={2.25}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-[#E6DDF2] pt-2">
                    <div className="px-2.5 py-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8677A1]">
                        Portal Sumber
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      {JOB_PORTAL_FILTERS.map((p) => {
                        const active = portal === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={active}
                            onClick={() => {
                              setPortal(p.id);
                              setFilterOpen(false);
                              void handleSearch(undefined, undefined, p.id);
                            }}
                            className={`flex w-full items-center justify-between rounded-[10px] px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                              active
                                ? "bg-[#F3EEF9] font-semibold text-[#4C1D95]"
                                : "font-medium text-[#1B0F2E] hover:bg-[#F3EEF9]"
                            }`}
                          >
                            <span>{p.label}</span>
                            {active && (
                              <Check
                                className="h-3.5 w-3.5 text-[#4C1D95]"
                                strokeWidth={2.25}
                              />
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
        </div>

        {warnings.length > 0 && (
          <div className="rounded-[12px] bg-[#F3EEF9] px-3.5 py-2 text-xs text-[#4C1D95]">
            {warnings.join(" · ")}
          </div>
        )}
      </Card>

      {/* Grid Rak Toko Online (30 per halaman) + Skeleton Shimmer saat loading */}
      {loading ? (
        <ShelfSkeletonGrid
          count={8}
          gridClass="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        />
      ) : pagedJobs.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <PastelBlobEmpty variant="documents" />
          <p className="text-sm font-semibold text-[#1B0F2E]">
            Mulai cari lowongan
          </p>
          <p className="text-xs text-[#5C4D73]">
            Prioritas Top 3 ID (LinkedIn, JobStreet, Glints) lengkap dengan filter Pulau &amp; Pengalaman.
          </p>
        </Card>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {pagedJobs.map((job, idx) => {
                const tint = SHELF_TINTS[idx % SHELF_TINTS.length];
                const initial = (job.company.trim()[0] || "R").toUpperCase();
                return (
                  <motion.div
                    key={job.id}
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
                      onClick={() => void handleOpenJobModal(job)}
                      className="group flex h-full flex-col overflow-hidden cursor-pointer transition-all hover:border-[#5B21B6] hover:shadow-[var(--shadow-hover)]"
                    >
                      <div
                        className={`flex items-center justify-between px-4 py-4 ${tint}`}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-white text-sm font-bold text-[#1B0F2E] shadow-[var(--shadow-control)]">
                          {initial}
                        </div>
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Badge
                            className="max-w-[95px] truncate"
                            tone={getSourceBadgeTone(job.source)}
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
                            aria-label={
                              starredUrlSet.has(job.url)
                                ? "Hapus dari Target Lamar"
                                : "Tambah ke Target Lamar"
                            }
                            title={
                              starredUrlSet.has(job.url)
                                ? "Hapus dari Target Lamar"
                                : "Tambah ke Target Lamar"
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleStar(job);
                            }}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#5C4D73] shadow-xs transition-colors hover:bg-white hover:text-[#4C1D95] cursor-pointer"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                starredUrlSet.has(job.url)
                                  ? "fill-[#F59E0B] text-[#4C1D95]"
                                  : ""
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                        <div className="space-y-1.5">
                          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#1B0F2E] group-hover:text-[#4C1D95] transition-colors">
                            {job.title}
                          </h3>
                          <p className="flex items-center gap-1.5 truncate text-xs text-[#5C4D73]">
                            <Building2
                              className="h-3.5 w-3.5 shrink-0"
                              strokeWidth={1.5}
                            />
                            <span className="truncate">{job.company}</span>
                          </p>
                          <p className="flex items-center gap-1.5 truncate text-xs text-[#5C4D73]">
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0"
                              strokeWidth={1.5}
                            />
                            <span className="truncate">{job.location}</span>
                          </p>
                          <div className="pt-0.5">
                            <Badge tone={getExpBadgeTone(job.expLabel)}>
                              {job.expLabel || "Tidak disebutkan"}
                            </Badge>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-[#E6DDF2] pt-3 text-[11px] text-[#8677A1]">
                          <span className="truncate max-w-[140px]">
                            {job.salary ||
                              formatRelativePosted(job.postedTs, job.postedAt)}
                          </span>
                          <span className="font-semibold text-[#4C1D95] shrink-0">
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

          {/* Pagination Bar (30 per halaman + Next muat lebih banyak) */}
          <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <span className="text-xs text-[#5C4D73]">
              Menampilkan{" "}
              <strong className="text-[#1B0F2E]">
                {(currentPage - 1) * JOBS_PER_PAGE + 1}–
                {Math.min(currentPage * JOBS_PER_PAGE, sortedJobs.length)}
              </strong>{" "}
              dari <strong className="text-[#1B0F2E]">{sortedJobs.length}</strong>{" "}
              lowongan · Halaman {currentPage}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {hasMoreRemote && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={loadingMore}
                  onClick={() => void handleLoadMoreRemote(false)}
                >
                  {loadingMore ? "Memuat..." : "+ Muat Lebih Banyak"}
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                disabled={currentPage <= 1}
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                Sebelumnya
              </Button>
              <Button
                size="sm"
                disabled={
                  loadingMore || (currentPage >= totalPages && !hasMoreRemote)
                }
                onClick={() => void handleNextPage()}
              >
                {loadingMore ? "Memuat..." : "Berikutnya"}
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>
          </Card>
        </>
      )}
      </>
      )}

      {/* Popup Detail Lowongan */}
      <AnimatePresence mode="wait">
        {activeJob && (
          <motion.div
            key="job-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={FADE_TRANSITION}
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveJob(null);
            }}
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1B0F2E]/35 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={MODAL_TRANSITION}
              className="w-full max-w-2xl"
            >
              <Card className="flex max-h-[85vh] flex-col overflow-hidden shadow-[var(--shadow-float)]">
                <div className="flex items-start justify-between gap-4 border-b border-[#E6DDF2] px-6 py-5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={getSourceBadgeTone(activeJob.source)}>
                        {activeJob.source}
                      </Badge>
                      <Badge
                        tone={activeJob.jobType === "Magang" ? "peach" : "mint"}
                      >
                        {activeJob.jobType}
                      </Badge>
                      <Badge tone={getExpBadgeTone(activeJob.expLabel)}>
                        {activeJob.expLabel || "Tidak disebutkan"}
                      </Badge>
                      {activeJob.salary && (
                        <Badge tone="mint">{activeJob.salary}</Badge>
                      )}
                    </div>
                    <h2 className="text-[20px] font-semibold text-[#1B0F2E]">
                      {activeJob.title}
                    </h2>
                    <p className="flex items-center gap-1.5 text-sm text-[#5C4D73]">
                      <Briefcase className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {activeJob.company} · {activeJob.location}
                    </p>
                  </div>

                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setActiveJob(null)}
                    aria-label="Tutup"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5 whitespace-pre-wrap text-sm leading-relaxed text-[#1B0F2E]">
                  {loadingDetail
                    ? "Memuat deskripsi lengkap..."
                    : detailText || activeJob.snippet}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DDF2] bg-[#FAFBFD] px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => void openExternalJobUrl(activeJob.url)}
                    >
                      <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                      Buka Link Asli
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => onToggleStar(activeJob)}
                    >
                      <Star
                        className={`h-4 w-4 ${
                          starredUrlSet.has(activeJob.url)
                            ? "fill-[#F59E0B] text-[#4C1D95]"
                            : ""
                        }`}
                        strokeWidth={1.5}
                      />
                      {starredUrlSet.has(activeJob.url)
                        ? "Di Target Lamar"
                        : "Target Lamar"}
                    </Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      onClick={() => setActiveJob(null)}
                    >
                      Tutup
                    </Button>
                    <Button
                      onClick={() => {
                        const target = activeJob;
                        setActiveJob(null);
                        onApplyToEditor({
                          company: target.company,
                          role: target.title,
                          jdText: detailText || target.snippet,
                        });
                      }}
                    >
                      <Target className="h-4 w-4" strokeWidth={1.5} />
                      Sesuaikan CV
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Tangkap Lowongan & Isian Form (SS / Copas / PDF) */}
      <JobCaptureModal
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        profile={profile}
        answers={answers}
        onApplyToEditor={onApplyToEditor}
        onNotify={onNotify}
      />
    </div>
  );
}
