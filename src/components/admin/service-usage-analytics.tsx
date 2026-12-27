export type ServiceUsagePoint = {
  service: string;
  label: string;
  operations: number;
};

export function ServiceUsageAnalytics({ services }: { services: ServiceUsagePoint[] }) {
  const maximum = Math.max(1, ...services.map((service) => service.operations));
  const total = services.reduce((sum, service) => sum + service.operations, 0);

  return (
    <section className="simple-card admin-service-usage" aria-labelledby="admin-usage-title">
      <div className="admin-panel-heading">
        <div>
          <span className="eyebrow">PRODUCT ANALYTICS</span>
          <h2 id="admin-usage-title">Service usage</h2>
        </div>
        <span className="admin-period-label">Last 30 days · {total.toLocaleString()} operations</span>
      </div>
      <p className="admin-usage-description">Completed file-tool operations and successful AI requests, grouped by service.</p>
      {services.length === 0 ? (
        <p className="admin-empty-state">No usage has been recorded yet. New successful operations will appear here.</p>
      ) : (
        <div className="admin-usage-chart" role="list" aria-label="Completed operations by service over the last 30 days">
          {services.map((service) => (
            <div className="admin-usage-row" role="listitem" key={service.service}>
              <span className="admin-usage-label">{service.label}</span>
              <span
                className="admin-usage-track"
                role="img"
                aria-label={`${service.operations.toLocaleString()} operations`}
              >
                <span className="admin-usage-bar" style={{ width: `${service.operations / maximum * 100}%` }} />
              </span>
              <strong>{service.operations.toLocaleString()}</strong>
            </div>
          ))}
        </div>
      )}
      <p className="admin-chart-note">Aggregate totals only: no account IDs, filenames, file sizes, prompts, or file contents are stored. Daily totals expire after 365 days.</p>
    </section>
  );
}
