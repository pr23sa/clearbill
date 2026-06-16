import { createContext, createElement, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'clearbill:bills';

export const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const billTypes = ['Electricity', 'Water', 'Gas', 'Internet', 'Phone', 'Rent', 'Insurance', 'Other'];

const BillsContext = createContext(null);

const readStoredBills = () => {
  if (typeof window === 'undefined') return [];

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const sortBills = (items) => {
  return [...items].sort((a, b) => {
    const yearDiff = Number(b.year) - Number(a.year);
    if (yearDiff !== 0) return yearDiff;
    return monthNames.indexOf(b.month) - monthNames.indexOf(a.month);
  });
};

export const formatBillMonth = (bill) => `${bill.month} ${bill.year}`;
export const formatRs = (value) => `Rs.${Number(value).toLocaleString('en-IN')}`;

export const getBillTime = (bill) => Number(bill.year) * 12 + monthNames.indexOf(bill.month);

export const changeClass = (value) => {
  if (value > 0) return 'text-warning';
  if (value < 0) return 'text-success';
  return 'text-muted';
};

export function BillsProvider({ children }) {
  const [bills, setBills] = useState(() => sortBills(readStoredBills()));

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bills));
  }, [bills]);

  const value = useMemo(() => ({
    bills,
    addBill(bill) {
      const nextBill = {
        id: Date.now(),
        usage: bill.usage || '-',
        addedAt: Date.now(),
        ...bill,
        amount: Number(bill.amount),
      };
      setBills((current) => sortBills([...current, nextBill]));
    },
    deleteBill(id) {
      setBills((current) => current.filter((bill) => bill.id !== Number(id)));
    },
    getAllBills() {
      return bills;
    },
  }), [bills]);

  return createElement(BillsContext.Provider, { value }, children);
}

export function useBillsStore() {
  const context = useContext(BillsContext);
  if (!context) {
    throw new Error('useBillsStore must be used inside BillsProvider');
  }
  return context;
}
