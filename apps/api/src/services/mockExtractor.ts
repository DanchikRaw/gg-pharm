import type { FieldKey, PassportFields } from "../types.js";

/**
 * Deterministic demo extractor for MVP without Factify credentials.
 * In production this is replaced by Factify plan submission + claim slots.
 */
export async function extractPassportMock(
  _imagePath: string
): Promise<{ fields: PassportFields; confidence: Partial<Record<FieldKey, number>> }> {
  await sleep(1200);

  return {
    fields: {
      last_name: "Иванов",
      first_name: "Иван",
      patronymic: "Иванович",
      birth_date: "12.03.1990",
      passport_series: "4010",
      passport_number: "123456",
      issued_by: "ГУ МВД РОССИИ ПО Г. САНКТ-ПЕТЕРБУРГУ",
      issue_date: "15.05.2014",
      division_code: "780-001",
      registration_address: "г. Санкт-Петербург, Невский пр., д. 1, кв. 10",
    },
    confidence: {
      last_name: 92,
      first_name: 94,
      patronymic: 88,
      birth_date: 90,
      passport_series: 96,
      passport_number: 95,
      issued_by: 78,
      issue_date: 89,
      division_code: 91,
      registration_address: 72,
    },
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
