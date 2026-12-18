"use client";

import { useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ENV_API_URLS, type ApiEnv } from "@/lib/api/config";
import { ApiError } from "@/lib/api/http";
import { signInAdmin } from "@/lib/api/services/session";
import { cn } from "@/lib/cn";
import { useSessionStore } from "@/stores/session-store";

export function AdminLogin({ initialError = null }: { initialError?: string | null } = {}) {
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const setApiEnv = useSessionStore((s) => s.setApiEnv);
  const setSessionError = useSessionStore((s) => s.setSessionError);
  const markSignedIn = useSessionStore((s) => s.markSignedIn);

  const [email, setEmail] = useState("");
  const [authMethod, setAuthMethod] = useState<"pin" | "password">("pin");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSessionError(null);
    if (!email.trim() || !secret.trim()) {
      setError("Enter your admin email and credential.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await signInAdmin({
        email,
        ...(authMethod === "pin" ? { pin: secret } : { password: secret }),
      });
      markSignedIn(result.admin);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const envs: { value: ApiEnv; label: string }[] = [
    { value: "staging", label: "Staging" },
    { value: "production", label: "Production" },
  ];

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-6 sm:py-10">
      <div className="w-full max-w-105 rounded-card border border-border bg-surface p-5 shadow-card sm:p-7">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-card bg-lav text-brand">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-h4 font-medium text-fg">Savant Ops</h1>
            <p className="text-caption text-fg-muted">Administrator sign-in</p>
          </div>
        </div>

        {ENV_API_URLS.staging && ENV_API_URLS.production && (
          <div className="mt-6">
            <div
              role="group"
              aria-label="Environment"
              className="grid grid-cols-2 gap-1.5 rounded-control bg-muted p-1"
            >
              {envs.map((item) => {
                const active = apiEnv === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setApiEnv(item.value);
                      setError(null);
                    }}
                    className={cn(
                      "h-8 rounded-card text-ui font-medium transition-colors",
                      active && item.value === "production" && "bg-danger text-white",
                      active && item.value === "staging" && "bg-surface text-fg shadow-xs",
                      !active && "text-fg-muted hover:text-fg",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-ui font-medium text-fg">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@savantgigs.com"
              className="mt-1.5 h-10.5 w-full rounded-control border border-border bg-surface px-3 text-body text-fg outline-none focus:border-brand sm:h-control sm:text-ui"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="admin-secret" className="text-ui font-medium text-fg">
                {authMethod === "pin" ? "4-digit PIN" : "Password"}
              </label>
              <button
                type="button"
                onClick={() => {
                  setAuthMethod(authMethod === "pin" ? "password" : "pin");
                  setSecret("");
                }}
                className="text-caption font-medium text-brand hover:underline"
              >
                Use {authMethod === "pin" ? "password" : "PIN"} instead
              </button>
            </div>
            <input
              id="admin-secret"
              type="password"
              inputMode={authMethod === "pin" ? "numeric" : "text"}
              maxLength={authMethod === "pin" ? 4 : 128}
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder={authMethod === "pin" ? "••••" : "Enter password"}
              className="mt-1.5 h-10.5 w-full rounded-control border border-border bg-surface px-3 text-body text-fg outline-none focus:border-brand sm:h-control sm:text-ui"
            />
          </div>

          {(error ?? initialError) && (
            <div className="rounded-card bg-danger-bg px-3 py-2.5 text-caption text-danger">
              {error ?? initialError}
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>
    </div>
  );
}
