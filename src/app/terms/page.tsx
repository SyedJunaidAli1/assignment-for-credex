import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms governing your use of TokenWise.",
};

/** Phase 1 draft — finalize before launch once database/email flows ship. */
export default function TermsPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">
        Terms of service
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Draft — this page will be finalized before the public launch.
      </p>
      <div className="mt-8 space-y-6 text-muted-foreground">
        <div>
          <h2 className="font-semibold text-foreground">Estimates, not guarantees</h2>
          <p className="mt-2 leading-relaxed">
            TokenWise reports are planning estimates based on published
            pricing and the assumptions shown in each report. They are not
            a guarantee of savings. Validate any model change on your own
            traffic before switching production workloads.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-foreground">Acceptable use</h2>
          <p className="mt-2 leading-relaxed">
            Don&apos;t abuse the service, attempt to disrupt it, or submit
            content you don&apos;t have the right to submit. We may rate-limit
            or block abusive traffic.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-foreground">No warranty</h2>
          <p className="mt-2 leading-relaxed">
            TokenWise is provided &ldquo;as is&rdquo; without warranties of
            any kind. Pricing data changes frequently; check official
            provider pricing before making purchasing decisions.
          </p>
        </div>
      </div>
    </section>
  );
}
