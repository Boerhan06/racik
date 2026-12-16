"use client";

import { motion } from "framer-motion";
import {
  Database,
  Download,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { AnswerTemplate, JobApplication, MasterProfile } from "@/types";
import { isTauriRuntime } from "@/db/repository";
import { saveTextFile } from "@/lib/file-io";
import { profileToMarkdown } from "@/lib/markdown";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { createEmptyProfile } from "@/lib/parser";
import { createSampleProfile } from "@/lib/sample-data";
import { AppUpdaterCard } from "@/components/settings/AppUpdaterCard";
import { McpConnectCard } from "@/components/settings/McpConnectCard";
import { SaweriaDonateCard } from "@/components/settings/SaweriaDonateCard";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface SettingsViewProps {
  profile: MasterProfile;
  answers: AnswerTemplate[];
  applications: JobApplication[];
  activeCompany?: string;
  activeRole?: string;
  activeJdText?: string;
  onProfileChange: (next: MasterProfile) => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  profile,
  answers,
  applications,
  activeCompany,
  activeRole,
  activeJdText,
  onProfileChange,
  onNotify,
}: SettingsViewProps) {
  const inTauri = isTauriRuntime();

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="w-full space-y-6"
    >
      <motion.h1
        variants={staggerItem}
        className="text-[28px] font-semibold tracking-tight text-[#23263A]"
      >
        Pengaturan
      </motion.h1>

      {/* Auto-Update Aplikasi */}
      <motion.div variants={staggerItem}>
        <AppUpdaterCard onNotify={onNotify} />
      </motion.div>

      {/* Donasi Saweria & Lisensi MIT */}
      <motion.div variants={staggerItem}>
        <SaweriaDonateCard onNotify={onNotify} />
      </motion.div>

      {/* Koneksi MCP ke AI Lain (Antigravity, Gemini, Claude, Cursor) */}
      <motion.div variants={staggerItem}>
        <McpConnectCard
          profile={profile}
          answers={answers}
          applications={applications}
          activeCompany={activeCompany}
          activeRole={activeRole}
          activeJdText={activeJdText}
          onNotify={onNotify}
        />
      </motion.div>

      {/* Status Sistem (Key-Value) */}
      <motion.div variants={staggerItem}>
        <Card className="divide-y divide-[#E7E8F0]">
          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <ShieldCheck
                className="h-4 w-4 text-[#1F6B50]"
                strokeWidth={1.5}
              />
              <span className="text-sm font-medium text-[#23263A]">
                Mode Privasi
              </span>
            </div>
            <Badge tone="mint">100% Offline</Badge>
          </div>

          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <Database className="h-4 w-4 text-[#4C5BD4]" strokeWidth={1.5} />
              <span className="text-sm font-medium text-[#23263A]">
                Penyimpanan
              </span>
            </div>
            <Badge tone="lavender">
              {inTauri ? "SQLite Lokal" : "Browser Storage"}
            </Badge>
          </div>
        </Card>
      </motion.div>

      {/* Cadangan Data */}
      <motion.div variants={staggerItem}>
        <Card className="p-5 space-y-4">
          <h2 className="text-[18px] font-semibold text-[#23263A]">
            Cadangan Data
          </h2>

          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="secondary"
              onClick={async () => {
                const saved = await saveTextFile(
                  "master.md",
                  profileToMarkdown(profile),
                  "Markdown",
                  ["md"]
                );
                if (saved) onNotify(`Disimpan: ${saved}`);
              }}
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              Unduh MD
            </Button>
            <Button
              variant="secondary"
              onClick={async () => {
                const saved = await saveTextFile(
                  "racik-backup.json",
                  JSON.stringify(profile, null, 2),
                  "JSON",
                  ["json"]
                );
                if (saved) onNotify(`Disimpan: ${saved}`);
              }}
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              Unduh JSON
            </Button>
            <Button
              variant="soft"
              onClick={() => {
                onProfileChange(createSampleProfile());
                onNotify("Contoh profil dimuat.");
              }}
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.5} />
              Contoh
            </Button>
          </div>
        </Card>
      </motion.div>

      {/* Reset Master */}
      <motion.div variants={staggerItem}>
        <Card className="flex items-center justify-between gap-4 px-5 py-4">
          <span className="text-sm font-medium text-[#23263A]">
            Kosongkan Master CV
          </span>
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              onProfileChange(createEmptyProfile());
              onNotify("Master CV dikosongkan.");
            }}
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            Reset
          </Button>
        </Card>
      </motion.div>
    </motion.div>
  );
}
