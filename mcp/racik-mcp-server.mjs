#!/usr/bin/env node
/**
 * Racik MCP Server (Model Context Protocol — JSON-RPC 2.0 over stdio)
 *
 * Menghubungkan data Master Profile, Bank Jawaban, dan Riwayat Lamaran Racik
 * ke Antigravity, Claude Desktop, Gemini CLI, Cursor, dan AI client MCP lainnya
 * secara 100% lokal tanpa mengirim data ke server pihak ketiga.
 *
 * Cara pakai:
 *   node mcp/racik-mcp-server.mjs [--data /path/ke/racik-mcp-data.json]
 *   atau set env RACIK_DATA_PATH=/path/ke/racik-mcp-data.json
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

const PROTOCOL_VERSION = "2024-11-05";
const SERVER_INFO = {
  name: "racik-mcp",
  version: "0.1.0",
};

const STOP_WORDS = new Set(
  `
yang dan di ke dari untuk dengan atau pada dalam serta oleh akan dapat adalah ini itu sebagai
juga lebih kami anda kamu kita saya memiliki minimal maksimal tahun pengalaman
posisi kandidat lowongan tanggung jawab kualifikasi persyaratan mampu baik sangat bisa
mencari menguasai menjadi nilai tambah bekerja sama membutuhkan dibutuhkan diutamakan
berpengalaman melakukan membuat tim kerja perusahaan bidang terkait secara sesuai
the and for with you our are will have has from that this your their who all not can able
etc must should work working experience years year role job team strong skills skill
including such other more new within across ability about into per using use used
looking seeking join build building develop developing ensure help support
`.split(/\s+/)
);

const SHORT_OK = new Set([
  "c", "r", "go", "ai", "ml", "ui", "ux", "qa", "hr", "bi", "c#", "c++", "js", "ts", "db", "os",
]);

const NO_STEM = new Set([
  "kubernetes", "postgres", "postgresql", "nextjs", "reactjs", "nodejs", "nestjs",
  "express", "cypress", "jenkins", "devops", "windows", "pandas", "keras", "redis",
  "axios", "macos", "linux", "https", "graphql", "tailwindcss", "serverless",
]);

export function resolveDataPath(argv = process.argv.slice(2)) {
  const flagIdx = argv.indexOf("--data");
  if (flagIdx >= 0 && argv[flagIdx + 1]) {
    return path.resolve(argv[flagIdx + 1]);
  }
  if (process.env.RACIK_DATA_PATH) {
    return path.resolve(process.env.RACIK_DATA_PATH);
  }
  return path.join(os.homedir(), ".racik", "racik-mcp-data.json");
}

function defaultStore() {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: {
      id: "master_default",
      name: "",
      contacts: [],
      sections: {},
      updatedAt: new Date().toISOString(),
    },
    answers: [],
    applications: [],
  };
}

export function loadStore(dataPath) {
  try {
    if (fs.existsSync(dataPath)) {
      const raw = fs.readFileSync(dataPath, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        // Mendukung baik bundle penuh { profile, answers, applications } maupun MasterProfile langsung
        if (parsed.profile && typeof parsed.profile === "object") {
          return {
            ...defaultStore(),
            ...parsed,
          };
        }
        if (parsed.sections && typeof parsed.sections === "object") {
          return {
            ...defaultStore(),
            profile: parsed,
          };
        }
      }
    }
  } catch {
    // fallback ke store kosong
  }
  return defaultStore();
}

export function saveStore(dataPath, store) {
  fs.mkdirSync(path.dirname(dataPath), { recursive: true });
  const next = { ...store, exportedAt: new Date().toISOString() };
  fs.writeFileSync(dataPath, JSON.stringify(next, null, 2), "utf-8");
  return next;
}

function tokenPairs(text) {
  const out = [];
  const matches = String(text || "").toLowerCase().match(/[a-z0-9][a-z0-9+#.]*/g) ?? [];
  for (const m of matches) {
    const raw = m.replace(/\.+$/, "");
    if (!raw) continue;
    let stem = raw;
    if (
      stem.length > 4 &&
      stem.endsWith("s") &&
      !stem.endsWith("ss") &&
      !stem.endsWith("js") &&
      !stem.endsWith("ts") &&
      !NO_STEM.has(stem)
    ) {
      stem = stem.slice(0, -1);
    }
    if (
      STOP_WORDS.has(stem) ||
      STOP_WORDS.has(raw) ||
      (stem.length < 3 && !SHORT_OK.has(stem)) ||
      /^\d+$/.test(stem)
    ) {
      continue;
    }
    out.push([stem, raw]);
  }
  return out;
}

function scoreText(text, weights) {
  const unique = new Set(tokenPairs(text).map(([s]) => s));
  let total = 0;
  for (const t of unique) total += weights.get(t) ?? 0;
  return total;
}

export function profileToMarkdown(profile) {
  const lines = [`# ${profile.name || "NAMA LENGKAP"}`, ""];
  if (profile.contacts?.length) {
    lines.push(...profile.contacts, "");
  }
  for (const [sec, entries] of Object.entries(profile.sections || {})) {
    if (!entries?.length) continue;
    lines.push(`## ${sec}`);
    for (const e of entries) {
      if (e.title) lines.push(`### ${e.title}`);
      for (const b of e.bullets || []) {
        lines.push(sec === "Ringkasan" ? b.text : `- ${b.text}`);
      }
      if (e.title) lines.push("");
    }
    lines.push("");
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

export function tailorForJd(profile, jdText, maxBullets = 0, maxProjects = 0) {
  const weights = new Map();
  const display = new Map();
  for (const [stem, raw] of tokenPairs(jdText)) {
    weights.set(stem, (weights.get(stem) ?? 0) + 1);
    if (!display.has(stem)) display.set(stem, raw);
  }

  const entrySections = new Set(["Pengalaman", "Proyek", "Pendidikan", "Organisasi"]);
  const nextSections = {};

  for (const [sec, entries] of Object.entries(profile.sections || {})) {
    const mapped = (entries || []).map((e) => {
      let bullets = (e.bullets || []).map((b) => ({
        ...b,
        score: scoreText(b.text, weights),
      }));
      if (weights.size > 0 && (entrySections.has(sec) || sec === "Skill")) {
        bullets = [...bullets].sort((a, b) => b.score - a.score);
        if (maxBullets > 0 && entrySections.has(sec)) {
          bullets = bullets.slice(0, maxBullets);
        }
      }
      const entryScore =
        scoreText(e.title || "", weights) +
        bullets.reduce((acc, b) => acc + b.score, 0);
      return { id: e.id, title: e.title, score: entryScore, bullets };
    });

    if (sec === "Proyek") {
      if (weights.size > 0) mapped.sort((a, b) => b.score - a.score);
      nextSections[sec] = maxProjects > 0 ? mapped.slice(0, maxProjects) : mapped;
    } else {
      nextSections[sec] = mapped;
    }
  }

  const allText = [
    profile.name || "",
    ...(profile.contacts || []),
    ...Object.values(nextSections).flatMap((es) =>
      es.flatMap((e) => [e.title || "", ...(e.bullets || []).map((b) => b.text)])
    ),
  ].join(" ");
  const cvTokens = new Set(tokenPairs(allText).map(([s]) => s));
  const top = [...weights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30)
    .map(([k]) => k);

  const matched = top.filter((k) => cvTokens.has(k)).map((k) => display.get(k) ?? k);
  const missing = top.filter((k) => !cvTokens.has(k)).map((k) => display.get(k) ?? k);
  const matchScore = top.length > 0 ? Math.round((matched.length / top.length) * 100) : 0;

  return {
    profile: { ...profile, sections: nextSections },
    report: { matched, missing, matchScore, totalKeywords: top.length },
  };
}

function renderAnswer(body, vars) {
  return String(body || "")
    .replace(/\{\{\s*company\s*\}\}/gi, vars.company || "[Nama Perusahaan]")
    .replace(/\{\{\s*role\s*\}\}/gi, vars.role || "[Nama Posisi]")
    .replace(
      /\{\{\s*top_skills\s*\}\}/gi,
      vars.topSkills?.length ? vars.topSkills.slice(0, 5).join(", ") : "[Skill Utama]"
    )
    .replace(/\{\{\s*name\s*\}\}/gi, vars.name || "[Nama Kamu]");
}

const TOOLS = [
  {
    name: "get_master_profile",
    description:
      "Mengambil Master Profile karier pengguna dari Racik (sumber kebenaran tunggal) dalam format Markdown atau JSON.",
    inputSchema: {
      type: "object",
      properties: {
        format: {
          type: "string",
          enum: ["markdown", "json"],
          description: "Format output (default: markdown).",
        },
      },
    },
  },
  {
    name: "tailor_cv_for_jd",
    description:
      "Menyesuaikan urutan bullet, proyek, dan skill CV terhadap Job Description secara deterministik (0% halusinasi) dan mengembalikan skor serta kata kunci cocok/belum ada.",
    inputSchema: {
      type: "object",
      properties: {
        jd_text: {
          type: "string",
          description: "Teks Job Description (Bahasa Indonesia atau Inggris).",
        },
        max_bullets: {
          type: "number",
          description: "Batas maksimum poin per entri (0 = semua).",
        },
        max_projects: {
          type: "number",
          description: "Batas maksimum proyek (0 = semua).",
        },
      },
      required: ["jd_text"],
    },
  },
  {
    name: "list_answer_templates",
    description:
      "Mengambil Bank Jawaban pendaftaran dari Racik dan otomatis mengisi variabel {{company}}, {{role}}, {{top_skills}}, dan {{name}}.",
    inputSchema: {
      type: "object",
      properties: {
        company: { type: "string", description: "Nama perusahaan target." },
        role: { type: "string", description: "Nama posisi target." },
        top_skills: {
          type: "array",
          items: { type: "string" },
          description: "Daftar skill utama untuk variabel {{top_skills}}.",
        },
        category: { type: "string", description: "Filter kategori opsional." },
      },
    },
  },
  {
    name: "list_applications",
    description: "Melihat daftar Riwayat Lamaran dan versi CV yang tersimpan di Racik.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "add_profile_bullet",
    description:
      "Menambahkan satu poin fakta baru ke bagian tertentu pada Master Profile lokal Racik (hanya gunakan atas konfirmasi pengguna, dilarang mengarang fakta).",
    inputSchema: {
      type: "object",
      properties: {
        section: {
          type: "string",
          description: "Nama bagian, misal: Pengalaman, Proyek, Skill, Sertifikasi.",
        },
        entry_title: {
          type: "string",
          description: "Judul entri tujuan (kosongkan untuk bagian flat seperti Skill).",
        },
        bullet_text: {
          type: "string",
          description: "Isi poin fakta yang akan ditambahkan.",
        },
      },
      required: ["section", "bullet_text"],
    },
  },
];

const RESOURCES = [
  {
    uri: "racik://master-profile.md",
    name: "Master Profile (Markdown)",
    description: "Master CV lengkap dalam format Markdown siap baca AI.",
    mimeType: "text/markdown",
  },
  {
    uri: "racik://master-profile.json",
    name: "Master Profile (JSON)",
    description: "Master CV terstruktur dalam format JSON.",
    mimeType: "application/json",
  },
  {
    uri: "racik://answer-bank.json",
    name: "Bank Jawaban (JSON)",
    description: "Daftar template jawaban form lamaran.",
    mimeType: "application/json",
  },
  {
    uri: "racik://applications.json",
    name: "Riwayat Lamaran (JSON)",
    description: "Daftar versi CV dan riwayat lamaran tersimpan.",
    mimeType: "application/json",
  },
];

const PROMPTS = [
  {
    name: "review_cv_for_job",
    description:
      "Minta AI mereview kecocokan Master Profile terhadap sebuah Job Description dengan aturan ketat tanpa halusinasi.",
    arguments: [
      { name: "company", description: "Nama perusahaan", required: true },
      { name: "role", description: "Posisi yang dilamar", required: true },
      { name: "jd_text", description: "Teks Job Description", required: true },
    ],
  },
  {
    name: "draft_application_answers",
    description:
      "Bantu memoles jawaban pendaftaran berdasarkan Bank Jawaban dan Master Profile Racik.",
    arguments: [
      { name: "company", description: "Nama perusahaan", required: true },
      { name: "role", description: "Posisi yang dilamar", required: true },
      { name: "question", description: "Pertanyaan form lamaran", required: true },
    ],
  },
];

export function handleRpcRequest(req, dataPath) {
  const { id, method, params = {} } = req;

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {
          tools: {},
          resources: {},
          prompts: {},
        },
        serverInfo: SERVER_INFO,
      },
    };
  }

  if (method === "notifications/initialized" || method === "ping") {
    if (id === undefined) return null;
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  }

  if (method === "tools/call") {
    const store = loadStore(dataPath);
    const { name, arguments: args = {} } = params;

    if (name === "get_master_profile") {
      const fmt = args.format === "json" ? "json" : "markdown";
      const text =
        fmt === "json"
          ? JSON.stringify(store.profile, null, 2)
          : profileToMarkdown(store.profile);
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text }] },
      };
    }

    if (name === "tailor_cv_for_jd") {
      const jdText = String(args.jd_text || "");
      const res = tailorForJd(
        store.profile,
        jdText,
        Number(args.max_bullets || 0),
        Number(args.max_projects || 0)
      );
      const summary = [
        `Skor kecocokan JD: ${res.report.matchScore}% (${res.report.matched.length}/${res.report.totalKeywords} kata kunci)`,
        `Sudah ada: ${res.report.matched.join(", ") || "-"}`,
        `Belum ada: ${res.report.missing.join(", ") || "-"}`,
        "",
        "--- CV TERURUT (0% HALUSINASI) ---",
        profileToMarkdown(res.profile),
      ].join("\n");
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: summary }] },
      };
    }

    if (name === "list_answer_templates") {
      let list = store.answers || [];
      if (args.category) {
        const cat = String(args.category).toLowerCase();
        list = list.filter((a) => String(a.category || "").toLowerCase() === cat);
      }
      const rendered = list.map((a) => ({
        id: a.id,
        category: a.category,
        question: a.question,
        tags: a.tags || [],
        answer: renderAnswer(a.body, {
          company: args.company,
          role: args.role,
          topSkills: args.top_skills,
          name: store.profile?.name,
        }),
      }));
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(rendered, null, 2) }],
        },
      };
    }

    if (name === "list_applications") {
      const compact = (store.applications || []).map((a) => ({
        id: a.id,
        company: a.company,
        role: a.role,
        matchScore: a.matchReport?.matchScore ?? 0,
        templateId: a.templateId,
        updatedAt: a.updatedAt,
      }));
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(compact, null, 2) }],
        },
      };
    }

    if (name === "add_profile_bullet") {
      const sec = String(args.section || "").trim();
      const bulletText = String(args.bullet_text || "").trim();
      if (!sec || !bulletText) {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [{ type: "text", text: "section dan bullet_text wajib diisi." }],
          },
        };
      }
      store.profile.sections ??= {};
      const entries = (store.profile.sections[sec] ??= []);
      const title = String(args.entry_title || "").trim();
      let target = title
        ? entries.find((e) => (e.title || "").toLowerCase() === title.toLowerCase())
        : entries[0];
      if (!target) {
        target = {
          id: `ent_${Date.now().toString(36)}`,
          title,
          bullets: [],
        };
        entries.push(target);
      }
      target.bullets.push({
        id: `bul_${Date.now().toString(36)}`,
        text: bulletText,
      });
      store.profile.updatedAt = new Date().toISOString();
      saveStore(dataPath, store);
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: `Poin ditambahkan ke ${sec}${title ? ` (${title})` : ""} dan disimpan di ${dataPath}.`,
            },
          ],
        },
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Tool tidak dikenal: ${name}` },
    };
  }

  if (method === "resources/list") {
    return { jsonrpc: "2.0", id, result: { resources: RESOURCES } };
  }

  if (method === "resources/read") {
    const store = loadStore(dataPath);
    const uri = params.uri;
    if (uri === "racik://master-profile.md") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            { uri, mimeType: "text/markdown", text: profileToMarkdown(store.profile) },
          ],
        },
      };
    }
    if (uri === "racik://master-profile.json") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(store.profile, null, 2),
            },
          ],
        },
      };
    }
    if (uri === "racik://answer-bank.json") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(store.answers || [], null, 2),
            },
          ],
        },
      };
    }
    if (uri === "racik://applications.json") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(store.applications || [], null, 2),
            },
          ],
        },
      };
    }
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32602, message: `Resource tidak ditemukan: ${uri}` },
    };
  }

  if (method === "prompts/list") {
    return { jsonrpc: "2.0", id, result: { prompts: PROMPTS } };
  }

  if (method === "prompts/get") {
    const store = loadStore(dataPath);
    const { name, arguments: args = {} } = params;
    const md = profileToMarkdown(store.profile);

    if (name === "review_cv_for_job") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: `Bantu saya mereview kecocokan Master Profile berikut untuk posisi ${args.role || "[Posisi]"} di ${args.company || "[Perusahaan]"}.\n\nATURAN WAJIB: Dilarang mengarang pengalaman, metrik, atau skill baru yang tidak ada di Master Profile.\n\n=== MASTER PROFILE ===\n${md}\n=== JOB DESCRIPTION ===\n${args.jd_text || ""}`,
              },
            },
          ],
        },
      };
    }

    if (name === "draft_application_answers") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: `Susun draft jawaban singkat, natural, dan jujur berdasarkan Master Profile berikut untuk posisi ${args.role || "[Posisi]"} di ${args.company || "[Perusahaan]"}.\n\nPertanyaan: ${args.question || ""}\n\n=== MASTER PROFILE ===\n${md}`,
              },
            },
          ],
        },
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32602, message: `Prompt tidak ditemukan: ${name}` },
    };
  }

  if (id === undefined) return null;
  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method tidak didukung: ${method}` },
  };
}

function startStdioServer() {
  const dataPath = resolveDataPath();
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed);
      const res = handleRpcRequest(req, dataPath);
      if (res) {
        process.stdout.write(JSON.stringify(res) + "\n");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: `Parse error: ${msg}` },
        }) + "\n"
      );
    }
  });
}

// Jalankan stdio loop hanya jika dieksekusi langsung sebagai CLI
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

if (isDirectRun) {
  startStdioServer();
}
