import {
  bigint,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * TokenWise schema (Neon PostgreSQL via Drizzle).
 *
 * Financial values use `numeric` to avoid floating-point storage.
 * `provider`, `model`, `taskType`, and `qualityRequirement` are text here
 * and validated with Zod at the API boundary (see src/lib/validation),
 * so the catalog can evolve without migrations.
 */

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Unguessable public identifier used in /reports/[publicId]. */
    publicId: text("public_id").notNull().unique(),
    currentMonthlyCost: numeric("current_monthly_cost", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    optimizedMonthlyCost: numeric("optimized_monthly_cost", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    monthlySavings: numeric("monthly_savings", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    annualSavings: numeric("annual_savings", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    savingsPercentage: numeric("savings_percentage", {
      precision: 6,
      scale: 2,
      mode: "number",
    }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("reports_public_id_idx").on(table.publicId),
    index("reports_created_at_idx").on(table.createdAt),
  ],
);

export const workloadLines = pgTable(
  "workload_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    monthlyRequests: bigint("monthly_requests", { mode: "number" }).notNull(),
    inputTokens: integer("input_tokens").notNull(),
    outputTokens: integer("output_tokens").notNull(),
    taskType: text("task_type").notNull(),
    qualityRequirement: text("quality_requirement").notNull(),
    repeatedPrefixPercentage: numeric("repeated_prefix_percentage", {
      precision: 5,
      scale: 2,
      mode: "number",
    }).notNull(),
    batchEligiblePercentage: numeric("batch_eligible_percentage", {
      precision: 5,
      scale: 2,
      mode: "number",
    }).notNull(),
    /** Full per-line calculation result (cost-engine output), if any. */
    calculationData: jsonb("calculation_data"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("workload_lines_report_id_idx").on(table.reportId),
  ],
);

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    companyName: text("company_name"),
    jobRole: text("job_role"),
    monthlySpendBand: text("monthly_spend_band"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("leads_report_id_idx").on(table.reportId),
    index("leads_email_idx").on(table.email),
  ],
);

export type Report = typeof reports.$inferSelect;
export type NewReport = typeof reports.$inferInsert;
export type WorkloadLine = typeof workloadLines.$inferSelect;
export type NewWorkloadLine = typeof workloadLines.$inferInsert;
export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;
