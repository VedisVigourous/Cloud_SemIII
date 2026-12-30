"use client";

import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { PROJECT_META } from "@/config/cloudwise";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Invalid username or password.");
        return;
      }
      toast.success(`Welcome back, ${data.user}`);
      const safeTarget = nextPath.startsWith("/") ? nextPath : "/";
      router.push(safeTarget);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12 ledger-grid-bg">
      <div className="w-full max-w-[440px] bg-sheet border border-rule border-t-[3px] border-t-pine rounded-[2px] p-7 sm:p-8 space-y-6">
        {/* Header */}
        <div className="space-y-2 border-b border-rule pb-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 bg-pine text-paper font-serif text-lg font-medium rounded-[2px]">
              C
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-pine font-medium">
              {PROJECT_META.courseCode} · {PROJECT_META.section} · Access Gate
            </span>
          </div>
          <h1 className="font-serif text-[32px] font-medium tracking-tight text-ink leading-tight pt-1">
            Sign in to <span className="italic text-pine">CloudWise</span>
          </h1>
          <p className="text-[13px] text-ink-soft leading-relaxed">
            Enter your account credentials to open the ABES Cloud cost advisor, saved scenarios, and elasticity simulator.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="cw-username"
              className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted"
            >
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="cw-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full bg-paper border border-rule-strong rounded-[2px] pl-9 pr-3 py-2.5 text-[14px] text-ink focus:outline-none focus:border-pine"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cw-password"
              className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="cw-password"
                name="password"
                type={showPass ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-paper border border-rule-strong rounded-[2px] pl-9 pr-10 py-2.5 text-[14px] text-ink focus:outline-none focus:border-pine"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
                aria-label={showPass ? "Hide password" : "Show password"}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-vermilion-wash border border-vermilion/30 text-vermilion text-[12px] px-3 py-2 rounded-[2px] font-medium"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 bg-pine hover:bg-pine-dark text-paper font-medium text-[14px] py-2.5 rounded-[2px] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Footer metadata */}
        <div className="pt-4 border-t border-rule flex items-center justify-between text-[11px] font-mono text-ink-muted">
          <span>Stateless HMAC Session</span>
          <span>Roll {PROJECT_META.rollNo}</span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-140px)] flex items-center justify-center font-mono text-xs text-ink-muted">
          Loading sign-in...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
