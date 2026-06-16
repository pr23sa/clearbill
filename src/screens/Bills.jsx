import BillTable from '../components/BillTable.jsx';
import { useMemo, useState } from 'react';
import { monthNames, useBillsStore } from '../store/billsStore.js';

const initialFilters = {
  type: 'All types',
  month: 'All months',
  year: 'All years',
};

const selectClass = 'h-9 rounded border border-[#D1D5DB] px-2.5 text-sm text-primary outline-none focus:border-accent';

export default function Bills({ onNavigate }) {
  const { bills, deleteBill } = useBillsStore();
  const [filters, setFilters] = useState(initialFilters);

  const typeOptions = useMemo(() => ['All types', ...new Set(bills.map((bill) => bill.type))], [bills]);
  const monthOptions = useMemo(() => [
    'All months',
    ...[...new Set(bills.map((bill) => bill.month))]
      .sort((a, b) => monthNames.indexOf(a) - monthNames.indexOf(b)),
  ], [bills]);
  const yearOptions = useMemo(() => [
    'All years',
    ...[...new Set(bills.map((bill) => bill.year))].sort((a, b) => Number(b) - Number(a)),
  ], [bills]);

  const filteredBills = useMemo(() => {
    return bills.filter((bill) => {
      const matchesType = filters.type === 'All types' || bill.type === filters.type;
      const matchesMonth = filters.month === 'All months' || bill.month === filters.month;
      const matchesYear = filters.year === 'All years' || bill.year === filters.year;

      return matchesType && matchesMonth && matchesYear;
    });
  }, [bills, filters]);

  const hasActiveFilters = filters.type !== 'All types' || filters.month !== 'All months' || filters.year !== 'All years';

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const clearFilters = () => {
    setFilters(initialFilters);
  };

  const confirmDelete = (id) => {
    if (window.confirm('Delete this bill? This cannot be undone.')) {
      deleteBill(id);
    }
  };

  return (
    <section className="card p-5">
      <div className="mb-5 flex items-center justify-between gap-4 overflow-x-auto">
        <h1 className="text-base font-semibold text-primary">All bills</h1>
        <div className="flex shrink-0 items-center gap-2">
          <select className={`${selectClass} w-[160px]`} value={filters.type} onChange={(event) => updateFilter('type', event.target.value)}>
            {typeOptions.map((type) => <option key={type}>{type}</option>)}
          </select>
          <select className={`${selectClass} w-[150px]`} value={filters.month} onChange={(event) => updateFilter('month', event.target.value)}>
            {monthOptions.map((month) => <option key={month}>{month}</option>)}
          </select>
          <select className={`${selectClass} w-[120px]`} value={filters.year} onChange={(event) => updateFilter('year', event.target.value)}>
            {yearOptions.map((year) => <option key={year}>{year}</option>)}
          </select>
          {hasActiveFilters && (
            <button className="text-[13px] font-medium text-accent hover:underline" onClick={clearFilters}>Clear filters</button>
          )}
        </div>
      </div>
      <BillTable rows={filteredBills} hasBills={bills.length > 0} onDelete={confirmDelete} onGoUpload={() => onNavigate('Upload')} />
      <div className="mt-4 flex flex-col gap-3 text-sm text-secondary sm:flex-row sm:items-center sm:justify-between">
        <span>Showing {filteredBills.length} of {bills.length} bills</span>
        <div className="flex gap-2">
          <button className="ghost-button">Previous</button>
          <button className="ghost-button">Next</button>
        </div>
      </div>
    </section>
  );
}
