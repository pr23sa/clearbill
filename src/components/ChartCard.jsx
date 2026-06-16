import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

export function Legend({ items }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-5 text-xs text-secondary">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          {item.dashed ? (
            <span className="h-0 w-6 border-t-2 border-dashed" style={{ borderColor: item.color }} />
          ) : (
            <span className="h-2.5 w-2.5" style={{ backgroundColor: item.color }} />
          )}
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export function ChartCanvas({ config, ariaLabel }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const chart = new Chart(canvasRef.current, config);
    return () => chart.destroy();
  }, [config]);

  return <canvas ref={canvasRef} role="img" aria-label={ariaLabel} />;
}

export default function ChartCard({ title, height = 240, legend, children }) {
  return (
    <div className="card p-5">
      <h2 className="mb-4 text-base font-semibold text-primary">{title}</h2>
      {legend && <Legend items={legend} />}
      <div style={{ height }}>{children}</div>
    </div>
  );
}
