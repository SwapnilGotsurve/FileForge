"use client";

import { useEffect, useState } from "react";
import { Activity, Database, Globe2, Mail, RefreshCw, Sparkles } from "lucide-react";

type HealthStatus = "healthy" | "unavailable" | "configured" | "not-configured" | "development-preview";
type HealthCheckId = "application" | "database" | "google" | "email" | "gemini";
type HealthCheck = {
  id: HealthCheckId;
  label: string;
  status: HealthStatus;
  detail: string;
};
type HealthSnapshot = {
  status: "healthy" | "degraded";
  checkedAt: string;
  checks: HealthCheck[];
};

const icons = {
  application: Activity,
  database: Database,
  google: Globe2,
  email: Mail,
  gemini: Sparkles,
} as const;

function statusLabel(status: HealthStatus) {
  switch (status) {
    case "healthy": return "Healthy";
    case "unavailable": return "Unavailable";
    case "configured": return "Configured";
    case "development-preview": return "Preview mode";
    default: return "Not configured";
  }
}

export function SystemHealth() {
  const [snapshot, setSnapshot] = useState<HealthSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/health", { cache: "no-store" });
      const result = (await response.json()) as HealthSnapshot & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Health checks could not be loaded.");
      setSnapshot(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Health checks could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/health", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as HealthSnapshot & { error?: string };
        if (!response.ok) throw new Error(result.error ?? "Health checks could not be loaded.");
        if (active) setSnapshot(result);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Health checks could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="simple-card admin-health-card" aria-labelledby="admin-health-title">
      <div className="admin-panel-heading">
        <div>
          <span className="eyebrow">OPERATIONS</span>
          <h2 id="admin-health-title">System health</h2>
        </div>
        <button className="button button-secondary button-small" type="button" onClick={refresh} disabled={loading}>
          <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh checks
        </button>
      </div>
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      {snapshot && (
        <>
          <p className={`admin-health-summary admin-health-${snapshot.status}`}>
            {snapshot.status === "healthy" ? "Core application and database are operational." : "One or more core dependencies need attention."}
            <span>Checked {new Date(snapshot.checkedAt).toLocaleString()}</span>
          </p>
          <div className="admin-health-grid">
            {snapshot.checks.map((check) => {
              const Icon = icons[check.id];
              return (
                <article className="admin-health-item" key={check.id}>
                  <span className="admin-health-icon"><Icon size={16} aria-hidden="true" /></span>
                  <div className="admin-health-copy">
                    <div><strong>{check.label}</strong><span className={`admin-health-badge admin-health-badge-${check.status}`}>{statusLabel(check.status)}</span></div>
                    <p>{check.detail}</p>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="admin-health-footnote">External services are checked for configuration only; no test email or AI request is sent.</p>
        </>
      )}
      {loading && !snapshot && <p className="admin-empty-state">Checking application and service health…</p>}
    </section>
  );
}
