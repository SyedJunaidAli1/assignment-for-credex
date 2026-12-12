CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" uuid NOT NULL,
	"email" text NOT NULL,
	"company_name" text,
	"job_role" text,
	"monthly_spend_band" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" text NOT NULL,
	"current_monthly_cost" numeric(14, 2) NOT NULL,
	"optimized_monthly_cost" numeric(14, 2) NOT NULL,
	"monthly_savings" numeric(14, 2) NOT NULL,
	"annual_savings" numeric(14, 2) NOT NULL,
	"savings_percentage" numeric(6, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_public_id_unique" UNIQUE("public_id")
);
--> statement-breakpoint
CREATE TABLE "workload_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"monthly_requests" bigint NOT NULL,
	"input_tokens" integer NOT NULL,
	"output_tokens" integer NOT NULL,
	"task_type" text NOT NULL,
	"quality_requirement" text NOT NULL,
	"repeated_prefix_percentage" numeric(5, 2) NOT NULL,
	"batch_eligible_percentage" numeric(5, 2) NOT NULL,
	"calculation_data" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workload_lines" ADD CONSTRAINT "workload_lines_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "leads_report_id_idx" ON "leads" USING btree ("report_id");--> statement-breakpoint
CREATE INDEX "leads_email_idx" ON "leads" USING btree ("email");--> statement-breakpoint
CREATE INDEX "reports_public_id_idx" ON "reports" USING btree ("public_id");--> statement-breakpoint
CREATE INDEX "reports_created_at_idx" ON "reports" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "workload_lines_report_id_idx" ON "workload_lines" USING btree ("report_id");