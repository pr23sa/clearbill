export default function MetricCard({ label, value, detail }) {
  return (
    <div className="card border-t-2 border-t-accent p-6">
      <div className="section-label">{label}</div>
      <div className="mt-2 text-[26px] font-semibold text-primary">{value}</div>
      {detail && <div className="mt-1 text-sm text-secondary">{detail}</div>}
    </div>
  );
}
