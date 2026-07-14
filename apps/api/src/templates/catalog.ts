import type { Template } from "../types.js";

const PASSPORT_PLACEHOLDERS = `
**Заявитель:** {{last_name}} {{first_name}} {{patronymic}}

Дата рождения: {{birth_date}}  
Паспорт: {{passport_series}} {{passport_number}}  
Выдан: {{issued_by}}, {{issue_date}}, код {{division_code}}  
Адрес регистрации: {{registration_address}}
`.trim();

export const TEMPLATES: Template[] = [
  {
    id: "foreign-passport",
    title: "Заявление на загранпаспорт",
    description: "Простое заявление с данными из паспорта РФ",
    factifyWorkflowId: process.env.FACTIFY_WORKFLOW_FOREIGN_PASSPORT,
    bodyMd: `
# Заявление

Прошу выдать мне заграничный паспорт гражданина Российской Федерации.

${PASSPORT_PLACEHOLDERS}

Дата подачи: {{today}}
`.trim(),
  },
  {
    id: "residence-registration",
    title: "Заявление о регистрации по месту жительства",
    description: "Заявление для органов регистрационного учёта",
    factifyWorkflowId: process.env.FACTIFY_WORKFLOW_RESIDENCE,
    bodyMd: `
# Заявление

Прошу зарегистрировать меня по месту жительства.

${PASSPORT_PLACEHOLDERS}

Дата подачи: {{today}}
`.trim(),
  },
  {
    id: "bank-account",
    title: "Заявление на открытие счёта",
    description: "Шаблон для банка (демо)",
    factifyWorkflowId: process.env.FACTIFY_WORKFLOW_BANK,
    bodyMd: `
# Заявление на открытие банковского счёта

Прошу открыть счёт на моё имя.

${PASSPORT_PLACEHOLDERS}

Дата подачи: {{today}}
`.trim(),
  },
];

export function getTemplate(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
