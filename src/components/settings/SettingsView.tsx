import {
  Database,
  Download,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { MasterProfile } from "@/types";
import { isTauriRuntime } from "@/db/repository";
import { saveTextFile } from "@/lib/file-io";
import { profileToMarkdown } from "@/lib/markdown";
import { createEmptyProfile } from "@/lib/parser";
import { createSampleProfile } from "@/lib/sample-data";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface SettingsViewProps {
  profile: MasterProfile;
  onProfileChange: (next: MasterProfile) => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  profile,
  onProfileChange,
  onNotify,
}: SettingsViewProps) {
  const inTauri = isTauriRuntime();

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-[28px] font-semibold tracking-tight text-[#23263A]">
        Pengaturan
      </h1>

      {/* Status Sistem (Key-Value) */}
      <Card className="divide-y divide-[#E7E8F0]">
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-4 w-4 text-[#1F6B50]" strokeWidth={1.5} />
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

      {/* Cadangan Data */}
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

      {/* Reset Master */}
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
    </div>
  );
}
