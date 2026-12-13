import type { AnswerTemplate, JobApplication, MasterProfile } from "@/types";
import { profileToMarkdown } from "./markdown";

export type McpClientId = "antigravity" | "gemini" | "claude" | "cursor";

export interface McpClientPreset {
  id: McpClientId;
  label: string;
  configFile: string;
  badge: string;
}

export const MCP_CLIENTS: McpClientPreset[] = [
  {
    id: "antigravity",
    label: "Antigravity",
    configFile: "~/.gemini/antigravity/mcp_config.json",
    badge: "MCP Stdio",
  },
  {
    id: "gemini",
    label: "Gemini",
    configFile: "~/.gemini/settings.json (CLI) / Gemini Chat",
    badge: "CLI + Chat",
  },
  {
    id: "claude",
    label: "Claude",
    configFile: "claude_desktop_config.json",
    badge: "MCP Stdio",
  },
  {
    id: "cursor",
    label: "Cursor / Lainnya",
    configFile: ".cursor/mcp.json",
    badge: "MCP Stdio",
  },
];

export const MCP_TOOLS_SUMMARY = [
  { name: "get_master_profile", desc: "Baca Master CV (MD/JSON)" },
  { name: "tailor_cv_for_jd", desc: "Ranking poin & skor JD" },
  { name: "list_answer_templates", desc: "Ambil Bank Jawaban terisi" },
  { name: "list_applications", desc: "Lihat riwayat lamaran" },
  { name: "add_profile_bullet", desc: "Tambah poin ke Master CV" },
] as const;

export function buildMcpConfigJson(
  client: McpClientId,
  serverScriptPath: string,
  dataFilePath: string
): string {
  const entry = {
    command: "node",
    args: [serverScriptPath, "--data", dataFilePath],
  };

  if (client === "gemini") {
    return JSON.stringify(
      {
        mcpServers: {
          racik: entry,
        },
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      mcpServers: {
        racik: entry,
      },
    },
    null,
    2
  );
}

export function buildMcpDataBundle(
  profile: MasterProfile,
  answers: AnswerTemplate[],
  applications: JobApplication[]
): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
      answers,
      applications,
    },
    null,
    2
  );
}

export function buildGeminiChatContextPrompt(
  profile: MasterProfile,
  company?: string,
  role?: string,
  jdText?: string
): string {
  const md = profileToMarkdown(profile);
  const parts = [
    "Gunakan Master Profile Racik berikut sebagai sumber kebenaran tunggal karier saya.",
    "ATURAN WAJIB: Dilarang mengarang pengalaman, angka, atau skill baru yang tidak tertulis di Master Profile.",
    "",
    "=== MASTER PROFILE ===",
    md.trim(),
  ];

  if (company || role) {
    parts.push(
      "",
      `Target lamaran: ${role || "-"} di ${company || "-"}`
    );
  }
  if (jdText?.trim()) {
    parts.push("", "=== JOB DESCRIPTION ===", jdText.trim());
  }

  parts.push(
    "",
    "Bantu saya mereview kecocokan CV atau menyusun jawaban pendaftaran berdasarkan fakta di atas."
  );

  return parts.join("\n");
}
