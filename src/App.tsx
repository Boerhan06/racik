import { useEffect, useMemo, useState } from "react";
import {
  Database,
  FileSliders,
  History,
  MessageSquareText,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { AnswerTemplate, JobApplication, MasterProfile } from "@/types";
import {
  deleteAnswerTemplate,
  deleteJobApplication,
  isTauriRuntime,
  loadAnswerTemplates,
  loadJobApplications,
  loadMasterProfile,
  saveAnswerTemplate,
  saveJobApplication,
  saveMasterProfile,
} from "@/db/repository";
import { createEmptyProfile } from "@/lib/parser";
import { tailorProfile } from "@/lib/tailor";
import { AnswersView } from "@/components/answers/AnswersView";
import { HistoryView } from "@/components/history/HistoryView";
import { ProfileView } from "@/components/profile/ProfileView";
import {
  type ActiveJobDraft,
  TailorView,
} from "@/components/tailor/TailorView";

type TabId = "profile" | "tailor" | "answers" | "history";

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: typeof UserRound;
}> = [
  { id: "profile", label: "Master Profile", icon: UserRound },
  { id: "tailor", label: "Racik CV", icon: FileSliders },
  { id: "answers", label: "Bank Jawaban", icon: MessageSquareText },
  { id: "history", label: "Riwayat Lamaran", icon: History },
];

export default function App() {
  const [tab, setTab] = useState<TabId>("profile");
  const [profile, setProfile] = useState<MasterProfile>(createEmptyProfile);
  const [answers, setAnswers] = useState<AnswerTemplate[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [jobDraft, setJobDraft] = useState<ActiveJobDraft>({
    id: null,
    company: "",
    role: "",
    jdText: "",
    maxBullets: 0,
    maxProjects: 0,
    templateId: "classic",
    excludedIds: [],
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [p, a, h] = await Promise.all([
          loadMasterProfile(),
          loadAnswerTemplates(),
          loadJobApplications(),
        ]);
        if (!active) return;
        setProfile(p);
        setAnswers(a);
        setApplications(h);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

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
    notify("Template jawaban dihapus.");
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
    notify("Riwayat lamaran dihapus.");
  };

  const handleLoadToTailor = (app: JobApplication) => {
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
    setTab("tailor");
    notify(`Memuat lamaran ${app.company} ke Racik CV.`);
  };

  const activeTopSkills = useMemo(() => {
    if (!jobDraft.jdText.trim()) return [];
    const res = tailorProfile(profile, jobDraft.jdText);
    return res.report.matched.slice(0, 6);
  }, [profile, jobDraft.jdText]);

  const inTauri = isTauriRuntime();

  return (
    <div className="flex min-h-screen bg-stone-50 text-stone-900">
      {/* Sidebar Navigasi */}
      <aside className="no-print sticky top-0 flex h-screen w-60 shrink-0 flex-col justify-between border-r border-stone-200 bg-white px-3.5 py-5">
        <div className="space-y-6">
          <div className="px-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white shadow-xs">
                R
              </div>
              <div>
                <p className="text-base font-bold leading-none tracking-tight text-stone-900">
                  Racik
                </p>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  Peracik CV Offline
                </p>
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-teal-50 text-teal-800"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.id === "history" && applications.length > 0 && (
                    <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[11px] text-stone-600">
                      {applications.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 rounded-xl border border-stone-200/80 bg-stone-50 p-3 text-[11px] text-stone-600">
          <div className="flex items-center gap-1.5 font-medium text-stone-800">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
            100% Offline & Tanpa AI
          </div>
          <p className="leading-relaxed text-stone-500">
            Data tersimpan lokal dan hasil CV hanya mengurutkan fakta dari
            Master Profile.
          </p>
          <div className="flex items-center gap-1.5 pt-1 text-[10px] text-stone-400">
            <Database className="h-3 w-3" />
            {inTauri ? "SQLite Lokal (racik.db)" : "Mode Browser Dev (localStorage)"}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden px-6 py-6 lg:px-8">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-sm text-stone-500">
            Memuat data Racik...
          </div>
        ) : (
          <div className="mx-auto max-w-7xl">
            {tab === "profile" && (
              <ProfileView
                profile={profile}
                onChange={handleProfileChange}
                onNotify={notify}
              />
            )}
            {tab === "tailor" && (
              <TailorView
                profile={profile}
                draft={jobDraft}
                onDraftChange={setJobDraft}
                onSaveApplication={handleSaveApplication}
                onNotify={notify}
              />
            )}
            {tab === "answers" && (
              <AnswersView
                templates={answers}
                company={jobDraft.company}
                role={jobDraft.role}
                topSkills={activeTopSkills}
                profileName={profile.name}
                onSaveTemplate={handleSaveAnswer}
                onDeleteTemplate={handleDeleteAnswer}
                onNotify={notify}
              />
            )}
            {tab === "history" && (
              <HistoryView
                applications={applications}
                onLoadToTailor={handleLoadToTailor}
                onDelete={handleDeleteApplication}
                onNotify={notify}
              />
            )}
          </div>
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 rounded-lg border border-stone-800 bg-stone-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
