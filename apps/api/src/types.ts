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

export type FieldKey = keyof PassportFields;

export type Template = {
  id: string;
  title: string;
  description: string;
  /** Factify workflow id when real mode is enabled */
  factifyWorkflowId?: string;
  bodyMd: string;
};

export type CaseStatus =
  | "uploading"
  | "extracting"
  | "ready"
  | "finalizing"
  | "done"
  | "error";

export type CaseRecord = {
  id: string;
  templateId: string;
  status: CaseStatus;
  fields: PassportFields;
  fieldConfidence: Partial<Record<FieldKey, number>>;
  passportPath: string | null;
  pdfPath: string | null;
  factifyPlanId: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
};

export const EMPTY_FIELDS: PassportFields = {
  last_name: "",
  first_name: "",
  patronymic: "",
  birth_date: "",
  passport_series: "",
  passport_number: "",
  issued_by: "",
  issue_date: "",
  division_code: "",
  registration_address: "",
};

export const FIELD_LABELS: Record<FieldKey, string> = {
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
