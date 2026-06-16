import { useEffect, useMemo, useState } from 'react';
import ChartCard, { ChartCanvas } from '../components/ChartCard.jsx';
import MetricCard from '../components/MetricCard.jsx';
import { formatBillMonth, formatRs, monthNames, useBillsStore } from '../store/billsStore.js';

const typeColors = {
  Electricity: '#2563EB',
  Water: '#6B7280',
  Gas: '#9CA3AF',
  Internet: '#D1D5DB',
  Phone: '#DB2777',
  Rent: '#0891B2',
  Insurance: '#7C3AED',
  Other: '#555555',
};

const amountLabelPlugin = {
  id: 'amountLabelPlugin',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.fillStyle = '#555555';
    ctx.font = '12px Inter, sans-serif';
    chart.getDatasetMeta(0).data.forEach((bar, index) => {
      const value = chart.data.datasets[0].data[index];
      ctx.fillText(`Rs.${Number(value).toLocaleString('en-IN')}`, bar.x + 8, bar.y + 4);
    });
    ctx.restore();
  },
};

const monthKey = (bill) => `${bill.year}-${String(monthNames.indexOf(bill.month) + 1).padStart(2, '0')}`;
const monthLabel = (key) => {
  const [year, month] = key.split('-');
  return `${monthNames[Number(month) - 1].slice(0, 3)} ${year}`;
};

const sum = (items) => items.reduce((total, bill) => total + Number(bill.amount || 0), 0);

export default function Analytics() {
  const { bills } = useBillsStore();
  const existingTypes = useMemo(() => [...new Set(bills.map((bill) => bill.type))], [bills]);
  const tabs = useMemo(() => ['All', ...existingTypes], [existingTypes]);
  const [active, setActive] = useState('All');
  const visibleBills = active === 'All' ? bills : bills.filter((bill) => bill.type === active);

  useEffect(() => {
    if (active !== 'All' && !existingTypes.includes(active)) {
      setActive('All');
    }
  }, [active, existingTypes]);

  const sortedMonthKeys = useMemo(() => (
    [...new Set(visibleBills.map(monthKey))].sort()
  ), [visibleBills]);
  const totalSpend = sum(visibleBills);
  const highestBill = visibleBills.reduce((highest, bill) => (
    !highest || bill.amount > highest.amount ? bill : highest
  ), null);
  const monthlyAverage = sortedMonthKeys.length ? totalSpend / sortedMonthKeys.length : 0;
  const years = useMemo(() => [...new Set(visibleBills.map((bill) => bill.year))].sort(), [visibleBills]);

  const stackedConfig = useMemo(() => ({
    type: 'bar',
    data: {
      labels: sortedMonthKeys.map(monthLabel),
      datasets: existingTypes
        .filter((type) => active === 'All' || type === active)
        .map((type) => ({
          label: type,
          data: sortedMonthKeys.map((key) => sum(visibleBills.filter((bill) => bill.type === type && monthKey(bill) === key))),
          backgroundColor: typeColors[type] || typeColors.Other,
        })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { stacked: true, grid: { display: false }, ticks: { color: '#555555' } },
        y: { stacked: true, ticks: { callback: (value) => `Rs.${value}`, color: '#555555' }, grid: { color: '#E5E7EB' } },
      },
    },
  }), [active, existingTypes, sortedMonthKeys, visibleBills]);

  const spendByType = useMemo(() => (
    existingTypes
      .map((type) => ({
        type,
        amount: sum(visibleBills.filter((bill) => bill.type === type)),
      }))
      .filter((item) => item.amount > 0)
  ), [existingTypes, visibleBills]);

  const horizontalConfig = useMemo(() => ({
    type: 'bar',
    data: {
      labels: spendByType.map((item) => item.type),
      datasets: [{ data: spendByType.map((item) => item.amount), backgroundColor: '#2563EB' }],
    },
    plugins: [amountLabelPlugin],
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { right: 74 } },
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { callback: (value) => `Rs.${value}`, color: '#555555' }, grid: { color: '#E5E7EB' } },
        y: { grid: { display: false }, ticks: { color: '#555555' } },
      },
    },
  }), [spendByType]);

  const yoyConfig = useMemo(() => ({
    type: 'line',
    data: {
      labels: monthNames.map((month) => month.slice(0, 3)),
      datasets: years.map((year, index) => ({
        label: year,
        data: monthNames.map((month) => sum(visibleBills.filter((bill) => bill.year === year && bill.month === month))),
        borderColor: index === 0 ? '#D1D5DB' : '#2563EB',
        backgroundColor: index === 0 ? '#D1D5DB' : '#2563EB',
        borderDash: index === 0 ? [6, 5] : undefined,
        tension: 0.25,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#555555' } },
        y: { ticks: { callback: (value) => `Rs.${value}`, color: '#555555' }, grid: { color: '#E5E7EB' } },
      },
    },
  }), [visibleBills, years]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-6 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActive(tab)}
            className={`border-b-2 pb-3 text-sm font-medium ${
              active === tab ? 'border-accent text-accent' : 'border-transparent text-secondary'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total spend" value={formatRs(totalSpend)} />
        <MetricCard label="Monthly average" value={formatRs(Math.round(monthlyAverage))} />
        <MetricCard
          label="Highest bill"
          value={highestBill ? formatRs(highestBill.amount) : formatRs(0)}
          detail={highestBill ? `${formatBillMonth(highestBill)} ${highestBill.type}` : undefined}
        />
        <MetricCard label="Bills on record" value={String(visibleBills.length)} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ChartCard
          title="Monthly spend by bill type"
          legend={existingTypes
            .filter((type) => active === 'All' || type === active)
            .map((type) => ({ label: type, color: typeColors[type] || typeColors.Other }))}
        >
          <ChartCanvas config={stackedConfig} ariaLabel="Stacked bar chart of monthly spend by bill type" />
          {sortedMonthKeys.length < 2 && (
            <p className="mt-3 text-[13px] text-muted">Add more bills across different months to see your spending trend.</p>
          )}
        </ChartCard>
        <ChartCard title="Spend by bill type">
          <ChartCanvas config={horizontalConfig} ariaLabel="Horizontal bar chart of spend by bill type" />
        </ChartCard>
      </div>

      {years.length >= 2 ? (
        <ChartCard
          title="Year over year"
          height={220}
          legend={years.map((year, index) => ({ label: year, color: index === 0 ? '#D1D5DB' : '#2563EB', dashed: index === 0 }))}
        >
          <ChartCanvas config={yoyConfig} ariaLabel="Line chart comparing year over year bill spending" />
        </ChartCard>
      ) : (
        <ChartCard title="Year over year" height={120}>
          <p className="pt-8 text-center text-[13px] text-muted">Add bills from multiple years to see year over year comparison.</p>
        </ChartCard>
      )}
    </div>
  );
}
