import JSZip from "jszip";
import type { ExtractionResult, MasterProfile } from "@/types";
import { BULLET_RE, detectSection, parseLines } from "./parser";
import { mergeProfiles } from "./merger";
import { normalizeExtractedText } from "./sanitizer";

export interface RawDocumentInput {
  name: string;
  data: ArrayBuffer | Uint8Array;
}

function getExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

/**
 * Ekstrak baris teks dari file .docx (mendukung paragraf, list bullet Word, dan tabel)
 */
export async function readDocxLines(
  data: ArrayBuffer | Uint8Array
): Promise<string[]> {
  const zip = await JSZip.loadAsync(data);
  const docXmlFile = zip.file("word/document.xml");
  if (!docXmlFile) {
    throw new Error("File DOCX tidak memiliki word/document.xml");
  }
  const xmlText = await docXmlFile.async("string");
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, "application/xml");
  const body = xmlDoc.getElementsByTagName("w:body")[0];
  if (!body) return [];

  const lines: string[] = [];

  for (const child of Array.from(body.childNodes)) {
    const nodeName = child.nodeName.replace(/^.*:/, "");
    if (nodeName === "p" && child instanceof Element) {
      const pStyle = child.getElementsByTagName("w:pStyle")[0];
      const styleVal = pStyle?.getAttribute("w:val")?.toLowerCase() ?? "";
      const hasNumPr = child.getElementsByTagName("w:numPr").length > 0;
      const isList = hasNumPr || styleVal.includes("list");

      const textParts: string[] = [];
      const walkParagraph = (el: Element) => {
        for (const n of Array.from(el.childNodes)) {
          if (!(n instanceof Element)) continue;
          const tag = n.nodeName.replace(/^.*:/, "");
          if (tag === "t") {
            textParts.push(n.textContent ?? "");
          } else if (tag === "tab") {
            textParts.push(" ");
          } else if (tag === "br") {
            textParts.push("\n");
          } else {
            walkParagraph(n);
          }
        }
      };
      walkParagraph(child);

      const full = textParts.join("");
      const splitLines = full.split("\n");
      splitLines.forEach((rawPart, idx) => {
        const part = normalizeExtractedText(rawPart);
        if (!part) return;
        if (isList && idx === 0 && !BULLET_RE.test(part)) {
          lines.push(`• ${part}`);
        } else {
          lines.push(part);
        }
      });
    } else if (nodeName === "tbl" && child instanceof Element) {
      const rows = Array.from(child.getElementsByTagName("w:tr"));
      for (const row of rows) {
        const cells = Array.from(row.getElementsByTagName("w:tc"));
        const cellTexts: string[] = [];
        for (const cell of cells) {
          const tNodes = Array.from(cell.getElementsByTagName("w:t"));
          const text = tNodes
            .map((t) => t.textContent ?? "")
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();
          if (text) cellTexts.push(text);
        }
        if (cellTexts.length > 0) {
          lines.push(cellTexts.join(" | "));
        }
      }
    }
  }

  return lines;
}

/**
 * Ekstrak baris teks dari file .pdf secara offline menggunakan pdfjs-dist
 */
export async function readPdfLines(
  data: ArrayBuffer | Uint8Array
): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url"))
    .default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const bytes =
    data instanceof Uint8Array ? data : new Uint8Array(data.slice(0));
  const loadingTask = pdfjs.getDocument({ data: bytes });
  const pdf = await loadingTask.promise;

  const rawLines: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    // Kelompokkan item teks berdasarkan koordinat Y (baris) dengan lebar & ukuran font
    const rowMap = new Map<
      number,
      Array<{ x: number; width: number; fontSize: number; str: string }>
    >();
    for (const item of content.items) {
      if (!("str" in item)) continue;
      if (!item.str) continue;
      const transform = item.transform as number[];
      const fontSize = Math.abs(transform[0] ?? 10) || 10;
      const x = transform[4] ?? 0;
      const y = Math.round((transform[5] ?? 0) / 3) * 3;
      const width =
        typeof item.width === "number"
          ? item.width
          : item.str.length * fontSize * 0.5;
      const row = rowMap.get(y) ?? [];
      row.push({ x, width, fontSize, str: item.str });
      rowMap.set(y, row);
    }

    const sortedYs = [...rowMap.keys()].sort((a, b) => b - a);
    for (const y of sortedYs) {
      const items = rowMap.get(y)!.sort((a, b) => a.x - b.x);
      let lineBuf = "";
      let prevEnd = 0;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (i > 0) {
          const gap = it.x - prevEnd;
          // Sisipkan spasi HANYA jika jarak horizontal lebih besar dari kerning huruf
          if (
            gap > it.fontSize * 0.22 &&
            !lineBuf.endsWith(" ") &&
            !it.str.startsWith(" ")
          ) {
            lineBuf += " ";
          }
        }
        lineBuf += it.str;
        prevEnd = it.x + it.width;
      }
      const line = normalizeExtractedText(lineBuf);
      if (line) rawLines.push(line);
    }
  }

  // Gabungkan baris yang terpotong karena lebar halaman
  const joined: string[] = [];
  for (const l of rawLines) {
    const firstChar = l[0] ?? "";
    const startsLower =
      firstChar.length > 0 &&
      firstChar === firstChar.toLowerCase() &&
      firstChar !== firstChar.toUpperCase();
    if (
      joined.length > 0 &&
      !BULLET_RE.test(l) &&
      startsLower &&
      !detectSection(l)
    ) {
      joined[joined.length - 1] += ` ${l}`;
    } else {
      joined.push(l);
    }
  }

  return joined;
}

export function readPlainTextLines(data: ArrayBuffer | Uint8Array): string[] {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

export async function readDocumentLines(
  input: RawDocumentInput
): Promise<string[]> {
  const ext = getExtension(input.name);
  if (ext === ".docx") return readDocxLines(input.data);
  if (ext === ".pdf") return readPdfLines(input.data);
  if (ext === ".txt" || ext === ".md") return readPlainTextLines(input.data);
  throw new Error(
    `Format ${ext || "(tanpa ekstensi)"} belum didukung. Gunakan .docx, .pdf, .txt, atau .md.`
  );
}

export async function extractFromDocuments(
  docs: RawDocumentInput[],
  existingProfile?: MasterProfile
): Promise<ExtractionResult> {
  const warnings: string[] = [];
  const parsedProfiles: MasterProfile[] = existingProfile
    ? [existingProfile]
    : [];
  let filesProcessed = 0;

  for (const doc of docs) {
    try {
      const lines = await readDocumentLines(doc);
      if (lines.length === 0) {
        warnings.push(
          `${doc.name}: tidak ada teks yang terbaca (kemungkinan PDF hasil scan/gambar).`
        );
        continue;
      }
      parsedProfiles.push(parseLines(lines));
      filesProcessed += 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      warnings.push(`${doc.name}: gagal dibaca (${msg})`);
    }
  }

  return {
    profile: mergeProfiles(parsedProfiles),
    warnings,
    filesProcessed,
  };
}
