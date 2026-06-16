import { useEffect, useMemo, useState } from 'react';
import { formatBillMonth, formatRs, useBillsStore } from '../store/billsStore.js';

const warningColor = '#B91C1C';
const successColor = '#15803D';

const diffColor = (value) => value > 0 ? warningColor : value < 0 ? successColor : '#888888';
const billTitle = (bill) => `${formatBillMonth(bill)} ${bill.type}`;
const monthKey = (bill) => `${bill.month}|${bill.year}`;
const monthOrder = {
  January: 1,
  February: 2,
  March: 3,
  April: 4,
  May: 5,
  June: 6,
  July: 7,
  August: 8,
  September: 9,
  October: 10,
  November: 11,
  December: 12,
};

const getCompareBillTime = (bill) => Number(bill.year) * 12 + (monthOrder[bill.month] || 0);
const getCompareMonthTime = (key) => {
  const [month, year] = key.split('|');
  return Number(year) * 12 + (monthOrder[month] || 0);
};

const monthLabel = (key) => {
  const [month, year] = key.split('|');
  return `${month} ${year}`;
};

const signedMoney = (value) => {
  if (value === 0) return 'Rs.0';
  return `${value > 0 ? '+' : '\u2013'}Rs.${Math.abs(value).toLocaleString('en-IN')}`;
};

const signedPercent = (value) => {
  if (value === 0) return '0.0%';
  return `${value > 0 ? '+' : '-'}${Math.abs(value).toFixed(1)}%`;
};

const getNum = (usage) => usage && usage !== '-' ? parseFloat(String(usage).replace(/[^0-9.]/g, '')) : null;
const getUnit = (usage) => usage && usage !== '-' ? String(usage).replace(/[0-9. ]/g, '').trim() : null;
const hasUsage = (usage) => usage && usage !== '-';
const sameUnit = (first, second) => String(first || '').toLowerCase() === String(second || '').toLowerCase();

const getUsageMetric = (billA, billB) => {
  const usageA = getNum(billA.usage);
  const usageB = getNum(billB.usage);
  const unitA = getUnit(billA.usage);
  const unitB = getUnit(billB.usage);

  if (!Number.isFinite(usageA) || !Number.isFinite(usageB) || !unitA || !unitB || !sameUnit(unitA, unitB)) {
    return null;
  }

  const difference = usageA - usageB;
  return {
    prefix: `${usageA} ${unitA} vs ${usageB} ${unitB} (`,
    difference,
    differenceText: `${difference > 0 ? '+' : difference < 0 ? '-' : ''}${Math.abs(difference)} ${unitA}`,
    suffix: ')',
  };
};

const costUnitForType = (type) => {
  if (type === 'Electricity') return 'kWh';
  if (type === 'Water') return 'kL';
  if (type === 'Gas') return 'SCM';
  return null;
};

const getCostPerUnitMetric = (billA, billB, selectedType) => {
  const expectedUnit = costUnitForType(selectedType);
  const unitA = getUnit(billA.usage);
  const unitB = getUnit(billB.usage);
  const usageA = getNum(billA.usage);
  const usageB = getNum(billB.usage);

  if (
    !expectedUnit ||
    !sameUnit(unitA, expectedUnit) ||
    !sameUnit(unitB, expectedUnit) ||
    !Number.isFinite(usageA) ||
    !Number.isFinite(usageB) ||
    usageA <= 0 ||
    usageB <= 0
  ) {
    return null;
  }

  const billAValue = billA.amount / usageA;
  const billBValue = billB.amount / usageB;

  return {
    billAValue,
    billBValue,
    unit: expectedUnit,
    color: diffColor(billAValue - billBValue),
  };
};

function TopSummary({ billA, billB, amountDiff, changePercent }) {
  const absDiff = Math.abs(amountDiff);

  if (amountDiff > 0) {
    return (
      <>
        Your {billA.type} bill went up by{' '}
        <span style={{ color: warningColor }}>{formatRs(absDiff)} ({signedPercent(changePercent)})</span>
        {' '}in {formatBillMonth(billA)} compared to {formatBillMonth(billB)}.
      </>
    );
  }

  if (amountDiff < 0) {
    return (
      <>
        Your {billA.type} bill went down by{' '}
        <span style={{ color: successColor }}>{formatRs(absDiff)} ({signedPercent(changePercent)})</span>
        {' '}in {formatBillMonth(billA)} compared to {formatBillMonth(billB)}.
      </>
    );
  }

  return <>Your {billA.type} bill stayed the same at {formatRs(billA.amount)} in both months.</>;
}

const getBarSummary = (billA, billB, amountDiff) => {
  const absDiff = Math.abs(amountDiff);

  if (amountDiff > 0) {
    return `You spent ${formatRs(absDiff)} more in ${formatBillMonth(billA)} compared to ${formatBillMonth(billB)}.`;
  }

  if (amountDiff < 0) {
    return `You spent ${formatRs(absDiff)} less in ${formatBillMonth(billA)} compared to ${formatBillMonth(billB)}.`;
  }

  return 'Both bills are the same amount.';
};

function BillDetailColumn({ label, bill }) {
  return (
    <div>
      <div className="section-label">{label}</div>
      <h2 className="mt-2 text-base font-semibold text-primary">{billTitle(bill)}</h2>
      <p className="mt-2 text-sm text-secondary">Provider: {bill.provider}</p>
      <p className="mt-3 text-2xl font-semibold text-primary">{formatRs(bill.amount)}</p>
      {hasUsage(bill.usage) && <p className="mt-3 text-sm text-secondary">Usage: {bill.usage}</p>}
    </div>
  );
}

function AmountBar({ label, amount, color, width }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)_90px] items-center gap-3 text-sm">
      <div className="text-secondary">{label}</div>
      <div className="h-3 rounded-sm bg-[#EEF2F7]">
        <div className="h-3 rounded-sm" style={{ width: `${width}%`, backgroundColor: color }} />
      </div>
      <div className="text-right font-medium text-primary">{formatRs(amount)}</div>
    </div>
  );
}

export default function Compare({ onNavigate }) {
  const { bills } = useBillsStore();
  const existingTypes = useMemo(() => [...new Set(bills.map((bill) => bill.type))], [bills]);
  const [selectedType, setSelectedType] = useState('');
  const [billAMonth, setBillAMonth] = useState('');
  const [billBMonth, setBillBMonth] = useState('');

  useEffect(() => {
    if (!existingTypes.length) return;
    if (!selectedType || !existingTypes.includes(selectedType)) {
      setSelectedType(existingTypes[0]);
    }
  }, [existingTypes, selectedType]);

  const selectedTypeBills = useMemo(
    () => bills.filter((bill) => bill.type === selectedType),
    [bills, selectedType]
  );

  const monthOptions = useMemo(() => {
    const uniqueMonths = new Map();
    selectedTypeBills.forEach((bill) => {
      const key = monthKey(bill);
      if (!uniqueMonths.has(key)) uniqueMonths.set(key, bill);
    });

    return [...uniqueMonths.entries()]
      .sort(([, billA], [, billB]) => getCompareBillTime(billB) - getCompareBillTime(billA))
      .map(([key]) => key);
  }, [selectedTypeBills]);

  useEffect(() => {
    if (!monthOptions.length) {
      setBillAMonth('');
      setBillBMonth('');
      return;
    }

    setBillAMonth(monthOptions[0]);
    setBillBMonth(monthOptions[1] || monthOptions[0]);
  }, [monthOptions, selectedType]);

  const selectBillAMonth = (nextMonth) => {
    setBillAMonth(nextMonth);
    const olderMonth = monthOptions.find((key) => getCompareMonthTime(key) < getCompareMonthTime(nextMonth));
    if (!olderMonth || getCompareMonthTime(billBMonth) >= getCompareMonthTime(nextMonth)) {
      setBillBMonth(olderMonth || nextMonth);
    }
  };

  const selectBillBMonth = (nextMonth) => {
    if (getCompareMonthTime(nextMonth) >= getCompareMonthTime(billAMonth)) {
      setBillAMonth(nextMonth);
      setBillBMonth(monthOptions.find((key) => getCompareMonthTime(key) < getCompareMonthTime(nextMonth)) || nextMonth);
      return;
    }

    setBillBMonth(nextMonth);
  };

  if (bills.length < 2) {
    return (
      <div className="card p-5 text-center">
        <p className="text-[13px] text-muted">
          You need at least 2 bills to compare. Add more bills in Upload.
        </p>
        <button className="mt-2 text-[13px] text-accent hover:underline" onClick={() => onNavigate('Upload')}>
          Go to Upload
        </button>
      </div>
    );
  }

  const [billAMonthName, billAYear] = billAMonth.split('|');
  const [billBMonthName, billBYear] = billBMonth.split('|');
  const selectedBillA = selectedTypeBills.find((bill) => bill.month === billAMonthName && bill.year === billAYear);
  const selectedBillB = selectedTypeBills.find((bill) => bill.month === billBMonthName && bill.year === billBYear);
  const [billA, billB] = selectedBillA && selectedBillB && getCompareBillTime(selectedBillB) > getCompareBillTime(selectedBillA)
    ? [selectedBillB, selectedBillA]
    : [selectedBillA, selectedBillB];
  const canCompare = Boolean(billA && billB && monthOptions.length >= 2);

  const amountDiff = canCompare ? billA.amount - billB.amount : 0;
  const changePercent = canCompare && billB.amount ? ((billA.amount - billB.amount) / billB.amount) * 100 : 0;
  const usageMetric = canCompare ? getUsageMetric(billA, billB) : null;
  const costPerUnit = canCompare ? getCostPerUnitMetric(billA, billB, selectedType) : null;
  const maxAmount = canCompare ? Math.max(billA.amount, billB.amount, 1) : 1;
  const billAWidth = canCompare ? Math.max((billA.amount / maxAmount) * 100, 4) : 4;
  const billBWidth = canCompare ? Math.max((billB.amount / maxAmount) * 100, 4) : 4;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="h-fit">
        <label className="section-label block">Bill type</label>
        <select className="input mt-2" value={selectedType} onChange={(event) => setSelectedType(event.target.value)}>
          {existingTypes.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>

        {selectedType && (
          <div className="mt-6">
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="section-label block">Recent bill</label>
                <select className="input mt-2 px-2" value={billAMonth} onChange={(event) => selectBillAMonth(event.target.value)}>
                  {monthOptions.map((key) => (
                    <option key={key} value={key}>{monthLabel(key)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="section-label block">Compare with</label>
                <select className="input mt-2 px-2" value={billBMonth} onChange={(event) => selectBillBMonth(event.target.value)}>
                  {monthOptions.map((key) => (
                    <option key={key} value={key}>{monthLabel(key)}</option>
                  ))}
                </select>
              </div>
            </div>
            {monthOptions.length === 1 && (
              <p className="mt-3 text-[12px] text-muted">Add more {selectedType} bills to compare across months.</p>
            )}
          </div>
        )}
      </aside>

      {canCompare ? (
        <section className="space-y-6">
          <div className="mb-4 rounded-md border border-border bg-white px-5 py-4 text-[15px] text-primary">
            <TopSummary billA={billA} billB={billB} amountDiff={amountDiff} changePercent={changePercent} />
          </div>

          <div className="card p-5">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_1px_1fr]">
              <BillDetailColumn label="Bill A details" bill={billA} />
              <div className="hidden bg-border md:block" />
              <BillDetailColumn label="Bill B details" bill={billB} />
            </div>
          </div>

          <div className={`grid grid-cols-1 gap-4 ${costPerUnit ? 'xl:grid-cols-3' : 'xl:grid-cols-2'}`}>
            <div className="card p-5">
              <div className="section-label">Difference</div>
              <div className="mt-2 text-[22px] font-semibold" style={{ color: diffColor(amountDiff) }}>
                {signedMoney(amountDiff)} <span className="text-[18px]">({signedPercent(changePercent)})</span>
              </div>
            </div>
            <div className="card p-5">
              <div className="section-label">Usage</div>
              {usageMetric ? (
                <div className="mt-2 text-[22px] font-semibold text-primary">
                  {usageMetric.prefix}
                  <span style={{ color: diffColor(usageMetric.difference) }}>{usageMetric.differenceText}</span>
                  {usageMetric.suffix}
                </div>
              ) : (
                <div className="mt-2 text-[22px] font-semibold text-muted">Not recorded</div>
              )}
            </div>
            {costPerUnit && (
              <div className="card p-5">
                <div className="section-label">Cost per unit</div>
                <div className="mt-2 text-[22px] font-semibold text-primary">
                  <span style={{ color: costPerUnit.color }}>Rs.{costPerUnit.billAValue.toFixed(2)}</span>
                  {' '}vs Rs.{costPerUnit.billBValue.toFixed(2)} per {costPerUnit.unit}
                </div>
              </div>
            )}
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold text-primary">Total amount comparison</h2>
            <div className="mt-5 space-y-4">
              <AmountBar label={formatBillMonth(billA)} amount={billA.amount} color="#2563EB" width={billAWidth} />
              <AmountBar label={formatBillMonth(billB)} amount={billB.amount} color="#D1D5DB" width={billBWidth} />
            </div>
            <p className="mt-5 text-sm text-secondary">{getBarSummary(billA, billB, amountDiff)}</p>
          </div>
        </section>
      ) : (
        <section className="card p-5">
          <p className="text-[13px] text-muted">Add more {selectedType} bills to compare across months.</p>
        </section>
      )}
    </div>
  );
}
