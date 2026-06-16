import { changeClass, formatBillMonth, formatRs } from '../store/billsStore.js';

const typeColors = {
  Electricity: '#2563EB',
  Water: '#0891B2',
  Gas: '#D97706',
  Internet: '#7C3AED',
  Phone: '#DB2777',
  Other: '#6B7280',
};

export default function BillTable({ rows, hasBills = rows.length > 0, onDelete, onGoUpload }) {
  return (
    <div className="table-scroll">
      <table className="data-table min-w-[660px]">
        <thead>
          <tr>
            <th>Bill type</th>
            <th>Provider</th>
            <th>Month</th>
            <th>Amount</th>
            <th>Change</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan="6" className="text-center" style={{ padding: '40px 0' }}>
                {hasBills ? (
                  <div className="text-[13px] text-muted">No bills found for the selected filters.</div>
                ) : (
                  <>
                    <div className="text-[15px] font-medium text-primary">No bills added yet</div>
                    <div className="mt-1 text-[13px] text-muted">Go to Upload to add your first bill.</div>
                    <button className="mt-2 text-[13px] text-accent hover:underline" onClick={onGoUpload}>Go to Upload</button>
                  </>
                )}
              </td>
            </tr>
          ) : (
            rows.map((bill) => (
              <tr key={bill.id}>
                <td style={{ borderLeft: `3px solid ${typeColors[bill.type] || typeColors.Other}`, paddingLeft: 8 }}>{bill.type}</td>
                <td>{bill.provider}</td>
                <td>{formatBillMonth(bill)}</td>
                <td>{formatRs(bill.amount)}</td>
                <td className={changeClass(bill.change || 0)}>{bill.change ? `${bill.change > 0 ? '+' : ''}${bill.change}%` : '-'}</td>
                <td>
                  <a href="#" className="text-accent hover:underline">View</a>
                  <span className="px-1 text-muted">|</span>
                  <button className="text-accent hover:underline" onClick={() => onDelete?.(bill.id)}>Delete</button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
