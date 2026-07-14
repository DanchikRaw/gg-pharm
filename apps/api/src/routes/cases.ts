import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { TEMPLATES, getTemplate } from "../templates/catalog.js";
import {
  createCase,
  getCase,
  toPublicCase,
  updateCase,
} from "../services/caseStore.js";
import { extractPassportMock } from "../services/mockExtractor.js";
import { FactifyClient, getFactifyMode } from "../services/factify.js";
import { generateApplicationPdf, renderBody } from "../services/pdf.js";
import type { PassportFields } from "../types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadRoot = path.resolve(__dirname, "../../storage/uploads");
const pdfRoot = path.resolve(__dirname, "../../storage/pdfs");

fs.mkdirSync(uploadRoot, { recursive: true });
fs.mkdirSync(pdfRoot, { recursive: true });

const upload = multer({
  dest: uploadRoot,
  limits: { fileSize: 12 * 1024 * 1024 },
});

export const casesRouter = Router();

casesRouter.get("/health", (_req, res) => {
  res.json({
    ok: true,
    factifyMode: getFactifyMode(),
  });
});

casesRouter.get("/templates", (_req, res) => {
  res.json({
    items: TEMPLATES.map(({ id, title, description }) => ({
      id,
      title,
      description,
    })),
  });
});

casesRouter.post("/cases", upload.single("passport"), async (req, res) => {
  try {
    const templateId = String(req.body.templateId || "");
    const template = getTemplate(templateId);
    if (!template) {
      res.status(400).json({ error: "Unknown templateId" });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "passport file is required" });
      return;
    }

    const record = createCase(templateId);
    const ext = path.extname(req.file.originalname || "") || ".jpg";
    const finalPath = path.join(uploadRoot, `${record.id}${ext}`);
    fs.renameSync(req.file.path, finalPath);

    updateCase(record.id, {
      status: "extracting",
      passportPath: finalPath,
    });

    // Async extraction so client can poll
    void processExtraction(record.id).catch((err) => {
      updateCase(record.id, {
        status: "error",
        error: err instanceof Error ? err.message : String(err),
      });
    });

    res.status(201).json(toPublicCase(getCase(record.id)!));
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Failed to create case",
    });
  }
});

casesRouter.get("/cases/:id", (req, res) => {
  const record = getCase(req.params.id);
  if (!record) {
    res.status(404).json({ error: "Case not found" });
    return;
  }
  res.json(toPublicCase(record));
});

casesRouter.patch("/cases/:id/fields", (req, res) => {
  const record = getCase(req.params.id);
  if (!record) {
    res.status(404).json({ error: "Case not found" });
    return;
  }
  if (record.status === "done" || record.status === "finalizing") {
    res.status(409).json({ error: "Case is already finalized" });
    return;
  }

  const fields = (req.body?.fields || {}) as Partial<PassportFields>;
  const updated = updateCase(record.id, { fields, status: "ready" });
  res.json(toPublicCase(updated));
});

casesRouter.post("/cases/:id/finalize", async (req, res) => {
  const record = getCase(req.params.id);
  if (!record) {
    res.status(404).json({ error: "Case not found" });
    return;
  }
  if (record.status !== "ready" && record.status !== "done") {
    res.status(409).json({
      error: `Case is not ready (status=${record.status})`,
    });
    return;
  }

  try {
    updateCase(record.id, { status: "finalizing", error: null });
    const template = getTemplate(record.templateId)!;
    let bodyMd = renderBody(template, record.fields);
    let planId = record.factifyPlanId;

    const factify = new FactifyClient();
    if (factify.enabled() && template.factifyWorkflowId) {
      const synced = await factify.syncCaseToFactify({
        template,
        fields: record.fields,
        existingPlanId: record.factifyPlanId,
      });
      planId = synced.planId;
      if (synced.bodyMdResolved) {
        bodyMd = synced.bodyMdResolved;
      }
    }

    const pdfPath = path.join(pdfRoot, `${record.id}.pdf`);
    await generateApplicationPdf({
      outPath: pdfPath,
      title: template.title,
      bodyMd,
      fields: record.fields,
    });

    const updated = updateCase(record.id, {
      status: "done",
      pdfPath,
      factifyPlanId: planId,
    });
    res.json(toPublicCase(updated));
  } catch (err) {
    updateCase(record.id, {
      status: "ready",
      error: err instanceof Error ? err.message : String(err),
    });
    res.status(500).json({
      error: err instanceof Error ? err.message : "Finalize failed",
    });
  }
});

casesRouter.get("/cases/:id/pdf", (req, res) => {
  const record = getCase(req.params.id);
  if (!record?.pdfPath || !fs.existsSync(record.pdfPath)) {
    res.status(404).json({ error: "PDF not ready" });
    return;
  }
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `inline; filename="application-${record.id}.pdf"`
  );
  fs.createReadStream(record.pdfPath).pipe(res);
});

async function processExtraction(caseId: string) {
  const record = getCase(caseId);
  if (!record?.passportPath) return;

  // MVP: mock OCR. Swap to Factify submission pipeline when available for images.
  const extracted = await extractPassportMock(record.passportPath);
  updateCase(caseId, {
    status: "ready",
    fields: extracted.fields,
    fieldConfidence: extracted.confidence,
  });
}
