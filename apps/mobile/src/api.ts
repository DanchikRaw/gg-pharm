import { Platform } from "react-native";

/** Android emulator reaches host via 10.0.2.2; iOS simulator via localhost. */
export const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === "android" ? "http://10.0.2.2:8787" : "http://localhost:8787");

export type Template = {
  id: string;
  title: string;
  description: string;
};

export type PassportFields = {
  last_name: string;
  first_name: string;
  patronymic: string;
  birth_date: string;
  passport_series: string;
  passport_number: string;
  issued_by: string;
  issue_date: string;
  division_code: string;
  registration_address: string;
};

export type CaseDto = {
  id: string;
  templateId: string;
  status: string;
  fields: PassportFields;
  fieldConfidence: Partial<Record<keyof PassportFields, number>>;
  factifyPlanId: string | null;
  pdfUrl: string | null;
  error: string | null;
};

export const FIELD_LABELS: Record<keyof PassportFields, string> = {
  last_name: "Фамилия",
  first_name: "Имя",
  patronymic: "Отчество",
  birth_date: "Дата рождения",
  passport_series: "Серия паспорта",
  passport_number: "Номер паспорта",
  issued_by: "Кем выдан",
  issue_date: "Дата выдачи",
  division_code: "Код подразделения",
  registration_address: "Адрес регистрации",
};

async function parseJson(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export async function fetchTemplates(): Promise<Template[]> {
  const res = await fetch(`${API_BASE}/templates`);
  const data = await parseJson(res);
  return data.items;
}

export async function createCase(templateId: string, uri: string, fileName: string) {
  const form = new FormData();
  form.append("templateId", templateId);
  form.append("passport", {
    uri,
    name: fileName,
    type: "image/jpeg",
  } as any);

  const res = await fetch(`${API_BASE}/cases`, {
    method: "POST",
    body: form,
  });
  return parseJson(res) as Promise<CaseDto>;
}

export async function getCase(id: string) {
  const res = await fetch(`${API_BASE}/cases/${id}`);
  return parseJson(res) as Promise<CaseDto>;
}

export async function updateFields(id: string, fields: Partial<PassportFields>) {
  const res = await fetch(`${API_BASE}/cases/${id}/fields`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  return parseJson(res) as Promise<CaseDto>;
}

export async function finalizeCase(id: string) {
  const res = await fetch(`${API_BASE}/cases/${id}/finalize`, { method: "POST" });
  return parseJson(res) as Promise<CaseDto>;
}

export function pdfDownloadUrl(caseId: string) {
  return `${API_BASE}/cases/${caseId}/pdf`;
}
