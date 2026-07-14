import assert from "node:assert/strict";
import { describe, it } from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { generateApplicationPdf, renderBody } from "./services/pdf.js";
import { TEMPLATES } from "./templates/catalog.js";
import type { PassportFields } from "./types.js";

const sample: PassportFields = {
  last_name: "Иванов",
  first_name: "Иван",
  patronymic: "Иванович",
  birth_date: "12.03.1990",
  passport_series: "4010",
  passport_number: "123456",
  issued_by: "ГУ МВД",
  issue_date: "15.05.2014",
  division_code: "780-001",
  registration_address: "Санкт-Петербург",
};

describe("pdf helpers", () => {
  it("substitutes template placeholders", () => {
    const body = renderBody(TEMPLATES[0], sample);
    assert.match(body, /Иванов/);
    assert.match(body, /4010/);
    assert.doesNotMatch(body, /\{\{last_name\}\}/);
  });

  it("writes a non-empty pdf file", async () => {
    const out = path.join(os.tmpdir(), `passport-mvp-${Date.now()}.pdf`);
    await generateApplicationPdf({
      outPath: out,
      title: TEMPLATES[0].title,
      bodyMd: renderBody(TEMPLATES[0], sample),
      fields: sample,
    });
    const stat = fs.statSync(out);
    assert.ok(stat.size > 500);
    fs.unlinkSync(out);
  });
});
