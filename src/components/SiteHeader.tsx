"use client";

import { LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PROJECT_META } from "@/config/cloudwise";
import { cn } from "@/lib/format";

const NAV_ITEMS = [
  { href: "/", label: "Workbench" },
  { href: "/scenarios", label: "Scenarios" },
  { href: "/compare", label: "Compare" },
  { href: "/how-we-decide", label: "How We Decide" },
  { href: "/api-docs", label: "API Docs" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<string | null>(null);

  const onLoginPage = pathname === "/login";

  useEffect(() => {
    if (onLoginPage) {
      setActiveUser(null);
      return;
    }
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setActiveUser(d?.authenticated ? d.user : null))
      .catch(() => setActiveUser(null));
  }, [onLoginPage, pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setActiveUser(null);
    setMobileOpen(false);
    toast.success("Signed out");
    router.push("/login");
    router.refresh();
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/scenarios") return pathname === "/scenarios" || pathname.startsWith("/scenario/");
    return pathname.startsWith(href);
  };

  if (onLoginPage) {
    return (
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b border-rule">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <span className="inline-flex items-center justify-center w-7 h-7 bg-pine text-paper font-serif text-base font-medium rounded-[2px] tracking-tight">
              C
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-[21px] font-medium tracking-tight text-ink leading-none">
                CloudWise
              </span>
              <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted border-l border-rule-strong pl-2">
                ABES Cloud
              </span>
            </div>
          </div>
          <Link
            href="/health"
            target="_blank"
            className="font-mono text-[10px] tracking-[0.08em] uppercase text-pine bg-pine-wash border border-pine/20 px-2 py-1 rounded-[2px] hover:bg-pine hover:text-paper transition-colors"
          >
            /health
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b border-rule">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Brand Masthead */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <span className="inline-flex items-center justify-center w-7 h-7 bg-pine text-paper font-serif text-base font-medium rounded-[2px] tracking-tight">
            C
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-[21px] font-medium tracking-tight text-ink leading-none">
              CloudWise
            </span>
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted border-l border-rule-strong pl-2">
              ABES Cloud
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative px-3 py-1.5 text-[13px] font-medium transition-colors rounded-[2px]",
                  active
                    ? "text-pine bg-pine-wash"
                    : "text-ink-soft hover:text-ink hover:bg-ledger"
                )}
              >
                {item.label}
                {active && (
                  <span className="absolute left-3 right-3 -bottom-[11px] h-[2px] bg-pine" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Course / Session / Health */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {activeUser && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.06em] text-ink-soft hover:text-vermilion border border-rule hover:border-vermilion/40 bg-sheet px-2 py-1 rounded-[2px] transition-colors cursor-pointer"
              title="Sign out"
            >
              <span>{activeUser}</span>
              <LogOut className="w-3 h-3" />
            </button>
          )}
          <span className="font-mono text-[10px] tracking-[0.08em] uppercase text-ink-muted border border-rule bg-sheet px-2 py-1 rounded-[2px]">
            {PROJECT_META.courseCode} · {PROJECT_META.section}
          </span>
          <Link
            href="/health"
            target="_blank"
            className="font-mono text-[10px] tracking-[0.08em] uppercase text-pine bg-pine-wash border border-pine/20 px-2 py-1 rounded-[2px] hover:bg-pine hover:text-paper transition-colors"
            title="Inspect mandatory /health JSON endpoint"
          >
            /health
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-1.5 text-ink border border-rule rounded-[2px] bg-sheet"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-rule bg-sheet px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "block px-3 py-2 text-sm font-medium rounded-[2px]",
                isActive(item.href) ? "bg-pine-wash text-pine" : "text-ink-soft hover:bg-ledger"
              )}
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 mt-2 border-t border-rule flex items-center justify-between text-[11px] font-mono text-ink-muted">
            {activeUser ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-vermilion cursor-pointer"
              >
                <LogOut className="w-3 h-3" /> Sign out ({activeUser})
              </button>
            ) : (
              <span>{PROJECT_META.rollNo}</span>
            )}
            <Link href="/health" target="_blank" className="text-pine underline">
              GET /health
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
