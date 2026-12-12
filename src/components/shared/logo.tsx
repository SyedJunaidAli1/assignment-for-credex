import Link from "next/link";
import { Coins } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2 text-base font-semibold tracking-tight text-foreground",
        className,
      )}
      aria-label="TokenWise home"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Coins className="h-4.5 w-4.5" aria-hidden />
      </span>
      Token<span className="text-primary">Wise</span>
    </Link>
  );
}
