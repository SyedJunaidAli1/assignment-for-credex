import Link from "next/link";

import { Logo } from "@/components/shared/logo";

export function SiteFooter() {
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm space-y-3">
          <Logo />
          <p className="text-sm text-muted-foreground">
            TokenWise analyzes LLM workloads, recommends cost-efficient
            alternatives, and shows what you could save each month. No
            account needed.
          </p>
        </div>
        <nav
          className="flex gap-16 text-sm"
          aria-label="Footer"
        >
          <div className="flex flex-col gap-2.5">
            <span className="font-medium text-foreground">Product</span>
            <Link
              href="/#how-it-works"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              How it works
            </Link>
            <Link
              href="/#features"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Features
            </Link>
            <Link
              href="/analyze"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Analyze my costs
            </Link>
          </div>
          <div className="flex flex-col gap-2.5">
            <span className="font-medium text-foreground">Legal</span>
            <Link
              href="/privacy"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Privacy policy
            </Link>
            <Link
              href="/terms"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Terms of service
            </Link>
          </div>
        </nav>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
          <span>
            © {new Date().getFullYear()} TokenWise. All rights reserved.
          </span>
          <span>
            Example figures on this site are illustrative. Pricing is
            sourced from official provider pages.
          </span>
        </div>
      </div>
    </footer>
  );
}
