"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  FilePlus2,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { CvStyleConfig, JobApplication, MasterProfile } from "@/types";
import {
  CARD_HOVER,
  CARD_TAP,
  popItemVariants,
  SNAPPY_SPRING,
  staggerContainer,
  staggerItem,
  VIEWPORT_ONCE,
} from "@/lib/motion";
import { createSampleProfile } from "@/lib/sample-data";
import { formatShortDate } from "@/lib/utils";
import { CvPreview } from "@/components/export/CvPreview";
import { PastelBlobEmpty } from "@/components/ui/PastelBlob";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface HomeViewProps {
  profile: MasterProfile;
  applications: JobApplication[];
  styleConfig: CvStyleConfig;
  onCreateNew: () => void;
  onOpenImport: () => void;
  onOpenMasterInEditor: () => void;
  onOpenApplication: (app: JobApplication) => void;
  onDeleteApplication: (id: string) => void;
  onLoadSample: (sample: MasterProfile) => void;
}

export function HomeView({
  profile,
  applications,
  styleConfig,
  onCreateNew,
  onOpenImport,
  onOpenMasterInEditor,
  onOpenApplication,
  onDeleteApplication,
  onLoadSample,
}: HomeViewProps) {
  const hasMasterContent =
    Boolean(profile.name.trim()) ||
    Object.values(profile.sections).some((e) => e.length > 0);

  const greetingName = profile.name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SNAPPY_SPRING}
      >
        <Card className="relative overflow-hidden px-8 py-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#EEF0FF] opacity-80 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 right-36 h-28 w-28 rounded-full bg-[#CFF1E3] opacity-60 blur-2xl"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2">
              <Badge tone="lavender">Offline · Tanpa AI</Badge>
              <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#23263A]">
                {greetingName ? `Halo, ${greetingName}` : "Siap meracik CV?"}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={onCreateNew}>
                <FilePlus2 className="h-4 w-4" strokeWidth={1.5} />
                Buat CV
              </Button>
              <Button size="lg" variant="secondary" onClick={onOpenImport}>
                <FileUp className="h-4 w-4" strokeWidth={1.5} />
                Impor
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Grid Versi CV */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={SNAPPY_SPRING}
        className="space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[18px] font-semibold text-[#23263A]">
            Versi CV
          </h2>

          {!hasMasterContent && (
            <Button
              size="sm"
              variant="soft"
              onClick={() => onLoadSample(createSampleProfile())}
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
              Muat Contoh
            </Button>
          )}
        </div>

        {!hasMasterContent && applications.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={SNAPPY_SPRING}
          >
            <Card className="p-12 text-center space-y-4">
              <PastelBlobEmpty variant="documents" />
              <div className="space-y-1">
                <p className="text-base font-semibold text-[#23263A]">
                  Belum ada CV
                </p>
                <p className="text-sm text-[#6B7089]">
                  Impor dokumen lama atau mulai dengan data contoh.
                </p>
              </div>
              <div className="flex justify-center gap-3 pt-1">
                <Button onClick={onOpenImport}>
                  <FileUp className="h-4 w-4" strokeWidth={1.5} />
                  Impor
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => onLoadSample(createSampleProfile())}
                >
                  <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                  Contoh
                </Button>
              </div>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {/* Kartu Master CV */}
            <motion.div
              layout
              variants={staggerItem}
              whileHover={CARD_HOVER}
              whileTap={CARD_TAP}
              transition={SNAPPY_SPRING}
            >
              <Card className="group flex h-full flex-col overflow-hidden transition-all hover:border-[#C9D0F0] hover:shadow-[var(--shadow-hover)]">
                <button
                  type="button"
                  onClick={onOpenMasterInEditor}
                  className="relative h-52 overflow-hidden bg-[#F2F3F9] p-3 text-left cursor-pointer"
                >
                  <div className="h-full overflow-hidden rounded-[10px] border border-[#E7E8F0] bg-white shadow-[var(--shadow-control)]">
                    <CvPreview
                      profile={profile}
                      templateId={styleConfig.templateId}
                      accentHex={styleConfig.accentHex}
                      fontId={styleConfig.fontId}
                      mini
                    />
                  </div>
                  <span className="absolute right-4 top-4 rounded-full bg-white/95 p-1.5 text-[#4C5BD4] opacity-0 shadow-xs transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100">
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                </button>

                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div className="space-y-1.5">
                    <Badge tone="lavender">Master CV</Badge>
                    <h3 className="truncate text-sm font-semibold text-[#23263A]">
                      {profile.name || "Master Utama"}
                    </h3>
                    <p className="text-[12px] text-[#6B7089]">
                      {formatShortDate(profile.updatedAt)}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    onClick={onOpenMasterInEditor}
                  >
                    Buka
                  </Button>
                </div>
              </Card>
            </motion.div>

            {/* Kartu Versi Lamaran dengan AnimatePresence popLayout */}
            <AnimatePresence mode="popLayout">
              {applications.map((app) => (
                <motion.div
                  key={app.id}
                  layout
                  variants={popItemVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  whileHover={CARD_HOVER}
                  whileTap={CARD_TAP}
                  transition={SNAPPY_SPRING}
                >
                  <Card className="group flex h-full flex-col overflow-hidden transition-all hover:border-[#C9D0F0] hover:shadow-[var(--shadow-hover)]">
                    <button
                      type="button"
                      onClick={() => onOpenApplication(app)}
                      className="relative h-52 overflow-hidden bg-[#F2F3F9] p-3 text-left cursor-pointer"
                    >
                      <div className="h-full overflow-hidden rounded-[10px] border border-[#E7E8F0] bg-white shadow-[var(--shadow-control)]">
                        <CvPreview
                          profile={app.tailoredSnapshot}
                          templateId={app.templateId}
                          accentHex={app.accentHex ?? styleConfig.accentHex}
                          fontId={app.fontId ?? styleConfig.fontId}
                          mini
                        />
                      </div>
                      <span className="absolute right-4 top-4 rounded-full bg-white/95 p-1.5 text-[#4C5BD4] opacity-0 shadow-xs transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100">
                        <ArrowUpRight
                          className="h-3.5 w-3.5"
                          strokeWidth={1.75}
                        />
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="peach">{app.role}</Badge>
                          {app.matchReport.totalKeywords > 0 && (
                            <Badge tone="mint">
                              {app.matchReport.matchScore}%
                            </Badge>
                          )}
                        </div>
                        <h3 className="truncate text-sm font-semibold text-[#23263A]">
                          {app.company}
                        </h3>
                        <p className="text-[12px] text-[#6B7089]">
                          {formatShortDate(app.updatedAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="flex-1"
                          onClick={() => onOpenApplication(app)}
                        >
                          Buka
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => onDeleteApplication(app.id)}
                          aria-label={`Hapus ${app.company}`}
                        >
                          <Trash2
                            className="h-4 w-4 text-[#9398B0] hover:text-[#8A1F3A]"
                            strokeWidth={1.5}
                          />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </motion.section>
    </div>
  );
}
