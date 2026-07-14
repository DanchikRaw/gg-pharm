import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import type { PassportFields, Template } from "../types.js";
import { FIELD_LABELS } from "../types.js";

export function renderBody(template: Template, fields: PassportFields): string {
  const today = new Date().toLocaleDateString("ru-RU");
  let body = template.bodyMd.replaceAll("{{today}}", today);
  for (const [key, value] of Object.entries(fields)) {
    body = body.replaceAll(`{{${key}}}`, value || "—");
  }
  return body;
}

export async function generateApplicationPdf(opts: {
  outPath: string;
  title: string;
  bodyMd: string;
  fields: PassportFields;
}): Promise<string> {
  await fs.promises.mkdir(path.dirname(opts.outPath), { recursive: true });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 56, size: "A4" });
    const stream = fs.createWriteStream(opts.outPath);
    doc.pipe(stream);

    // pdfkit ships with Helvetica; Cyrillic needs a font with glyphs.
    // Fall back to embedding DejaVu if present, else transliterate-safe labels.
    const fontPath = findCyrillicFont();
    if (fontPath) {
      doc.font(fontPath);
    }

    doc.fontSize(18).text(opts.title, { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(stripMarkdown(opts.bodyMd), { align: "left", lineGap: 4 });
    doc.moveDown(1.5);
    doc.fontSize(11).fillColor("#444").text("Данные заявителя", { underline: true });
    doc.moveDown(0.5);
    doc.fillColor("#000");

    for (const [key, label] of Object.entries(FIELD_LABELS)) {
      const value = opts.fields[key as keyof PassportFields] || "—";
      doc.text(`${label}: ${value}`);
    }

    doc.end();
    stream.on("finish", () => resolve(opts.outPath));
    stream.on("error", reject);
  });
}

function stripMarkdown(md: string): string {
  return md
    .replace(/^#+\s*/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/_/g, "")
    .trim();
}

function findCyrillicFont(): string | null {
  const candidates = [
    process.env.PDF_FONT_PATH,
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}
