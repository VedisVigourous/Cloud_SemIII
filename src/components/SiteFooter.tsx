import Link from "next/link";
import { PROJECT_META } from "@/config/cloudwise";

export function SiteFooter() {
  return (
    <footer className="border-t border-rule bg-ledger/60 mt-16">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-ink-muted">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-ink">
            <span className="font-serif text-base font-medium">CloudWise</span>
            <span className="text-rule-strong">·</span>
            <span className="font-mono text-[11px]">
              Problem {PROJECT_META.problemNumber} ({PROJECT_META.courseCode})
            </span>
          </div>
          <p>
            Built by <span className="text-ink font-medium">{PROJECT_META.studentName}</span> (
            <span className="font-mono">{PROJECT_META.rollNo}</span>, {PROJECT_META.section}). All
            ABES Cloud rates are simulated; zero real money is charged.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px]">
          <Link href="/how-we-decide" className="hover:text-pine transition-colors">
            Rate Card &amp; Rules
          </Link>
          <Link href="/api-docs" className="hover:text-pine transition-colors">
            REST API
          </Link>
          <Link href="/health" target="_blank" className="hover:text-pine transition-colors">
            /health
          </Link>
          <a
            href={PROJECT_META.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="hover:text-pine transition-colors"
          >
            GitHub Repo ↗
          </a>
        </div>
      </div>
    </footer>
  );
}
