import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
  convertMillimetersToTwip,
} from "docx";
import type { CvFontId, CvLanguage, MasterProfile, TemplateId } from "@/types";
import { getLocalizedSectionTitle } from "./ats-audit";
import { orderedSectionNames } from "./parser";
import { getFontOption } from "./templates";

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
  const rightTabPos = convertMillimetersToTwip(isCompact ? 178 : 170);

  const headingColor = "23263A";
  const bodySize = isCompact ? 19 : 20;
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

  // Header Kontak
  if (profile.contacts.length > 0) {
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
        children: [
          new TextRun({
            text: profile.contacts.join("  |  "),
            size: 18,
            font: fontFamily,
            color: "5A6075",
          }),
        ],
      })
    );
  }

  for (const sec of orderedSectionNames(profile)) {
    const entries = profile.sections[sec] ?? [];
    if (entries.length === 0) continue;

    // Judul Bagian
    children.push(
      new Paragraph({
        spacing: { before: isCompact ? 150 : 200, after: 60 },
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
              spacing: { before: 80, after: 25 },
              keepNext: true,
              tabStops: [{ type: TabStopType.RIGHT, position: rightTabPos }],
              children: [
                new TextRun({
                  text: leftPart,
                  bold: true,
                  size: bodySize + 1,
                  font: fontFamily,
                  color: "000000",
                }),
                new TextRun({
                  text: `\t${rightPart}`,
                  italics: true,
                  size: bodySize,
                  font: fontFamily,
                  color: "222222",
                }),
              ],
            })
          );
        } else {
          children.push(
            new Paragraph({
              spacing: { before: isCompact ? 60 : 90, after: 30 },
              keepNext: true,
              children: [
                new TextRun({
                  text: entry.title,
                  bold: true,
                  size: bodySize + 1,
                  font: fontFamily,
                  color: headingColor,
                }),
              ],
            })
          );
        }
      }

      if (sec === "Ringkasan") {
        for (const b of entry.bullets) {
          children.push(
            new Paragraph({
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
              bullet: { level: 0 },
              spacing: { after: isCompact ? 25 : 35 },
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
              top: convertMillimetersToTwip(isCompact ? 14 : 18),
              bottom: convertMillimetersToTwip(isCompact ? 14 : 18),
              left: convertMillimetersToTwip(isCompact ? 16 : 20),
              right: convertMillimetersToTwip(isCompact ? 16 : 20),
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
