import type { PassportFields, Template } from "../types.js";

export type FactifyMode = "mock" | "live";

export function getFactifyMode(): FactifyMode {
  return process.env.FACTIFY_API_KEY ? "live" : "mock";
}

/**
 * Thin Factify client for plan open / bind / lock.
 * Live calls use REST; without a key the BFF stays in mock mode.
 *
 * Note: passport image ingestion via plan submissions depends on Factify
 * upload APIs available to your org. MVP binds operator-declared facts
 * from locally extracted fields, then locks the plan for body_md_resolved.
 */
export class FactifyClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(apiKey = process.env.FACTIFY_API_KEY || "", baseUrl = process.env.FACTIFY_BASE_URL || "https://api.factify.com") {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  enabled() {
    return Boolean(this.apiKey);
  }

  async openPlan(workflowId: string, name: string) {
    return this.request("POST", "/v1/plans", { workflow_id: workflowId, name });
  }

  async getPlan(planId: string) {
    return this.request("GET", `/v1/plans/${planId}`);
  }

  async bindFact(planId: string, rubricId: string, value: string, fixed = true) {
    return this.request("POST", `/v1/plans/${planId}/facts/${rubricId}/binding`, {
      value,
      fixed,
    });
  }

  async lockPlan(planId: string) {
    return this.request("POST", `/v1/plans/${planId}/lock`);
  }

  /**
   * After extraction/edit: open plan (if needed), bind fields by slot_name → rubric_id, lock.
   * Returns body_md_resolved when lock succeeds.
   */
  async syncCaseToFactify(opts: {
    template: Template;
    fields: PassportFields;
    existingPlanId?: string | null;
  }): Promise<{ planId: string; bodyMdResolved: string | null }> {
    if (!this.enabled()) {
      throw new Error("Factify API key is not configured");
    }
    if (!opts.template.factifyWorkflowId) {
      throw new Error(`Template ${opts.template.id} has no Factify workflow id`);
    }

    let planId = opts.existingPlanId || "";
    let plan: any;

    if (!planId) {
      plan = await this.openPlan(
        opts.template.factifyWorkflowId,
        `${opts.template.title} ${new Date().toISOString()}`
      );
      planId = plan.id;
    } else {
      plan = await this.getPlan(planId);
    }

    const slots: Array<{ rubric_id: string; slot_name?: string }> = plan.claim_slots || [];
    for (const [slot, value] of Object.entries(opts.fields)) {
      const match = slots.find((s) => s.slot_name === slot);
      if (!match?.rubric_id || !value) continue;
      await this.bindFact(planId, match.rubric_id, value, true);
    }

    const locked = await this.lockPlan(planId);
    return {
      planId,
      bodyMdResolved: locked.body_md_resolved ?? null,
    };
  }

  private async request(method: string, path: string, body?: unknown) {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text };
    }

    if (!res.ok) {
      const detail = data?.detail || data?.title || text || res.statusText;
      throw new Error(`Factify ${method} ${path} failed (${res.status}): ${detail}`);
    }
    return data;
  }
}
