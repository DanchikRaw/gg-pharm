import { v4 as uuid } from "uuid";
import {
  EMPTY_FIELDS,
  type CaseRecord,
  type CaseStatus,
  type FieldKey,
  type PassportFields,
} from "../types.js";

const cases = new Map<string, CaseRecord>();

export function createCase(templateId: string): CaseRecord {
  const now = new Date().toISOString();
  const record: CaseRecord = {
    id: uuid(),
    templateId,
    status: "uploading",
    fields: { ...EMPTY_FIELDS },
    fieldConfidence: {},
    passportPath: null,
    pdfPath: null,
    factifyPlanId: null,
    error: null,
    createdAt: now,
    updatedAt: now,
  };
  cases.set(record.id, record);
  return record;
}

export function getCase(id: string): CaseRecord | undefined {
  return cases.get(id);
}

export function updateCase(
  id: string,
  patch: Partial<
    Omit<CaseRecord, "id" | "createdAt" | "fields" | "fieldConfidence">
  > & {
    status?: CaseStatus;
    fields?: Partial<PassportFields>;
    fieldConfidence?: Partial<Record<FieldKey, number>>;
  }
): CaseRecord {
  const current = cases.get(id);
  if (!current) throw new Error(`Case ${id} not found`);

  const next: CaseRecord = {
    ...current,
    ...patch,
    fields: { ...current.fields, ...(patch.fields || {}) },
    fieldConfidence: {
      ...current.fieldConfidence,
      ...(patch.fieldConfidence || {}),
    },
    updatedAt: new Date().toISOString(),
  };
  cases.set(id, next);
  return next;
}

export function toPublicCase(record: CaseRecord) {
  return {
    id: record.id,
    templateId: record.templateId,
    status: record.status,
    fields: record.fields,
    fieldConfidence: record.fieldConfidence,
    factifyPlanId: record.factifyPlanId,
    pdfUrl: record.pdfPath ? `/cases/${record.id}/pdf` : null,
    error: record.error,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
