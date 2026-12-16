import type { CvFontId, TemplateId } from "@/types";

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  tagline: string;
  badge: string;
}

export const CV_TEMPLATES: TemplateMeta[] = [
  {
    id: "academic",
    name: "Harvard ATS Serif",
    tagline: "Struktur standar Harvard: Georgia serif, 1 kolom, tanggal rata kanan.",
    badge: "Standar ATS",
  },
  {
    id: "classic",
    name: "Klasik ATS",
    tagline: "Header rata tengah, garis tegas, aman untuk semua ATS.",
    badge: "Populer",
  },
  {
    id: "modern",
    name: "Modern Bersih",
    tagline: "Header rata kiri dengan garis aksen lembut dan ruang lega.",
    badge: "Modern",
  },
  {
    id: "minimal",
    name: "Minimalis Editorial",
    tagline: "Tanpa garis berat, fokus pada ritme tipografi dan spasi.",
    badge: "Ringkas",
  },
  {
    id: "structured",
    name: "Profesional Garis",
    tagline: "Aksen pita tipis di header dengan hierarki seksi jelas.",
    badge: "Korporat",
  },
  {
    id: "compact",
    name: "Ringkas 1 Halaman",
    tagline: "Spasi lebih rapat agar banyak pengalaman muat rapi.",
    badge: "Padat",
  },
];

export interface AccentSwatch {
  id: string;
  name: string;
  pastelHex: string;
  printHex: string;
}

export const CV_ACCENT_SWATCHES: AccentSwatch[] = [
  {
    id: "lavender",
    name: "Lavender Indigo",
    pastelHex: "#BFC8FF",
    printHex: "#4C5BD4",
  },
  {
    id: "mint",
    name: "Mint Emerald",
    pastelHex: "#CFF1E3",
    printHex: "#1F6B50",
  },
  {
    id: "peach",
    name: "Peach Terracotta",
    pastelHex: "#FFE0CF",
    printHex: "#9A4722",
  },
  {
    id: "pink",
    name: "Rose Berry",
    pastelHex: "#FFD9E6",
    printHex: "#9D2A55",
  },
  {
    id: "butter",
    name: "Butter Ochre",
    pastelHex: "#FFF1C2",
    printHex: "#85620A",
  },
  {
    id: "slate",
    name: "Slate Netral",
    pastelHex: "#DCE0EE",
    printHex: "#334155",
  },
];

export interface FontOption {
  id: CvFontId;
  label: string;
  cssFamily: string;
  docxFont: string;
}

export const CV_FONTS: FontOption[] = [
  {
    id: "jakarta",
    label: "Plus Jakarta Sans",
    cssFamily: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    docxFont: "Calibri",
  },
  {
    id: "inter",
    label: "Inter",
    cssFamily: '"Inter", system-ui, sans-serif',
    docxFont: "Segoe UI",
  },
  {
    id: "calibri",
    label: "Calibri / Sans Klasik",
    cssFamily: 'Calibri, "Segoe UI", system-ui, sans-serif',
    docxFont: "Calibri",
  },
  {
    id: "serif",
    label: "Georgia / Serif Formal",
    cssFamily: 'Georgia, "Times New Roman", serif',
    docxFont: "Georgia",
  },
];

export function getFontOption(fontId?: CvFontId): FontOption {
  return CV_FONTS.find((f) => f.id === fontId) ?? CV_FONTS[0];
}
