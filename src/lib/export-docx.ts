import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
  UnderlineType,
  convertMillimetersToTwip,
} from "docx";
import type { CvFontId, CvLanguage, MasterProfile, TemplateId } from "@/types";
import { getLocalizedSectionTitle } from "./ats-audit";
import { orderedSectionNames } from "./parser";
import { getFontOption } from "./templates";

// Catatan desain: Semua hyperlink (sosmed, email, repo GitHub, sertifikat)
// menggunakan warna teks hitam (#111827) tanpa warna biru mencolok agar rapi & konsisten ATS.
const HYPERLINK_COLOR = "111827";

const LINK_TOKEN_RE =
  /(\[[^\]]+\]\((?:https?:\/\/|mailto:)[^)]+\)|https?:\/\/[^\s|]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|vercel\.app|netlify\.app|behance\.net|dribbble\.com|kaggle\.com|coursera\.org|udemy\.com|credly\.com|dicoding\.com)\/[^\s|,;)]+)/gi;

function toHref(token: string): string {
  if (/^https?:\/\//i.test(token) || /^mailto:/i.test(token)) return token;
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(token)) return `mailto:${token}`;
  return `https://${token}`;
}

function buildLinkifiedChildren(
  text: string,
  opts: {
    size: number;
    font: string;
    color: string;
    bold?: boolean;
    italics?: boolean;
  }
): Array<TextRun | ExternalHyperlink> {
  const out: Array<TextRun | ExternalHyperlink> = [];
  let lastIndex = 0;
  LINK_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = LINK_TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      out.push(
        new TextRun({
          text: text.slice(lastIndex, match.index),
          size: opts.size,
          font: opts.font,
          color: opts.color,
          bold: opts.bold,
          italics: opts.italics,
        })
      );
    }
    const raw = match[0];
    const mdMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(raw);
    const displayText = mdMatch ? mdMatch[1] : raw;
    const href = mdMatch ? toHref(mdMatch[2]) : toHref(raw);

    out.push(
      new ExternalHyperlink({
        link: href,
        children: [
          new TextRun({
            text: displayText,
            size: opts.size,
            font: opts.font,
            color: HYPERLINK_COLOR,
            bold: opts.bold,
            italics: opts.italics,
            underline: { type: UnderlineType.SINGLE },
          }),
        ],
      })
    );
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    out.push(
      new TextRun({
        text: text.slice(lastIndex),
        size: opts.size,
        font: opts.font,
        color: opts.color,
        bold: opts.bold,
        italics: opts.italics,
      })
    );
  }
  return out;
}

export interface DocxExportOptions {
  templateId?: TemplateId;
  accentHex?: string;
  fontId?: CvFontId;
  language?: CvLanguage;
}

export async function generateDocxBytes(
  profile: MasterProfile,
  templateOrOptions: TemplateId | DocxExportOptions = "classic"
): Promise<Uint8Array> {
  const opts: DocxExportOptions =
    typeof templateOrOptions === "string"
      ? { templateId: templateOrOptions }
      : templateOrOptions;

  const templateId: TemplateId = opts.templateId ?? "classic";
  const language: CvLanguage = opts.language ?? "en";
  const accentColor = (opts.accentHex ?? "#4C5BD4").replace("#", "");
  const isCentered = templateId === "classic" || templateId === "academic";
  const isAcademic = templateId === "academic";
  const isCompact = templateId === "compact";
  const isMinimal = templateId === "minimal";
  const fontFamily = isAcademic
    ? "Georgia"
    : getFontOption(opts.fontId).docxFont;
  const marginXMm = isAcademic ? 13.5 : isCompact ? 16 : 20;
  const marginYMm = isAcademic ? 11.5 : isCompact ? 14 : 18;
  const rightTabPos = convertMillimetersToTwip(210 - marginXMm * 2);

  const headingColor = "23263A";
  const bodySize = isAcademic ? 19 : isCompact ? 19 : 20;
  const children: Paragraph[] = [];

  // Header Nama
  children.push(
    new Paragraph({
      alignment: isCentered ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: profile.name || "NAMA LENGKAP",
          bold: true,
          size: isCompact ? 38 : 42,
          font: fontFamily,
          color: headingColor,
        }),
      ],
    })
  );

  // Header Kontak dengan Hyperlink aktif (email, LinkedIn, GitHub, portofolio)
  if (profile.contacts.length > 0) {
    const contactChildren: Array<TextRun | ExternalHyperlink> = [];
    profile.contacts.forEach((contact, idx) => {
      if (idx > 0) {
        contactChildren.push(
          new TextRun({
            text: "  |  ",
            size: 18,
            font: fontFamily,
            color: "5A6075",
          })
        );
      }
      contactChildren.push(
        ...buildLinkifiedChildren(contact, {
          size: 18,
          font: fontFamily,
          color: "5A6075",
        })
      );
    });

    children.push(
      new Paragraph({
        alignment: isCentered ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { after: isCompact ? 100 : 140 },
        border:
          templateId === "modern" || templateId === "structured"
            ? {
                bottom: {
                  style: BorderStyle.SINGLE,
                  size: 12,
                  space: 6,
                  color: accentColor,
                },
              }
            : undefined,
        children: contactChildren,
      })
    );
  }

  for (const sec of orderedSectionNames(profile)) {
    const entries = profile.sections[sec] ?? [];
    if (entries.length === 0) continue;

    // Judul Bagian
    children.push(
      new Paragraph({
        spacing: { before: isAcademic ? 120 : isCompact ? 150 : 200, after: isAcademic ? 45 : 60 },
        keepNext: true,
        border: isMinimal
          ? undefined
          : {
              bottom: {
                style: BorderStyle.SINGLE,
                size: templateId === "structured" ? 10 : 6,
                space: 2,
                color: templateId === "classic" ? "8A90A6" : accentColor,
              },
            },
        children: [
          new TextRun({
            text: getLocalizedSectionTitle(sec, language).toUpperCase(),
            bold: true,
            size: isCompact ? 20 : 22,
            font: fontFamily,
            color: templateId === "classic" ? headingColor : accentColor,
          }),
        ],
      })
    );

    for (const entry of entries) {
      if (entry.title) {
        const pipeIdx = entry.title.lastIndexOf("|");
        if (isAcademic && pipeIdx > 0) {
          const leftPart = entry.title.slice(0, pipeIdx).trim();
          const rightPart = entry.title.slice(pipeIdx + 1).trim();
          children.push(
            new Paragraph({
              spacing: { before: 75, after: 25 },
              keepNext: true,
              tabStops: [{ type: TabStopType.RIGHT, position: rightTabPos }],
              children: [
                ...buildLinkifiedChildren(leftPart, {
                  bold: true,
                  size: bodySize + 1,
                  font: fontFamily,
                  color: "111827",
                }),
                new TextRun({
                  text: "\t",
                  size: bodySize,
                  font: fontFamily,
                }),
                ...buildLinkifiedChildren(rightPart, {
                  italics: true,
                  size: bodySize - 0.5,
                  font: fontFamily,
                  color: "4B5563",
                }),
              ],
            })
          );
        } else {
          children.push(
            new Paragraph({
              spacing: { before: isCompact ? 60 : 90, after: 30 },
              keepNext: true,
              children: buildLinkifiedChildren(entry.title, {
                bold: true,
                size: bodySize + 1,
                font: fontFamily,
                color: headingColor,
              }),
            })
          );
        }
      }

      if (sec === "Ringkasan") {
        for (const b of entry.bullets) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { after: 55 },
              children: [
                new TextRun({
                  text: b.text,
                  size: bodySize,
                  font: fontFamily,
                  color: "2D3148",
                }),
              ],
            })
          );
        }
      } else if (sec === "Skill") {
        const categorized = entry.bullets.filter((b) => b.text.includes(":"));
        const plain = entry.bullets.filter((b) => !b.text.includes(":"));

        for (const item of categorized) {
          const [label, ...rest] = item.text.split(":");
          children.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { after: 35 },
              children: [
                new TextRun({
                  text: `${label.trim()}: `,
                  bold: true,
                  size: bodySize,
                  font: fontFamily,
                  color: headingColor,
                }),
                new TextRun({
                  text: rest.join(":").trim(),
                  size: bodySize,
                  font: fontFamily,
                  color: "2D3148",
                }),
              ],
            })
          );
        }

        if (plain.length > 0) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { after: 35 },
              children: [
                new TextRun({
                  text: plain.map((p) => p.text).join(", "),
                  size: bodySize,
                  font: fontFamily,
                  color: "2D3148",
                }),
              ],
            })
          );
        }
      } else {
        for (const b of entry.bullets) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              bullet: { level: 0 },
              spacing: { after: isCompact ? 25 : 35 },
              children: buildLinkifiedChildren(b.text, {
                size: bodySize,
                font: fontFamily,
                color: "2D3148",
              }),
            })
          );
        }
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
            margin: {
              top: convertMillimetersToTwip(marginYMm),
              bottom: convertMillimetersToTwip(marginYMm),
              left: convertMillimetersToTwip(marginXMm),
              right: convertMillimetersToTwip(marginXMm),
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const arrayBuffer = await blob.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}
