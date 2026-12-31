"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Archive,
  Briefcase,
  Cloud,
  Download,
  FileEdit,
  FileUp,
  Heart,
  Home,
  LayoutTemplate,
  LogOut,
  MessageSquareText,
  MoreHorizontal,
  Settings,
  X,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import type {
  ActiveJobDraft,
  AnswerTemplate,
  ApplicationStatus,
  CvStyleConfig,
  JobApplication,
  JobListing,
  MasterProfile,
  StarredJob,
  StarredJobCategory,
  VaultItem,
} from "@/types";
import {
  deleteAnswerTemplate,
  deleteJobApplication,
  deleteStarredJob,
  deleteVaultItem,
  isTauriRuntime,
  loadAnswerTemplates,
  loadJobApplications,
  loadMasterProfile,
  loadStarredJobs,
  loadVaultItems,
  saveAnswerTemplate,
  saveJobApplication,
  saveMasterProfile,
  saveStarredJob,
  saveVaultItem,
} from "@/db/repository";
import {
  APPLICATION_STATUS_OPTIONS,
  inferJobCategory,
} from "@/lib/job-search";
import { nowIso } from "@/lib/utils";
import { FADE_TRANSITION, pageVariants, SNAPPY_SPRING } from "@/lib/motion";
import { createEmptyProfile } from "@/lib/parser";
import {
  getSupabaseClient,
  setActiveAuthUser,
  signOutGoogle,
} from "@/lib/supabase";
import { tailorProfile } from "@/lib/tailor";
import {
  checkForAppUpdate,
  downloadAndInstallAppUpdate,
  type AppUpdateState,
} from "@/lib/updater";
import { applyVaultItemToProfile } from "@/lib/vault";
import { AnswersView } from "@/components/answers/AnswersView";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { EditorView } from "@/components/editor/EditorView";
import { ExportModal } from "@/components/export/ExportModal";
import { HomeView } from "@/components/home/HomeView";
import { ImportView } from "@/components/import/ImportView";
import { JobsView } from "@/components/jobs/JobsView";
import { SettingsView } from "@/components/settings/SettingsView";
import { SaweriaDonateModal } from "@/components/settings/SaweriaDonateCard";
import { TemplatesView } from "@/components/templates/TemplatesView";
import { VaultView } from "@/components/vault/VaultView";
import { TitleBar } from "@/components/layout/TitleBar";
import { RacikLogo } from "@/components/ui/RacikLogo";
import { AppLoadingSkeleton } from "@/components/ui/Skeleton";

type ScreenId =
  | "home"
  | "jobs"
  | "vault"
  | "import"
  | "editor"
  | "templates"
  | "answers"
  | "settings";

const SIDEBAR_GROUPS: Array<{
  title: string;
  items: Array<{ id: ScreenId; label: string; icon: typeof Home }>;
}> = [
  {
    title: "Karier",
    items: [
      { id: "home", label: "Beranda", icon: Home },
      { id: "jobs", label: "Lowongan", icon: Briefcase },
      { id: "vault", label: "Brankas", icon: Archive },
    ],
  },
  {
    title: "CV & Lamaran",
    items: [
      { id: "import", label: "Dokumen", icon: FileUp },
      { id: "editor", label: "Editor", icon: FileEdit },
      { id: "templates", label: "Template", icon: LayoutTemplate },
      { id: "answers", label: "Jawaban", icon: MessageSquareText },
    ],
  },
  {
    title: "Sistem",
    items: [{ id: "settings", label: "Pengaturan", icon: Settings }],
  },
];

const MOBILE_PRIMARY_NAV: Array<{
  id: ScreenId;
  label: string;
  icon: typeof Home;
}> = [
  { id: "home", label: "Beranda", icon: Home },
  { id: "jobs", label: "Lowongan", icon: Briefcase },
  { id: "editor", label: "Editor", icon: FileEdit },
  { id: "vault", label: "Brankas", icon: Archive },
];

const MOBILE_MORE_NAV: Array<{
  id: ScreenId;
  label: string;
  icon: typeof Home;
}> = [
  { id: "import", label: "Dokumen", icon: FileUp },
  { id: "templates", label: "Template", icon: LayoutTemplate },
  { id: "answers", label: "Jawaban", icon: MessageSquareText },
  { id: "settings", label: "Pengaturan", icon: Settings },
];

export default function App() {
  const [screen, setScreen] = useState<ScreenId>("home");
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [updateState, setUpdateState] = useState<AppUpdateState>({
    status: "idle",
  });
  const [profile, setProfile] = useState<MasterProfile>(createEmptyProfile);
  const [answers, setAnswers] = useState<AnswerTemplate[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [vaultItems, setVaultItems] = useState<VaultItem[]>([]);
  const [starredJobs, setStarredJobs] = useState<StarredJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);

  const [styleConfig, setStyleConfig] = useState<CvStyleConfig>({
    templateId: "academic",
    accentHex: "#334155",
    fontId: "serif",
    language: "en",
  });

  const [jobDraft, setJobDraft] = useState<ActiveJobDraft>({
    id: null,
    company: "",
    role: "",
    jdText: "",
    maxBullets: 0,
    maxProjects: 0,
    templateId: "academic",
    excludedIds: [],
  });

  // 1. Cek sesi login Google (Supabase Auth)
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) {
      setActiveAuthUser(null);
      setAuthUser(null);
      setAuthChecking(false);
      return;
    }

    let mounted = true;
    sb.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const user = data.session?.user ?? null;
        setActiveAuthUser(user);
        setAuthUser(user);
      })
      .finally(() => {
        if (mounted) setAuthChecking(false);
      });

    const {
      data: { subscription },
    } = sb.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setActiveAuthUser(user);
      setAuthUser(user);
      setAuthChecking(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // 2. Cek pembaruan aplikasi otomatis saat desktop app dibuka
  useEffect(() => {
    if (!isTauriRuntime()) return;
    let active = true;
    checkForAppUpdate()
      .then((res) => {
        if (!active || !res.available) return;
        setUpdateState({
          status: "available",
          version: res.version,
          notes: res.notes,
        });
      })
      .catch(() => {
        // abaikan jika offline atau pubkey belum diisi
      });
    return () => {
      active = false;
    };
  }, []);

  // 3. Muat data CV / Brankas / Bank Jawaban setelah user login
  useEffect(() => {
    if (!authUser) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const [p, a, h, v, s] = await Promise.all([
          loadMasterProfile(),
          loadAnswerTemplates(),
          loadJobApplications(),
          loadVaultItems(),
          loadStarredJobs(),
        ]);
        if (!active) return;
        setProfile(p);
        setAnswers(a);
        setApplications(h);
        setVaultItems(v);
        setStarredJobs(s);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authUser?.id]);

  const handleInstallGlobalUpdate = async () => {
    if (updateState.status !== "available") return;
    const targetVersion = updateState.version;
    setUpdateState({ status: "downloading", version: targetVersion, progress: 0 });
    try {
      const ok = await downloadAndInstallAppUpdate((pct) => {
        setUpdateState({
          status: "downloading",
          version: targetVersion,
          progress: pct,
        });
      });
      if (!ok) {
        setUpdateState({ status: "uptodate" });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setUpdateState({ status: "error", message: msg });
      notify("Gagal memasang pembaruan.");
    }
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    setAuthUser(null);
    setProfile(createEmptyProfile());
    setApplications([]);
    setVaultItems([]);
    setStarredJobs([]);
    notify("Berhasil keluar dari akun Google.");
  };

  const handleToggleStarJob = async (job: JobListing) => {
    const exists = starredJobs.some((x) => x.url === job.url);
    if (exists) {
      setStarredJobs((prev) => prev.filter((x) => x.url !== job.url));
      await deleteStarredJob(job.url);
      notify(`Dihapus dari Target Lamar: ${job.company}.`);
      return;
    }
    const starred: StarredJob = {
      ...job,
      category: inferJobCategory(job),
      starredAt: nowIso(),
      applyStatus: "todo",
      appliedAt: null,
      notes: "",
    };
    setStarredJobs((prev) => [starred, ...prev]);
    await saveStarredJob(starred);
    notify(`Masuk ke Target Lamar: ${job.title} (${starred.category}).`);
  };

  const handleUpdateStarCategory = async (
    url: string,
    category: StarredJobCategory
  ) => {
    const target = starredJobs.find((x) => x.url === url);
    if (!target) return;
    const updated: StarredJob = { ...target, category };
    setStarredJobs((prev) => prev.map((x) => (x.url === url ? updated : x)));
    await saveStarredJob(updated);
    notify(`Kategori diubah ke ${category}.`);
  };

  const handleUpdateStarStatus = async (
    url: string,
    applyStatus: ApplicationStatus
  ) => {
    const target = starredJobs.find((x) => x.url === url);
    if (!target) return;
    const appliedAt =
      applyStatus === "todo" ? null : target.appliedAt || nowIso();
    const updated: StarredJob = { ...target, applyStatus, appliedAt };
    setStarredJobs((prev) => prev.map((x) => (x.url === url ? updated : x)));
    await saveStarredJob(updated);
    const label =
      APPLICATION_STATUS_OPTIONS.find((o) => o.id === applyStatus)?.label ??
      applyStatus;
    notify(`${target.company}: ${label}.`);
  };

  const handleUpdateStarNotes = async (url: string, notes: string) => {
    const target = starredJobs.find((x) => x.url === url);
    if (!target) return;
    const updated: StarredJob = { ...target, notes };
    setStarredJobs((prev) => prev.map((x) => (x.url === url ? updated : x)));
    await saveStarredJob(updated);
  };

  const notify = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  const handleProfileChange = (next: MasterProfile) => {
    setProfile(next);
    void saveMasterProfile(next);
  };

  const handleSaveAnswer = async (template: AnswerTemplate) => {
    await saveAnswerTemplate(template);
    setAnswers((prev) => {
      const idx = prev.findIndex((x) => x.id === template.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = template;
        return copy;
      }
      return [template, ...prev];
    });
  };

  const handleDeleteAnswer = async (id: string) => {
    await deleteAnswerTemplate(id);
    setAnswers((prev) => prev.filter((x) => x.id !== id));
    notify("Template dihapus.");
  };

  const handleSaveApplication = async (app: JobApplication) => {
    await saveJobApplication(app);
    setApplications((prev) => {
      const idx = prev.findIndex((x) => x.id === app.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = app;
        return copy;
      }
      return [app, ...prev];
    });
  };

  const handleDeleteApplication = async (id: string) => {
    await deleteJobApplication(id);
    setApplications((prev) => prev.filter((x) => x.id !== id));
    notify("Versi CV dihapus.");
  };

  const handleSaveVaultItem = async (item: VaultItem) => {
    await saveVaultItem(item);
    setVaultItems((prev) => {
      const idx = prev.findIndex((x) => x.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = item;
        return copy;
      }
      return [item, ...prev];
    });
  };

  const handleDeleteVaultItem = async (id: string) => {
    await deleteVaultItem(id);
    setVaultItems((prev) => prev.filter((x) => x.id !== id));
    notify("Data Brankas dihapus.");
  };

  const handleApplyVaultItemToCv = (item: VaultItem) => {
    const updated = applyVaultItemToProfile(profile, item);
    handleProfileChange(updated);
    setScreen("editor");
    notify(`"${item.title}" masuk ke Master CV.`);
  };

  const handleOpenApplication = (app: JobApplication) => {
    setJobDraft({
      id: app.id,
      company: app.company,
      role: app.role,
      jdText: app.jdText,
      maxBullets: app.maxBullets,
      maxProjects: app.maxProjects,
      templateId: app.templateId,
      excludedIds: app.excludedIds,
    });
    setStyleConfig((prev) => ({
      templateId: app.templateId,
      accentHex: app.accentHex ?? prev.accentHex,
      fontId: app.fontId ?? prev.fontId,
    }));
    setScreen("editor");
    notify(`Membuka versi ${app.company}.`);
  };

  const activeTailored = useMemo(
    () =>
      tailorProfile(profile, jobDraft.jdText, {
        maxBullets: jobDraft.maxBullets,
        maxProjects: jobDraft.maxProjects,
        excludedIds: jobDraft.excludedIds,
      }),
    [
      profile,
      jobDraft.jdText,
      jobDraft.maxBullets,
      jobDraft.maxProjects,
      jobDraft.excludedIds,
    ]
  );

  const defaultExportName = useMemo(() => {
    const parts = [profile.name || "CV", jobDraft.company, jobDraft.role].filter(
      Boolean
    );
    return (
      parts
        .join("-")
        .replace(/[^a-zA-Z0-9-]+/g, "_")
        .slice(0, 60) || "CV-Racik"
    );
  }, [profile.name, jobDraft.company, jobDraft.role]);

  const isDesktop = isTauriRuntime();
  const activeScreenLabel =
    SIDEBAR_GROUPS.flatMap((g) => g.items).find((item) => item.id === screen)
      ?.label ?? "Beranda";
  const isMoreScreenActive = MOBILE_MORE_NAV.some((item) => item.id === screen);
  const titleContextLabel = jobDraft.company
    ? `${jobDraft.company}${jobDraft.role ? ` - ${jobDraft.role}` : ""}`
    : profile.name || undefined;

  useEffect(() => {
    if (!mobileMoreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMoreOpen]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)] ${
          isDesktop ? "h-[100dvh] overflow-hidden" : "min-h-[100dvh]"
        }`}
      >
        {/* Custom Frameless Titlebar khusus Desktop (.exe) */}
        <TitleBar
          activeScreenLabel={authUser ? activeScreenLabel : "Masuk"}
          contextLabel={authUser ? titleContextLabel : undefined}
          userEmail={authUser?.email}
          onSignOut={authUser ? () => void handleSignOut() : undefined}
          updateState={updateState}
          onInstallUpdate={() => void handleInstallGlobalUpdate()}
        />

        {authChecking ? (
          <div className="flex flex-1 items-center justify-center p-8">
            <div className="w-full max-w-[1000px]">
              <AppLoadingSkeleton />
            </div>
          </div>
        ) : !authUser ? (
          <div className="flex min-h-0 flex-1 overflow-y-auto">
            <LoginScreen
              onSignedIn={(user) => {
                setActiveAuthUser(user);
                setAuthUser(user);
                notify(`Selamat datang, ${user.email || "Pengguna"}!`);
              }}
            />
          </div>
        ) : (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Header Atas Khusus Mobile */}
          <header className="md:hidden no-print sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#E6DDF2] bg-white/95 px-4 py-2.5 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false);
                setScreen("home");
              }}
              className="flex min-h-[44px] min-w-0 items-center gap-2.5 text-left cursor-pointer"
            >
              <RacikLogo className="h-8 w-8 shrink-0 rounded-[9px] shadow-xs" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-[#1B0F2E]">
                  {activeScreenLabel}
                </p>
                <p className="truncate text-[11px] leading-tight text-[#5C4D73]">
                  Racik
                </p>
              </div>
            </button>

            <div className="flex shrink-0 items-center gap-1">
              {updateState.status === "available" && (
                <button
                  type="button"
                  onClick={() => void handleInstallGlobalUpdate()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#6D28D9] px-3 text-xs font-semibold text-white shadow-xs transition-colors active:bg-[#5B21B6] cursor-pointer"
                  title={`Pasang pembaruan v${updateState.version}`}
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>v{updateState.version}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleSignOut()}
                aria-label="Keluar dari akun Google"
                title="Keluar dari akun Google"
                className="flex h-11 w-11 items-center justify-center rounded-[12px] text-[#5C4D73] transition-colors hover:bg-[#F3EEF9] hover:text-[#B91C1C] cursor-pointer"
              >
                <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            </div>
          </header>

          {/* Sidebar Kiri Ramping (Desktop / Tablet) */}
          <aside
            className={`no-print hidden md:flex w-[84px] lg:w-[208px] shrink-0 flex-col justify-between border-r border-[#E6DDF2] bg-white px-3 py-6 ${
              isDesktop ? "h-full overflow-y-auto" : "sticky top-0 h-[100dvh]"
            }`}
          >
          <div className="space-y-8">
            {/* Logo Racik */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={SNAPPY_SPRING}
              onClick={() => setScreen("home")}
              className="flex items-center gap-2.5 px-2 text-left cursor-pointer"
            >
              <RacikLogo className="h-9 w-9 shrink-0 rounded-[10px] shadow-xs" />
              <div className="hidden lg:block">
                <p className="text-base font-semibold leading-none tracking-tight text-[#1B0F2E]">
                  Racik
                </p>
                <p className="mt-1 text-[11px] text-[#5C4D73]">CV Offline</p>
              </div>
            </motion.button>

            {/* Menu Utama terkelompok (Miller's Law & antislop-ui Scaffold Sidebar) */}
            <nav aria-label="Navigasi utama" className="space-y-5">
              {SIDEBAR_GROUPS.map((group) => (
                <div key={group.title} className="space-y-1">
                  <p className="hidden lg:block px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#8677A1]">
                    {group.title}
                  </p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = screen === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        transition={SNAPPY_SPRING}
                        onClick={() => setScreen(item.id)}
                        title={item.label}
                        aria-current={active ? "page" : undefined}
                        className={`relative flex min-h-[40px] w-full items-center justify-center lg:justify-start gap-3 rounded-[10px] px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? "text-white"
                            : "text-[#5C4D73] hover:bg-[#F3EEF9] hover:text-[#1B0F2E]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="sidebar-active-pill"
                            transition={SNAPPY_SPRING}
                            className="absolute inset-0 rounded-[10px] bg-[#6D28D9] shadow-[0_4px_12px_-4px_rgba(109,40,217,0.5)]"
                          />
                        )}
                        <Icon
                          className="relative z-10 h-[18px] w-[18px] shrink-0"
                          strokeWidth={active ? 2 : 1.6}
                        />
                        <span className="relative z-10 hidden lg:inline">
                          {item.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          {/* Footer Sidebar: Update (jika ada) + Donasi Saweria + Status Cloud & Keluar */}
          <div className="space-y-2">
            {updateState.status === "available" && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={SNAPPY_SPRING}
                onClick={() => void handleInstallGlobalUpdate()}
                className="flex w-full items-center justify-center lg:justify-start gap-2 rounded-[12px] bg-[#6D28D9] px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#5B21B6] cursor-pointer"
                title={`Pasang pembaruan v${updateState.version}`}
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">
                  Update v{updateState.version}
                </span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={SNAPPY_SPRING}
              onClick={() => setDonateOpen(true)}
              className="flex min-h-[40px] w-full items-center justify-center lg:justify-start gap-2.5 rounded-[10px] border border-[#E6DDF2] bg-[#F3EEF9] px-3 py-2 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-[#E9E0F7] cursor-pointer"
              title="Dukung Racik via Saweria"
            >
              <Heart className="h-3.5 w-3.5 shrink-0 fill-[#6D28D9] text-[#6D28D9]" />
              <span className="hidden lg:inline">Dukung (Saweria)</span>
            </motion.button>

            <div className="flex items-center justify-between gap-2 rounded-full bg-[#FAF8FD] px-3 py-2 text-[11px] font-medium text-[#5C4D73]">
              <span className="hidden lg:inline-flex items-center gap-1.5 truncate">
                <Cloud className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                <span className="truncate">{authUser.email}</span>
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                title="Keluar dari akun Google"
                className="mx-auto lg:mx-0 inline-flex items-center gap-1 text-[#5C4D73] hover:text-[#B91C1C] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Canvas dengan AnimatePresence transisi layar */}
        <main
          className={`min-w-0 flex-1 overflow-x-hidden px-4 py-4 pb-24 sm:px-8 sm:py-8 md:pb-8 ${
            isDesktop ? "h-full overflow-y-auto" : ""
          }`}
        >
          {loading ? (
            <div className="mx-auto max-w-[1360px]">
              <AppLoadingSkeleton />
            </div>
          ) : (
            <div className="mx-auto max-w-[1360px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={screen}
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  {screen === "home" && (
                    <HomeView
                      profile={profile}
                      applications={applications}
                      styleConfig={styleConfig}
                      onCreateNew={() => {
                        setJobDraft({
                          id: null,
                          company: "",
                          role: "",
                          jdText: "",
                          maxBullets: 0,
                          maxProjects: 0,
                          templateId: styleConfig.templateId,
                          excludedIds: [],
                        });
                        setScreen("editor");
                      }}
                      onOpenImport={() => setScreen("import")}
                      onOpenMasterInEditor={() => setScreen("editor")}
                      onOpenApplication={handleOpenApplication}
                      onDeleteApplication={(id) =>
                        void handleDeleteApplication(id)
                      }
                      onLoadSample={(sample) => {
                        handleProfileChange(sample);
                        notify("Contoh dimuat.");
                      }}
                    />
                  )}

                  {screen === "jobs" && (
                    <JobsView
                      profile={profile}
                      answers={answers}
                      starredJobs={starredJobs}
                      onToggleStar={(job) => void handleToggleStarJob(job)}
                      onUpdateStarCategory={(url, cat) =>
                        void handleUpdateStarCategory(url, cat)
                      }
                      onUpdateStarStatus={(url, status) =>
                        void handleUpdateStarStatus(url, status)
                      }
                      onUpdateStarNotes={(url, notes) =>
                        void handleUpdateStarNotes(url, notes)
                      }
                      onApplyToEditor={(job) => {
                        setJobDraft((prev) => ({
                          ...prev,
                          id: null,
                          company: job.company,
                          role: job.role,
                          jdText: job.jdText,
                        }));
                        setScreen("editor");
                        notify(`JD ${job.company} dimuat ke Editor.`);
                      }}
                      onNotify={notify}
                    />
                  )}

                  {screen === "vault" && (
                    <VaultView
                      items={vaultItems}
                      onSaveItem={handleSaveVaultItem}
                      onDeleteItem={handleDeleteVaultItem}
                      onApplyItemToCv={handleApplyVaultItemToCv}
                      onNotify={notify}
                    />
                  )}

                  {screen === "import" && (
                    <ImportView
                      profile={profile}
                      onProfileMerged={(next) => {
                        handleProfileChange(next);
                        setScreen("editor");
                      }}
                      onNotify={notify}
                    />
                  )}

                  {screen === "editor" && (
                    <EditorView
                      profile={profile}
                      onProfileChange={handleProfileChange}
                      draft={jobDraft}
                      onDraftChange={setJobDraft}
                      styleConfig={styleConfig}
                      onOpenTemplates={() => setScreen("templates")}
                      onOpenExport={() => setExportOpen(true)}
                      onSaveApplication={handleSaveApplication}
                      onNotify={notify}
                    />
                  )}

                  {screen === "templates" && (
                    <TemplatesView
                      profile={activeTailored.profile}
                      styleConfig={styleConfig}
                      onStyleChange={(next) => {
                        setStyleConfig(next);
                        setJobDraft((prev) => ({
                          ...prev,
                          templateId: next.templateId,
                        }));
                      }}
                      onOpenExport={() => setExportOpen(true)}
                    />
                  )}

                  {screen === "answers" && (
                    <AnswersView
                      templates={answers}
                      company={jobDraft.company}
                      role={jobDraft.role}
                      topSkills={activeTailored.report.matched.slice(0, 6)}
                      profileName={profile.name}
                      onSaveTemplate={handleSaveAnswer}
                      onDeleteTemplate={handleDeleteAnswer}
                      onNotify={notify}
                    />
                  )}

                  {screen === "settings" && (
                    <SettingsView
                      profile={profile}
                      answers={answers}
                      applications={applications}
                      activeCompany={jobDraft.company}
                      activeRole={jobDraft.role}
                      activeJdText={jobDraft.jdText}
                      onProfileChange={handleProfileChange}
                      onNotify={notify}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </main>

          {/* Navigasi Bawah Khusus Mobile */}
          <nav
            aria-label="Navigasi utama mobile"
            className="md:hidden no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#E6DDF2] bg-white/95 backdrop-blur-sm pb-safe"
          >
            <div className="grid grid-cols-5">
              {MOBILE_PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = !mobileMoreOpen && screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      setScreen(item.id);
                    }}
                    className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "text-[#6D28D9]"
                        : "text-[#5C4D73] active:text-[#1B0F2E]"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                        active ? "bg-[#F3EEF9]" : ""
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2 : 1.75} />
                    </span>
                    <span className="truncate leading-none">{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                aria-expanded={mobileMoreOpen}
                onClick={() => setMobileMoreOpen((prev) => !prev)}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  mobileMoreOpen || isMoreScreenActive
                    ? "text-[#6D28D9]"
                    : "text-[#5C4D73] active:text-[#1B0F2E]"
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    mobileMoreOpen || isMoreScreenActive ? "bg-[#F3EEF9]" : ""
                  }`}
                >
                  <MoreHorizontal
                    className="h-[18px] w-[18px]"
                    strokeWidth={mobileMoreOpen || isMoreScreenActive ? 2 : 1.75}
                  />
                </span>
                <span className="truncate leading-none">Lainnya</span>
              </button>
            </div>
          </nav>

          {/* Bottom Sheet Menu Lainnya (Mobile) */}
          <AnimatePresence>
            {mobileMoreOpen && (
              <div className="md:hidden no-print">
                <motion.button
                  type="button"
                  aria-label="Tutup menu lainnya"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={FADE_TRANSITION}
                  onClick={() => setMobileMoreOpen(false)}
                  className="fixed inset-0 z-40 bg-[#1B0F2E]/35 backdrop-blur-[1px]"
                />
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Menu Lainnya"
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={SNAPPY_SPRING}
                  className="fixed inset-x-0 bottom-0 z-50 rounded-t-[20px] border-t border-[#E6DDF2] bg-white px-4 pt-3 pb-safe shadow-[var(--shadow-float)]"
                >
                  <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-[#DCE0EE]" />
                  <div className="flex items-center justify-between pb-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1B0F2E]">
                        Menu Lainnya
                      </p>
                      {authUser.email && (
                        <p className="truncate text-[11px] text-[#5C4D73]">
                          {authUser.email}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Tutup"
                      onClick={() => setMobileMoreOpen(false)}
                      className="flex h-11 w-11 items-center justify-center rounded-[12px] text-[#5C4D73] hover:bg-[#F3EEF9] hover:text-[#1B0F2E] cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="space-y-1 pb-4">
                    {MOBILE_MORE_NAV.map((item) => {
                      const Icon = item.icon;
                      const active = screen === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setScreen(item.id);
                            setMobileMoreOpen(false);
                          }}
                          className={`flex min-h-[48px] w-full items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-[#F3EEF9] font-semibold text-[#6D28D9]"
                              : "text-[#1B0F2E] active:bg-[#F3EEF9]"
                          }`}
                        >
                          <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}

                    <div className="my-2 border-t border-[#E6DDF2]" />

                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        setDonateOpen(true);
                      }}
                      className="flex min-h-[48px] w-full items-center gap-3 rounded-[12px] bg-[#F3EEF9]/75 px-3.5 py-2.5 text-sm font-semibold text-[#6D28D9] transition-colors active:bg-[#F3EEF9] cursor-pointer"
                    >
                      <Heart className="h-5 w-5 shrink-0 fill-[#6D28D9] text-[#6D28D9]" />
                      <span>Dukung (Saweria)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        void handleSignOut();
                      }}
                      className="flex min-h-[48px] w-full items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-sm font-medium text-[#B91C1C] transition-colors active:bg-[#FEE2E2]/60 cursor-pointer"
                    >
                      <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                      <span>Keluar</span>
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
        )}

        {/* Modal Export dengan AnimatePresence & ATS Self-Test Gate */}
        <ExportModal
          open={exportOpen}
          onClose={() => setExportOpen(false)}
          profile={activeTailored.profile}
          templateId={styleConfig.templateId}
          accentHex={styleConfig.accentHex}
          fontId={styleConfig.fontId}
          language={styleConfig.language ?? "en"}
          onLanguageChange={(language) =>
            setStyleConfig((prev) => ({ ...prev, language }))
          }
          defaultFileName={defaultExportName}
          onNotify={notify}
        />

        {/* Modal Donasi Saweria */}
        <SaweriaDonateModal
          open={donateOpen}
          onClose={() => setDonateOpen(false)}
          onNotify={notify}
        />

        {/* Toast Notification dengan AnimatePresence */}
        <AnimatePresence mode="wait">
          {toast && (
            <motion.div
              key={toast}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={FADE_TRANSITION}
              className="no-print fixed bottom-20 left-4 right-4 md:bottom-6 md:left-auto md:right-6 z-50 rounded-[12px] bg-[#1B0F2E] px-4 py-2.5 text-xs font-medium text-white shadow-[var(--shadow-float)]"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
