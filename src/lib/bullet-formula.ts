/**
 * Engine Deterministik Rumus 5 Warna CV (Harvard Resume Guide / Jonathan Javier):
 * - Merah  (verb)   : Kata kerja aksi di awal kalimat (Analyzed, Built, Merancang, dll.)
 * - Oranye (tools)  : Tools, teknologi, atau dokumen spesifik (Python, React, Excel, Jira, dll.)
 * - Kuning (task)   : Apa yang dikerjakan (inti tugas/proyek)
 * - Biru   (impact) : Dampak/hasil bagi perusahaan atau pengguna
 * - Hijau  (metric) : Angka/metrik terukur (16%, ~2,000, 300+, 42%, 50Hz, dll.)
 *
 * 100% offline & deterministik, tanpa AI / tanpa halusinasi.
 */

export type FormulaPart = "verb" | "tools" | "task" | "impact" | "metric" | "plain";

export interface FormulaSegment {
  text: string;
  part: FormulaPart;
}

export interface BulletFormulaAnalysis {
  segments: FormulaSegment[];
  flags: {
    verb: boolean;
    tools: boolean;
    task: boolean;
    impact: boolean;
    metric: boolean;
  };
  score: number; // 0..5
  missing: Array<"verb" | "tools" | "task" | "impact" | "metric">;
}

export const FORMULA_META: Array<{
  id: "verb" | "tools" | "task" | "impact" | "metric";
  label: string;
  shortLabel: string;
  hint: string;
  dotClass: string;
  chipClass: string;
  highlightClass: string;
}> = [
  {
    id: "verb",
    label: "Kata Kerja",
    shortLabel: "Aksi",
    hint: "Awali dengan kata kerja aktif (Built, Analyzed, Merancang)",
    dotClass: "bg-[#EF4444]",
    chipClass: "bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]",
    highlightClass:
      "rounded-[3px] bg-[#FEE2E2] px-0.5 text-[#991B1B] font-semibold print:bg-transparent print:text-inherit print:font-normal print:px-0",
  },
  {
    id: "tools",
    label: "Tools & Keyword",
    shortLabel: "Tools",
    hint: "Sebutkan teknologi/dokumen spesifik (Python, React, Excel, Jira)",
    dotClass: "bg-[#F97316]",
    chipClass: "bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74]",
    highlightClass:
      "rounded-[3px] bg-[#FFEDD5] px-0.5 text-[#9A3412] print:bg-transparent print:text-inherit print:px-0",
  },
  {
    id: "task",
    label: "Tugas Utama",
    shortLabel: "Tugas",
    hint: "Jelaskan hal konkret yang kamu kerjakan",
    dotClass: "bg-[#EAB308]",
    chipClass: "bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]",
    highlightClass:
      "rounded-[3px] bg-[#FEF9C3] px-0.5 text-[#713F12] print:bg-transparent print:text-inherit print:px-0",
  },
  {
    id: "impact",
    label: "Dampak",
    shortLabel: "Dampak",
    hint: "Tunjukkan hasil (increasing..., reducing..., mempercepat...)",
    dotClass: "bg-[#3B82F6]",
    chipClass: "bg-[#DBEAFE] text-[#1E40AF] border-[#93C5FD]",
    highlightClass:
      "rounded-[3px] bg-[#DBEAFE] px-0.5 text-[#1E40AF] print:bg-transparent print:text-inherit print:px-0",
  },
  {
    id: "metric",
    label: "Angka / Metrik",
    shortLabel: "Angka",
    hint: "Sertakan bukti terukur (16%, 2,000+, 40ms, 5 hari)",
    dotClass: "bg-[#22C55E]",
    chipClass: "bg-[#DCFCE7] text-[#166534] border-[#86EFAC]",
    highlightClass:
      "rounded-[3px] bg-[#DCFCE7] px-0.5 text-[#166534] font-semibold print:bg-transparent print:text-inherit print:font-normal print:px-0",
  },
];

const ACTION_VERBS = new Set([
  // English (Harvard Resume Guide strong action verbs)
  "accelerated", "achieved", "administered", "analyzed", "architected",
  "assisted", "automated", "built", "championed", "collaborated",
  "compiled", "computed", "conducted", "configured", "consolidated",
  "constructed", "coordinated", "created", "debugged", "delivered",
  "deployed", "designed", "developed", "devised", "directed",
  "documented", "drove", "edited", "eliminated", "engineered",
  "enhanced", "established", "evaluated", "executed", "expanded",
  "extracted", "facilitated", "formulated", "founded", "generated",
  "guided", "headed", "identified", "implemented", "improved",
  "increased", "initiated", "innovated", "inspected", "installed",
  "integrated", "introduced", "investigated", "launched", "led",
  "leveraged", "maintained", "managed", "mapped", "mentored",
  "migrated", "modeled", "modernized", "monitored", "negotiated",
  "operated", "optimized", "orchestrated", "organized", "overhauled",
  "oversaw", "partnered", "performed", "pioneered", "planned",
  "prepared", "presented", "prioritized", "processed", "produced",
  "programmed", "proposed", "prototyped", "published", "quantified",
  "rebuilt", "recommended", "redesigned", "reduced", "refactored",
  "refined", "researched", "resolved", "restructured", "revamped",
  "reviewed", "scaled", "scheduled", "secured", "shipped",
  "simplified", "solved", "spearheaded", "standardized", "streamlined",
  "strengthened", "structured", "supervised", "supported", "surveyed",
  "tested", "trained", "transformed", "translated", "troubleshot",
  "unified", "upgraded", "utilized", "validated", "verified", "wrote",
  // Base forms occasionally used
  "analyze", "build", "create", "design", "develop", "implement",
  "improve", "lead", "manage", "optimize", "research",
  // Indonesian strong action verbs
  "membangun", "merancang", "mengembangkan", "menganalisis", "mengoptimalkan",
  "mengimplementasikan", "mengintegrasikan", "memimpin", "mengelola",
  "menyelenggarakan", "menghimpun", "memproduksi", "mengedit", "menulis",
  "menyusun", "melatih", "membimbing", "mendampingi", "mendesain",
  "mengotomatisasi", "menguji", "memvalidasi", "meningkatkan", "menurunkan",
  "mempercepat", "mengurangi", "meluncurkan", "mendeploy", "merapikan",
  "mengkoordinasikan", "menginisiasi", "mengaudit", "memelihara", "membuat",
]);

const TOOL_PATTERNS: RegExp[] = [
  /\b(?:Python|JavaScript|TypeScript|Java|PHP|Rust|Golang|Go|C\+\+|C#|SQL|HTML|CSS|MATLAB|R|Dart|Kotlin|Swift)\b/gi,
  /\b(?:React|Next\.js|Vue|Angular|Svelte|Node\.js|Express|FastAPI|Django|Flask|Laravel|Spring Boot|Flutter|Tailwind CSS|Tauri(?:\s*2)?|JavaFX|Electron|Streamlit)\b/gi,
  /\b(?:PyTorch|TensorFlow|Keras|Scikit-learn|scikit-learn|OpenCV|Pandas|NumPy|XGBoost|LightGBM|YOLO(?:v\d+)?|TinyML|ONNX|Hugging\s*Face|LangChain|Random Forest|CNN|LSTM|FFT)\b/gi,
  /\b(?:PostgreSQL|MySQL|SQLite|MongoDB|Redis|Firebase|Supabase|IndexedDB|BigQuery|Snowflake)\b/gi,
  /\b(?:Docker|Kubernetes|Git|GitHub(?:\s+Actions)?|Linux|AWS|GCP|Azure|Vercel|Cloudflare|Nginx|CI\/CD|REST\s*API|GraphQL|WebSocket|MQTT|JSON|XML)\b/gi,
  /\b(?:ESP32(?:-S3)?|Arduino|Raspberry\s*Pi|MPU-?6050|STM32|PLC|IoT|Sensor|Microcontroller)\b/gi,
  /\b(?:Figma|Canva|Adobe\s+(?:Illustrator|Premiere\s+Pro|Photoshop|After\s+Effects)|Premiere\s+Pro|Illustrator|DaVinci\s+Resolve|CapCut|Affinity|Photoshop)\b/gi,
  /\b(?:Excel|PowerPoint|Tableau|Power\s*BI|Looker|Google\s+(?:Analytics|Search\s+Console|Sheets|Workspace)|Search\s+Console|Lighthouse|Jira|Confluence|Zendesk|Salesforce|HubSpot|Notion|Slack|CRM|ERP|SEO|Vitest|Jest|Playwright|Cypress)\b/gi,
  /\b(?:\.docx|\.pdf|\.md|CSV|ATS|financial statements|business summary reports|dashboard recaps|dashboard|pipeline|unit test)\b/gi,
];

const METRIC_REGEX =
  /(?:~|±|>=|<=|>|<|\+)?\b\d+(?:[.,]\d+)?(?:\s*(?:%|persen|x|X|ms|s|detik|menit|jam|hari|minggu|bulan|tahun|KB|MB|GB|Hz|kHz|MHz|fps|k|K|M|jt|juta|ribu|rb|\+)(?=\b|[\s.,;)]|$))|(?:~|\+)?\b\d{1,3}(?:[.,]\d{3})+\+?(?=\b|[\s.,;)]|$)|\b\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?\b|\b\d+\s+(?:cabang|squad|tim|team|mahasiswa|students|anggota|members|peserta|participants|klien|clients|posts|reels|halaman|pages|fitur|features|kelas|classes|divisi|divisions|proyek|projects|aturan|rules|dokumen|documents|beneficiaries|penerima manfaat|employees|users|pengguna|inquiries|websites|sites|days|hari|tests)\b/gi;

const IMPACT_TRIGGER_REGEX =
  /\b(?:increasing|decreasing|reducing|improving|boosting|accelerating|achieving|resulting\s+in|leading\s+to|enabling|driving|generating|saving|cutting|serving|reaching|delivering|awarded|ranked|indexed|raising|lowering|solving|enhancing|streamlining|eliminating|to\s+attain|to\s+improve|to\s+increase|to\s+reduce|to\s+accelerate|sehingga|meningkatkan|menurunkan|mengurangi|mempercepat|mencapai|menghasilkan|menghimpun|melayani|meraih|memenangkan|berhasil|agar|untuk\s+mempercepat|untuk\s+meningkatkan|untuk\s+mengurangi)\b/i;

function mergeRanges(
  ranges: Array<{ start: number; end: number; part: FormulaPart }>
): Array<{ start: number; end: number; part: FormulaPart }> {
  const priority: Record<FormulaPart, number> = {
    verb: 5,
    metric: 4,
    tools: 3,
    impact: 2,
    task: 1,
    plain: 0,
  };
  return ranges.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return priority[b.part] - priority[a.part];
  });
}

export function analyzeBulletFormula(rawText: string): BulletFormulaAnalysis {
  const text = rawText.trim();
  if (!text) {
    return {
      segments: [],
      flags: { verb: false, tools: false, task: false, impact: false, metric: false },
      score: 0,
      missing: ["verb", "tools", "task", "impact", "metric"],
    };
  }

  const len = text.length;
  const charPart: FormulaPart[] = new Array(len).fill("plain");

  const flags = {
    verb: false,
    tools: false,
    task: false,
    impact: false,
    metric: false,
  };

  // 1. Merah — Action verb at start (first word)
  const firstWordMatch = /^([A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)?)/.exec(text);
  let verbEnd = 0;
  if (firstWordMatch) {
    const word = firstWordMatch[1].toLowerCase();
    if (ACTION_VERBS.has(word)) {
      flags.verb = true;
      verbEnd = firstWordMatch[0].length;
      for (let i = 0; i < verbEnd; i++) charPart[i] = "verb";
    }
  }

  // 2. Biru — Impact clause (from impact trigger to end of sentence)
  const impactMatch = IMPACT_TRIGGER_REGEX.exec(text);
  let impactStart = len;
  if (impactMatch && impactMatch.index >= Math.max(0, verbEnd)) {
    flags.impact = true;
    impactStart = impactMatch.index;
    for (let i = impactStart; i < len; i++) {
      if (charPart[i] === "plain") charPart[i] = "impact";
    }
  }

  // 3. Kuning — Core task (middle clause between verb and impact, if substantial)
  const taskStart = verbEnd > 0 ? Math.min(len, verbEnd + 1) : 0;
  const taskSlice = text.slice(taskStart, impactStart).trim();
  if (taskSlice.split(/\s+/).filter(Boolean).length >= 3) {
    flags.task = true;
    for (let i = taskStart; i < impactStart; i++) {
      if (charPart[i] === "plain") charPart[i] = "task";
    }
  }

  // 4. Oranye — Specific tools / tech / ATS keywords (overlays task/impact)
  const toolRanges: Array<{ start: number; end: number; part: FormulaPart }> = [];
  for (const regex of TOOL_PATTERNS) {
    regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      if (m.index >= verbEnd) {
        toolRanges.push({
          start: m.index,
          end: m.index + m[0].length,
          part: "tools",
        });
      }
    }
  }
  for (const r of mergeRanges(toolRanges)) {
    flags.tools = true;
    for (let i = r.start; i < r.end; i++) {
      if (charPart[i] !== "verb") charPart[i] = "tools";
    }
  }

  // 5. Hijau — Concrete numbers / metrics (overlays everything except verb)
  METRIC_REGEX.lastIndex = 0;
  let mm: RegExpExecArray | null;
  while ((mm = METRIC_REGEX.exec(text)) !== null) {
    flags.metric = true;
    for (let i = mm.index; i < mm.index + mm[0].length; i++) {
      if (charPart[i] !== "verb") charPart[i] = "metric";
    }
  }

  // Compress character labels into contiguous segments
  const segments: FormulaSegment[] = [];
  let segStart = 0;
  for (let i = 1; i <= len; i++) {
    if (i === len || charPart[i] !== charPart[segStart]) {
      segments.push({
        text: text.slice(segStart, i),
        part: charPart[segStart],
      });
      segStart = i;
    }
  }

  const order: Array<"verb" | "tools" | "task" | "impact" | "metric"> = [
    "verb",
    "tools",
    "task",
    "impact",
    "metric",
  ];
  const missing = order.filter((k) => !flags[k]);
  const score = 5 - missing.length;

  return { segments, flags, score, missing };
}
