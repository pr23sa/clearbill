import { formatBillMonth, formatRs, getBillTime, useBillsStore } from '../store/billsStore.js';

const average = (items) => {
  if (!items.length) return 0;
  return items.reduce((total, bill) => total + Number(bill.amount || 0), 0) / items.length;
};

const byTime = (a, b) => getBillTime(a) - getBillTime(b);

const getTypeGroups = (bills) => {
  return bills.reduce((groups, bill) => {
    groups[bill.type] = [...(groups[bill.type] || []), bill].sort(byTime);
    return groups;
  }, {});
};

const getTrend = (items) => {
  if (items.length < 2) return null;
  const first = items[0].amount;
  const last = items[items.length - 1].amount;
  const change = first ? ((last - first) / first) * 100 : 0;
  if (Math.abs(change) < 8) return null;
  return { direction: change > 0 ? 'rising' : 'falling', change };
};

const isConsistentlyRising = (items) => {
  if (items.length < 3) return false;
  return items.slice(-3).every((bill, index, latest) => index === 0 || bill.amount > latest[index - 1].amount);
};

export default function Insights() {
  const { bills } = useBillsStore();
  const groups = getTypeGroups(bills);

  const anomalies = Object.entries(groups).flatMap(([type, items]) => {
    if (items.length < 2) return [];
    const latest = items[items.length - 1];
    const previous = items.slice(0, -1);
    const expected = average(previous);
    const variance = expected ? ((latest.amount - expected) / expected) * 100 : 0;

    if (Math.abs(variance) <= 15) return [];

    return [{
      type,
      month: formatBillMonth(latest),
      expected,
      actual: latest.amount,
      variance,
      note: variance > 0 ? 'Significantly above previous average' : 'Significantly below previous average',
    }];
  });

  const insightCards = Object.entries(groups).flatMap(([type, items]) => {
    const trend = getTrend(items);
    if (!trend) return [];

    const latest = items[items.length - 1];
    const previousAverage = average(items.slice(0, -1));
    const directionText = trend.direction === 'rising' ? 'increased' : 'decreased';

    return [[
      `${type} ${trend.direction} trend`,
      `${type} spend ${directionText} ${Math.abs(trend.change).toFixed(1)}% from your first recorded bill to ${formatBillMonth(latest)}. Latest amount is ${formatRs(latest.amount)} versus a prior average of ${formatRs(Math.round(previousAverage))}.`,
    ]];
  });

  const recommendations = Object.entries(groups).flatMap(([type, items]) => {
    if (type === 'Electricity' && isConsistentlyRising(items)) {
      return [[
        'Review electricity slab usage',
        'Your electricity bills are consistently rising. Check high-load appliances and try to stay below the next tariff slab where possible.',
      ]];
    }

    if (type === 'Water' && isConsistentlyRising(items)) {
      return [[
        'Check water meter readings',
        'Water bills are trending upward. A manual meter check can help catch leaks or billing mismatches early.',
      ]];
    }

    if (type === 'Internet' && items.length >= 3 && Math.max(...items.map((bill) => bill.amount)) === Math.min(...items.map((bill) => bill.amount))) {
      return [[
        'Review your internet plan',
        'Your internet cost has stayed flat across multiple bills. Compare current plans to see whether higher speed is available at the same price.',
      ]];
    }

    if (type === 'Gas' && isConsistentlyRising(items)) {
      return [[
        'Review gas consumption',
        'Gas bills are climbing across recent months. Compare usage with cooking or heating changes before the next billing cycle.',
      ]];
    }

    return [];
  });

  return (
    <div className="card p-5">
      <section>
        <h1 className="text-base font-semibold text-primary">Anomalies detected</h1>
        {anomalies.length ? (
          <div className="table-scroll mt-4">
            <table className="data-table">
              <thead>
                <tr><th>Bill</th><th>Month</th><th>Expected</th><th>Actual</th><th>Variance</th><th>Note</th></tr>
              </thead>
              <tbody>
                {anomalies.map((row) => (
                  <tr key={`${row.type}-${row.month}`}>
                    <td>{row.type}</td><td>{row.month}</td><td>{formatRs(Math.round(row.expected))}</td><td>{formatRs(row.actual)}</td>
                    <td className={row.variance > 0 ? 'text-warning' : 'text-success'}>{row.variance > 0 ? '+' : ''}{row.variance.toFixed(1)}%</td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-[13px] text-muted">No anomalies detected in your bills.</p>
        )}
      </section>

      <div className="my-6 border-t border-border" />

      <section>
        <h2 className="text-base font-semibold text-primary">Cost breakdown insights</h2>
        {insightCards.length ? (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {insightCards.map(([title, body]) => (
              <article key={title} className="rounded-md border border-border bg-white p-5">
                <h3 className="text-base font-semibold text-primary">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-secondary">{body}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-[13px] text-muted">Add more bills to see cost breakdown insights.</p>
        )}
      </section>

      <div className="my-6 border-t border-border" />

      <section>
        <h2 className="text-base font-semibold text-primary">Recommendations</h2>
        {recommendations.length ? (
          <ol className="mt-4 list-decimal space-y-4 pl-5">
            {recommendations.map(([title, body]) => (
              <li key={title} className="pl-1 text-sm text-secondary">
                <div className="font-semibold text-primary">{title}</div>
                <p className="mt-1">{body}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-[13px] text-muted">Add more bills to receive personalized recommendations.</p>
        )}
      </section>
    </div>
  );
}
