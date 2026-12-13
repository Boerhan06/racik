"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronRight,
  Copy,
  Download,
  Plug,
  Sparkles,
} from "lucide-react";
import type { AnswerTemplate, JobApplication, MasterProfile } from "@/types";
import { saveTextFile } from "@/lib/file-io";
import {
  buildGeminiChatContextPrompt,
  buildMcpConfigJson,
  buildMcpDataBundle,
  MCP_CLIENTS,
  MCP_TOOLS_SUMMARY,
  type McpClientId,
} from "@/lib/mcp-config";
import { FADE_TRANSITION, SNAPPY_SPRING } from "@/lib/motion";
import { Badge, Button, Card, Input } from "@/components/ui/primitives";

interface McpConnectCardProps {
  profile: MasterProfile;
  answers: AnswerTemplate[];
  applications: JobApplication[];
  activeCompany?: string;
  activeRole?: string;
  activeJdText?: string;
  onNotify: (msg: string) => void;
}

export function McpConnectCard({
  profile,
  answers,
  applications,
  activeCompany,
  activeRole,
  activeJdText,
  onNotify,
}: McpConnectCardProps) {
  const [client, setClient] = useState<McpClientId>("antigravity");
  const [serverPath, setServerPath] = useState(
    "D:/Projek/2026/kerhan-yok/mcp/racik-mcp-server.mjs"
  );
  const [dataPath, setDataPath] = useState(
    "C:/Users/Burhan/.racik/racik-mcp-data.json"
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showTools, setShowTools] = useState(false);

  const selectedMeta =
    MCP_CLIENTS.find((c) => c.id === client) ?? MCP_CLIENTS[0];

  const configJson = useMemo(
    () => buildMcpConfigJson(client, serverPath.trim(), dataPath.trim()),
    [client, serverPath, dataPath]
  );

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(`${label} disalin.`);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify("Gagal menyalin otomatis.");
    }
  };

  const handleExportMcpData = async () => {
    const bundle = buildMcpDataBundle(profile, answers, applications);
    const saved = await saveTextFile(
      "racik-mcp-data.json",
      bundle,
      "Racik MCP Data",
      ["json"]
    );
    if (saved) onNotify(`Data MCP disimpan: ${saved}`);
  };

  const handleCopyGeminiPrompt = () => {
    const prompt = buildGeminiChatContextPrompt(
      profile,
      activeCompany,
      activeRole,
      activeJdText
    );
    void copyText("gemini-chat", prompt, "Konteks Gemini Chat");
  };

  return (
    <Card className="p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#EEF0FF] text-[#4C5BD4]">
            <Plug className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <div className="flex items-center gap-2">
            <h2 className="text-[18px] font-semibold text-[#23263A]">
              Koneksi MCP AI
            </h2>
            <Badge tone="mint">Lokal</Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={handleExportMcpData}>
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
            Ekspor Data
          </Button>
          <Button size="sm" variant="soft" onClick={handleCopyGeminiPrompt}>
            {copiedKey === "gemini-chat" ? (
              <>
                <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                Tersalin
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                Salin ke Gemini Chat
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Pemilih Client AI dengan shared layoutId */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {MCP_CLIENTS.map((item) => {
            const active = client === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SNAPPY_SPRING}
                onClick={() => setClient(item.id)}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "text-[#23263A]"
                    : "border border-[#E7E8F0] bg-white text-[#6B7089] hover:bg-[#F2F3F9]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mcp-client-pill"
                    transition={SNAPPY_SPRING}
                    className="absolute inset-0 rounded-full bg-[#BFC8FF]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </motion.button>
            );
          })}
        </div>

        <Badge tone="lavender">{selectedMeta.configFile}</Badge>
      </div>

      {/* Path Server & Data */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-[#6B7089]">
            Path Server MCP
          </label>
          <Input
            value={serverPath}
            onChange={(e) => setServerPath(e.target.value)}
            className="font-mono text-xs"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-[#6B7089]">
            Path Data JSON
          </label>
          <Input
            value={dataPath}
            onChange={(e) => setDataPath(e.target.value)}
            className="font-mono text-xs"
          />
        </div>
      </div>

      {/* Preview Config JSON + Salin 1 Klik */}
      <AnimatePresence mode="wait">
        <motion.div
          key={client}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={FADE_TRANSITION}
          className="relative rounded-[14px] border border-[#E7E8F0] bg-[#F7F7FB] p-4"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <Badge tone="neutral">{selectedMeta.badge}</Badge>
            <Button
              size="sm"
              onClick={() => copyText("config", configJson, "Config MCP")}
            >
              {copiedKey === "config" ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Salin Config
                </>
              )}
            </Button>
          </div>
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[#23263A]">
            {configJson}
          </pre>
        </motion.div>
      </AnimatePresence>

      {/* Collapsible Daftar Tools MCP */}
      <div className="border-t border-[#E7E8F0] pt-3">
        <button
          type="button"
          onClick={() => setShowTools((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-semibold text-[#6B7089] hover:text-[#23263A] cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <motion.span
              animate={{ rotate: showTools ? 90 : 0 }}
              transition={SNAPPY_SPRING}
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </motion.span>
            Tools MCP Tersedia ({MCP_TOOLS_SUMMARY.length})
          </span>
          <Badge tone="neutral">JSON-RPC 2.0</Badge>
        </button>

        <AnimatePresence initial={false}>
          {showTools && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={FADE_TRANSITION}
              className="mt-3 grid gap-2 sm:grid-cols-2"
            >
              {MCP_TOOLS_SUMMARY.map((t) => (
                <div
                  key={t.name}
                  className="flex items-center justify-between gap-2 rounded-[10px] bg-[#F7F7FB] px-3 py-2 text-xs"
                >
                  <code className="font-mono font-medium text-[#4C5BD4]">
                    {t.name}
                  </code>
                  <span className="text-[#6B7089] truncate">{t.desc}</span>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
}
