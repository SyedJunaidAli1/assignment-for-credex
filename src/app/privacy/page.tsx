import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How TokenWise handles your data.",
};

/** Phase 1 draft — finalize before launch once database/email flows ship. */
export default function PrivacyPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Draft — this page will be finalized before the public launch, once
        report storage and email capture are live.
      </p>
      <div className="mt-8 space-y-6 text-muted-foreground">
        <div>
          <h2 className="font-semibold text-foreground">What we collect</h2>
          <p className="mt-2 leading-relaxed">
            The landing page currently collects no personal data. When the
            analyzer ships, workload inputs will be kept in your browser
            while you edit them. If you choose to save a report, we will
            store the report and the email address you provide so we can
            send you the report link.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-foreground">Public reports</h2>
          <p className="mt-2 leading-relaxed">
            Saved reports are accessible via a public link. Public reports
            will never display your email address or company details.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-foreground">API keys</h2>
          <p className="mt-2 leading-relaxed">
            TokenWise never asks for your LLM provider API keys.
          </p>
        </div>
      </div>
    </section>
  );
}
