"use client";

import { useState, type FormEvent } from "react";
import { useCan } from "@/components/session/session-provider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { useApi } from "@/hooks/use-api";
import { api, type CountryPricingSettings } from "@/lib/api";
import { ApiError } from "@/lib/api/http";
import { useDataStore } from "@/stores/data-store";

const subunitsToMajor = (subunits: string | null | undefined): string => {
  if (!subunits) return "";
  const n = Number(subunits);
  return Number.isFinite(n) ? String(n / 100) : "";
};

const majorToSubunits = (major: string): string => {
  const trimmed = major.trim();
  if (!trimmed) return "0";
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0) throw new Error("Amounts must be 0 or greater.");
  return String(Math.round(n * 100));
};

export function PricingSettings() {
  const canEdit = useCan("pricing.manage");
  const invalidate = useDataStore((s) => s.invalidate);
  const { data, error, refetch } = useApi(() => api.settings.listPricingSettings());
  const [selectedCountry, setSelectedCountry] = useState("NG");

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <Skeleton className="h-96" />;

  const active = data.find((c) => c.country === selectedCountry) ?? data[0];
  if (!active) return null;

  return (
    <div className="space-y-6">
      {data.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {data.map((c) => (
            <Button
              key={c.country}
              variant={c.country === active.country ? "primary" : "neutral"}
              size="md"
              onClick={() => setSelectedCountry(c.country)}
            >
              {c.country} ({c.currency})
            </Button>
          ))}
        </div>
      )}
      <CountryPricingForm
        key={active.country}
        settings={active}
        canEdit={canEdit}
        onSaved={() => {
          invalidate();
          refetch();
        }}
      />
    </div>
  );
}

function CountryPricingForm({
  settings,
  canEdit,
  onSaved,
}: {
  settings: CountryPricingSettings;
  canEdit: boolean;
  onSaved: () => void;
}) {
  const [standardPct, setStandardPct] = useState(String(settings.standardCommissionBps / 100));
  const [elitePct, setElitePct] = useState(String(settings.proEliteCommissionBps / 100));
  const [certifiedPct, setCertifiedPct] = useState(String(settings.certifiedCommissionBps / 100));
  const [lateFee, setLateFee] = useState(subunitsToMajor(settings.lateCancellationFeeSubunits));
  const [stepUpThreshold, setStepUpThreshold] = useState(subunitsToMajor(settings.stepUpPayoutThresholdSubunits));
  const [enforceLimits, setEnforceLimits] = useState(settings.enforceKycSpendingLimits);
  const [autoReleaseHours, setAutoReleaseHours] = useState(String(settings.autoReleaseHours ?? 72));
  const [disputeEvidenceHours, setDisputeEvidenceHours] = useState(String(settings.disputeEvidenceHours ?? 48));
  const [dualApprovalThreshold, setDualApprovalThreshold] = useState(
    subunitsToMajor(settings.disputeDualApprovalThresholdSubunits),
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [syncedSettings, setSyncedSettings] = useState(settings);
  if (settings !== syncedSettings) {
    setSyncedSettings(settings);
    setStandardPct(String(settings.standardCommissionBps / 100));
    setElitePct(String(settings.proEliteCommissionBps / 100));
    setCertifiedPct(String(settings.certifiedCommissionBps / 100));
    setLateFee(subunitsToMajor(settings.lateCancellationFeeSubunits));
    setStepUpThreshold(subunitsToMajor(settings.stepUpPayoutThresholdSubunits));
    setEnforceLimits(settings.enforceKycSpendingLimits);
    setAutoReleaseHours(String(settings.autoReleaseHours ?? 72));
    setDisputeEvidenceHours(String(settings.disputeEvidenceHours ?? 48));
    setDualApprovalThreshold(subunitsToMajor(settings.disputeDualApprovalThresholdSubunits));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const toBps = (pctStr: string) => {
        const n = Number(pctStr);
        if (!Number.isFinite(n) || n < 0 || n > 50) throw new Error("Commission must be between 0% and 50%.");
        return Math.round(n * 100);
      };

      const parsedAutoRelease = Math.round(Number(autoReleaseHours));
      if (!Number.isFinite(parsedAutoRelease) || parsedAutoRelease < 12 || parsedAutoRelease > 336) {
        throw new Error("Auto-release window must be between 12 and 336 hours.");
      }
      const parsedEvidence = Math.round(Number(disputeEvidenceHours));
      if (!Number.isFinite(parsedEvidence) || parsedEvidence < 12 || parsedEvidence > 168) {
        throw new Error("Dispute evidence window must be between 12 and 168 hours.");
      }

      await api.settings.updateCountryPricingSettings(settings.country, {
        standardCommissionBps: toBps(standardPct),
        proEliteCommissionBps: toBps(elitePct),
        certifiedCommissionBps: toBps(certifiedPct),
        lateCancellationFeeSubunits: majorToSubunits(lateFee),
        stepUpPayoutThresholdSubunits: stepUpThreshold.trim() ? majorToSubunits(stepUpThreshold) : null,
        enforceKycSpendingLimits: enforceLimits,
        autoReleaseHours: parsedAutoRelease,
        disputeEvidenceHours: parsedEvidence,
        disputeDualApprovalThresholdSubunits: dualApprovalThreshold.trim()
          ? majorToSubunits(dualApprovalThreshold)
          : null,
      });
      setFeedback({ kind: "ok", text: `Saved ${settings.country} settings. Changes are live immediately.` });
      onSaved();
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof ApiError || err instanceof Error ? err.message : "Failed to save settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-6">
      <div className="space-y-4 rounded-card border border-border bg-surface p-4 sm:p-6">
        <div>
          <h2 className="text-title font-medium text-fg">
            Commission &amp; Fees ({settings.country} · {settings.currency})
          </h2>
          <p className="mt-1 text-body-sm text-fg-muted">
            All amounts are stored as non-negative integer minor subunits on the backend and take effect immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <NumberField
            label="Standard commission (%)"
            value={standardPct}
            onChange={setStandardPct}
            disabled={!canEdit}
            step="0.5"
            min="0"
            max="50"
          />
          <NumberField
            label="Gold / Elite (%)"
            value={elitePct}
            onChange={setElitePct}
            disabled={!canEdit}
            step="0.5"
            min="0"
            max="50"
          />
          <NumberField
            label="Savant Certified (%)"
            value={certifiedPct}
            onChange={setCertifiedPct}
            disabled={!canEdit}
            step="0.5"
            min="0"
            max="50"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <NumberField
            label={`Late cancellation fee (${settings.currency})`}
            hint="0 = no late cancellation fee"
            value={lateFee}
            onChange={setLateFee}
            disabled={!canEdit}
            min="0"
          />
          <NumberField
            label={`Step-up OTP payout threshold (${settings.currency})`}
            hint="Leave blank for no threshold"
            value={stepUpThreshold}
            onChange={setStepUpThreshold}
            disabled={!canEdit}
            min="0"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-card border border-border bg-surface p-4 sm:p-6">
        <div>
          <h2 className="text-title font-medium text-fg">Hold &amp; Dispute Timing</h2>
          <p className="mt-1 text-body-sm text-fg-muted">
            Snapshotted at transition time — changes apply only to future job completions and newly opened disputes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <NumberField
            label="Auto-release window (hours)"
            hint="12–336h (default 72h)"
            value={autoReleaseHours}
            onChange={setAutoReleaseHours}
            disabled={!canEdit}
            min="12"
            max="336"
          />
          <NumberField
            label="Dispute evidence window (hours)"
            hint="12–168h (default 48h)"
            value={disputeEvidenceHours}
            onChange={setDisputeEvidenceHours}
            disabled={!canEdit}
            min="12"
            max="168"
          />
          <NumberField
            label={`Dual-approval threshold (${settings.currency})`}
            hint="Blank = disabled"
            value={dualApprovalThreshold}
            onChange={setDualApprovalThreshold}
            disabled={!canEdit}
            min="0"
          />
        </div>
      </div>

      <div className="space-y-3 rounded-card border border-border bg-surface p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-title font-medium text-fg">Enforce KYC spending limits</h2>
            <p className="mt-1 text-body-sm text-fg-muted">
              Off by default — KYC stays purely identity verification without capping client job amounts. Turn on only
              if compliance requires per-tier spending caps.
            </p>
          </div>
          <input
            type="checkbox"
            checked={enforceLimits}
            disabled={!canEdit}
            onChange={(e) => setEnforceLimits(e.target.checked)}
            aria-label="Enforce KYC spending limits"
            className="mt-1 size-4.5 shrink-0 accent-brand"
          />
        </div>
      </div>

      {feedback && (
        <div
          className={
            feedback.kind === "ok"
              ? "rounded-card bg-lav px-4 py-3 text-body-sm text-brand"
              : "rounded-card bg-danger-bg px-4 py-3 text-body-sm text-danger"
          }
        >
          {feedback.text}
        </div>
      )}

      {canEdit && (
        <div className="flex sm:justify-end">
          <Button type="submit" variant="primary" size="lg" className="w-full sm:w-auto" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      )}
    </form>
  );
}

function NumberField({
  label,
  hint,
  value,
  onChange,
  disabled,
  step = "1",
  min = "0",
  max,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  step?: string;
  min?: string;
  max?: string;
}) {
  return (
    <div>
      <label className="block text-ui font-medium text-fg">{label}</label>
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-10.5 w-full rounded-control border border-border bg-surface px-3 text-body text-fg outline-none focus:border-brand disabled:opacity-60 sm:h-control sm:text-ui"
      />
      {hint && <p className="mt-1 text-caption text-fg-muted">{hint}</p>}
    </div>
  );
}
