import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TextRun,
  convertMillimetersToTwip,
} from "docx";
import type { MasterProfile, TemplateId } from "@/types";
import { orderedSectionNames } from "./parser";

export async function generateDocxBytes(
  profile: MasterProfile,
  templateId: TemplateId = "classic"
): Promise<Uint8Array> {
  const isModern = templateId === "modern";
  const accentColor = isModern ? "0F766E" : "555555";
  const headingColor = isModern ? "0F172A" : "111111";
  const fontFamily = isModern ? "Segoe UI" : "Calibri";

  const children: Paragraph[] = [];

  // Header Nama
  children.push(
    new Paragraph({
      alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: profile.name || "NAMA LENGKAP",
          bold: true,
          size: isModern ? 42 : 40, // half-points (21pt / 20pt)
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
        alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
        spacing: { after: 140 },
        border: isModern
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
            size: 19, // 9.5pt
            font: fontFamily,
            color: "475569",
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
        spacing: { before: 200, after: 70 },
        keepNext: true,
        border: {
          bottom: {
            style: BorderStyle.SINGLE,
            size: isModern ? 8 : 6,
            space: 2,
            color: accentColor,
          },
        },
        children: [
          new TextRun({
            text: sec.toUpperCase(),
            bold: true,
            size: 22, // 11pt
            font: fontFamily,
            color: isModern ? accentColor : headingColor,
          }),
        ],
      })
    );

    for (const entry of entries) {
      if (entry.title) {
        children.push(
          new Paragraph({
            spacing: { before: 90, after: 30 },
            keepNext: true,
            children: [
              new TextRun({
                text: entry.title,
                bold: true,
                size: 21, // 10.5pt
                font: fontFamily,
                color: headingColor,
              }),
            ],
          })
        );
      }

      if (sec === "Ringkasan") {
        for (const b of entry.bullets) {
          children.push(
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({
                  text: b.text,
                  size: 20,
                  font: fontFamily,
                  color: "1E293B",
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
              spacing: { after: 40 },
              children: [
                new TextRun({
                  text: `${label.trim()}: `,
                  bold: true,
                  size: 20,
                  font: fontFamily,
                  color: headingColor,
                }),
                new TextRun({
                  text: rest.join(":").trim(),
                  size: 20,
                  font: fontFamily,
                  color: "1E293B",
                }),
              ],
            })
          );
        }

        if (plain.length > 0) {
          children.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [
                new TextRun({
                  text: plain.map((p) => p.text).join(", "),
                  size: 20,
                  font: fontFamily,
                  color: "1E293B",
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
              spacing: { after: 35 },
              children: [
                new TextRun({
                  text: b.text,
                  size: 20,
                  font: fontFamily,
                  color: "1E293B",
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
              top: convertMillimetersToTwip(18),
              bottom: convertMillimetersToTwip(18),
              left: convertMillimetersToTwip(20),
              right: convertMillimetersToTwip(20),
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
