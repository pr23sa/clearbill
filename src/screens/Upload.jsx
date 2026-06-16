import { useState } from 'react';
import { billTypes, formatBillMonth, formatRs, monthNames, useBillsStore } from '../store/billsStore.js';

const years = ['2022', '2023', '2024', '2025', '2026'];
const extractionPrompt = `You are an expert at reading Indian utility bills. 
Extract data from this bill image accurately.

Indian bill specific knowledge:
- Electricity bills are issued by state DISCOMs:
  BESCOM (Karnataka), MSEDCL (Maharashtra), TSSPDCL (Telangana),
  APSPDCL (Andhra Pradesh), TNEB (Tamil Nadu), UPPCL (Uttar Pradesh),
  WBSEDCL (West Bengal), PSPCL (Punjab), DHBVN/UHBVN (Haryana),
  CESC (Kolkata), BRPL/BYPL/TPDDL (Delhi), JVVNL (Rajasthan),
  CSPDCL (Chhattisgarh), MPEB (Madhya Pradesh), KSEB (Kerala),
  GRIDCO (Odisha), APDCL (Assam), BSPHCL (Bihar)

- Water bills are issued by:
  BWSSB, MCGM, Chennai Metro Water, HMWSSB, DJB (Delhi Jal Board),
  municipal corporations, gram panchayats

- Gas bills are issued by:
  IGL (Indraprastha Gas), MGL (Mahanagar Gas), GAIL, Adani Gas,
  Gujarat Gas, Torrent Gas, MNGL, CUGL, SBGL

- Internet/broadband bills:
  Airtel, Jio, BSNL, ACT Fibernet, Hathway, YOU Broadband, Tata Play Fiber

- Phone/mobile bills:
  Airtel, Jio, Vi (Vodafone Idea), BSNL, MTNL

- Insurance bills:
  LIC, Star Health, HDFC Ergo, New India Assurance, 
  Bajaj Allianz, ICICI Lombard, SBI General

Common Indian bill fields to look for:
- Consumer number / Account number / CA number / BP number
- Bill number / Invoice number
- Bill date / Bill month / Billing period
- Due date / Last date of payment
- Previous reading / Present reading / Units consumed
- Amount in rupees - look for Rs., INR, ₹ symbol
- Total amount payable / Net amount / Gross amount / Amount due
- Look for amounts AFTER any "Total" or "Net payable" or "Amount due" label
- Ignore "previous balance" or "arrears" amounts unless they are part of total

Amount extraction rules for Indian bills:
- The correct amount is labeled: "Total Amount Payable", "Net Amount", 
  "Amount Due", "Gross Amount", "Bill Amount", "Current Charges"
- Ignore: "Previous dues", "Arrears", "Security deposit", "Advance"
- Amount may be written as: 2,480 or 2480 or Rs.2480 or INR 2,480
- Always return amount as a plain number without commas or symbols

Usage extraction rules:
- Electricity: look for "Units consumed", "Net units", "kWh" - return as "312 kWh"
- Water: look for "Kilolitres", "KL", "kL", "Cubic meters" - return as "18 kL"  
- Gas: look for "SCM", "cubic meters", "units" - return as "22 SCM"
- Internet/Phone: return null for usage

Month and year extraction:
- Bill may say "Bill Month: Jun-2025" or "Billing Period: 01/06/2025 to 30/06/2025"
- Or just "June 2025" or "06/2025"
- Extract the billing month, not the due date month
- Return month as full name: January, February... December
- Return year as 4 digit number: 2025

Provider extraction:
- Look for the utility company name at the top of the bill
- It may be a logo text or printed heading
- Return the short common name: "BESCOM" not 
  "Bangalore Electricity Supply Company Limited"
- Return "Airtel" not "Bharti Airtel Limited"

Bill type classification:
- If bill mentions kWh, units consumed, electricity, power - type is Electricity
- If bill mentions water, KL, kilolitres - type is Water
- If bill mentions gas, SCM, cubic meters, PNG - type is Gas
- If bill mentions broadband, internet, fiber, data - type is Internet
- If bill mentions mobile, postpaid, prepaid, calls, SMS - type is Phone
- If bill mentions rent, lease, maintenance - type is Rent
- If bill mentions premium, policy, insurance - type is Insurance

Return ONLY this JSON, no explanation, no markdown:
{
  type: string,
  provider: string,
  month: string,
  year: string,
  amount: number,
  usage: string or null,
  consumerNumber: string or null,
  billNumber: string or null,
  dueDate: string or null
}

If any field cannot be found, return null for that field.
Do not guess - only return values clearly visible in the bill.`;

const readFileAsBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

const normalizeExtracted = (parsed) => ({
  type: billTypes.includes(parsed.type) ? parsed.type : '',
  provider: typeof parsed.provider === 'string' ? parsed.provider.trim() : '',
  month: monthNames.includes(parsed.month) ? parsed.month : '',
  year: /^\d{4}$/.test(String(parsed.year || '')) ? String(parsed.year) : '',
  amount: Number.isFinite(Number(parsed.amount)) && Number(parsed.amount) > 0 ? String(parsed.amount) : '',
  usage: typeof parsed.usage === 'string' && parsed.usage.trim() ? parsed.usage.trim() : '',
  consumerNumber: typeof parsed.consumerNumber === 'string' && parsed.consumerNumber.trim() ? parsed.consumerNumber.trim() : '',
  dueDate: typeof parsed.dueDate === 'string' && parsed.dueDate.trim() ? parsed.dueDate.trim() : '',
});

const hasIncompleteExtraction = (fields) => (
  !fields.type || !fields.provider || !fields.month || !fields.year || !fields.amount
);

function Field({ label, children, error }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-secondary">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-danger">This field is required</span>}
    </label>
  );
}

export default function Upload() {
  const { addBill, bills } = useBillsStore();
  const [fileName, setFileName] = useState('');
  const [form, setForm] = useState({
    type: '',
    provider: '',
    month: '',
    year: '',
    amount: '',
    usage: '',
    consumerNumber: '',
    dueDate: '',
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState('');
  const [extractionStatus, setExtractionStatus] = useState(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const yearOptions = years.includes(form.year) || !form.year ? years : [form.year, ...years];

  const setExtractedForm = (fields) => {
    setForm((current) => ({
      ...current,
      ...fields,
    }));
    setErrors((current) => Object.keys(fields).reduce((next, key) => ({ ...next, [key]: false }), current));
  };

  const extractBillDetails = async (file) => {
    const fileType = file.type || 'application/octet-stream';
    setIsExtracting(true);
    setExtractionStatus(null);
    setSuccess('');

    try {
      const base64Data = await readFileAsBase64(file);
      const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01',
          ...(apiKey ? { 'x-api-key': apiKey } : {}),
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 500,
          messages: [{
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: fileType,
                  data: base64Data,
                },
              },
              {
                type: 'text',
                text: extractionPrompt,
              },
            ],
          }],
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (fileType === 'application/pdf') {
          setExtractionStatus({
            type: 'warning',
            message: 'PDF detected. Please take a photo of your bill or use the manual form below.',
          });
          return;
        }
        throw new Error(data?.error?.message || 'Bill extraction failed');
      }

      const text = data.content?.[0]?.text?.trim() || '';
      const parsed = JSON.parse(text);
      const fields = normalizeExtracted(parsed);

      setExtractedForm(fields);
      setExtractionStatus({
        type: hasIncompleteExtraction(fields) ? 'warning' : 'success',
        message: hasIncompleteExtraction(fields)
          ? 'Could not read all details from the bill. Please fill in the missing fields manually.'
          : 'Bill details extracted. Please review and confirm before saving.',
      });
    } catch {
      setExtractionStatus({
        type: 'warning',
        message: fileType === 'application/pdf'
          ? 'PDF detected. Please take a photo of your bill or use the manual form below.'
          : 'Could not read all details from the bill. Please fill in the missing fields manually.',
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(`${file.name} - ${(file.size / 1024 / 1024).toFixed(1)} MB`);
    await extractBillDetails(file);
  };

  const updateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: false }));
    setSuccess('');
  };

  const saveBill = () => {
    const nextErrors = {
      type: !form.type,
      provider: !form.provider.trim(),
      month: !form.month,
      year: !form.year,
      amount: !form.amount || !Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0,
    };

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    addBill({
      type: form.type,
      provider: form.provider.trim(),
      month: form.month,
      year: form.year,
      amount: Number(form.amount),
      usage: form.usage.trim() || '-',
    });
    setSuccess('Bill saved successfully.');
    setTimeout(() => {
      setForm({ type: '', provider: '', month: '', year: '', amount: '', usage: '', consumerNumber: '', dueDate: '' });
      setFileName('');
      setSuccess('');
      setExtractionStatus(null);
    }, 1500);
  };

  return (
    <div className="space-y-8">
      <section className="card p-5">
        <h1 className="text-base font-semibold text-primary">Add a bill</h1>
        <p className="mb-5 mt-2 text-[13px] text-muted">
          Upload your bill file or enter the details below.
        </p>

        <div className="rounded-md border border-dashed border-[#D1D5DB] bg-[#F8FAFF] p-7 text-center transition-colors hover:bg-accentLight">
          {isExtracting ? (
            <div className="flex flex-col items-center justify-center gap-3">
              <span className="bill-spinner" aria-hidden="true" />
              <p className="text-sm text-secondary">Reading your bill...</p>
            </div>
          ) : (
            <p className="text-sm text-secondary">
              Drag and drop your bill here or{' '}
              <label className="inline-block cursor-pointer text-sm text-accent hover:underline">
                browse files
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={onFile} />
              </label>
            </p>
          )}
        </div>
        <p className="mt-3 text-xs text-muted">Supported: PDF, JPG, PNG - max 10 MB</p>
        {fileName && (
          <div className="mt-5">
            <div className="mb-2 flex justify-between gap-4 text-sm">
              <span className="truncate text-primary">{fileName.split(' - ')[0]}</span>
              <span className="text-secondary">{fileName.split(' - ')[1]}</span>
            </div>
            <div className="h-1 w-full rounded-sm bg-[#D1D5DB]">
              <div className="h-1 w-full rounded-sm bg-accent" />
            </div>
            <p className="mt-2 text-[13px] text-success">File uploaded &mdash; please fill in the details below.</p>
          </div>
        )}

        <div className="my-5 flex items-center gap-4">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs font-medium uppercase tracking-[0.05em] text-muted">or enter manually</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {extractionStatus && (
          <div
            className={`mb-5 rounded border px-[14px] py-2.5 text-[13px] ${
              extractionStatus.type === 'success'
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-success'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-warning'
            }`}
          >
            {extractionStatus.message}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Bill type" error={errors.type}>
            <select className="input" value={form.type} onChange={(event) => updateForm('type', event.target.value)}>
              <option value="">Select bill type</option>
              {billTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </Field>
          <Field label="Provider name" error={errors.provider}>
            <input className="input" type="text" placeholder="e.g. BESCOM, Airtel, IGL" value={form.provider} onChange={(event) => updateForm('provider', event.target.value)} />
          </Field>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-secondary">Month</span>
            <div className="flex gap-2">
              <select className="input w-1/2" value={form.month} onChange={(event) => updateForm('month', event.target.value)}>
                <option value="">Select month</option>
                {monthNames.map((month) => (
                  <option key={month}>{month}</option>
                ))}
              </select>
              <select className="input w-1/2" value={form.year} onChange={(event) => updateForm('year', event.target.value)}>
                <option value="">Select year</option>
                {yearOptions.map((year) => (
                  <option key={year}>{year}</option>
                ))}
              </select>
            </div>
            {(errors.month || errors.year) && <span className="mt-1 block text-xs text-danger">This field is required</span>}
          </label>
          <Field label="Total amount" error={errors.amount}>
            <input className="input" type="number" placeholder="Enter total amount from your bill" value={form.amount} onChange={(event) => updateForm('amount', event.target.value)} />
          </Field>
          <Field label="Usage">
            <input className="input" type="text" placeholder="e.g. 312 kWh or 18 kL" value={form.usage} onChange={(event) => updateForm('usage', event.target.value)} />
          </Field>
          {form.consumerNumber && (
            <Field label="Consumer number">
              <input className="input bg-[#F9FAFB]" type="text" value={form.consumerNumber} readOnly />
            </Field>
          )}
          {form.dueDate && (
            <Field label="Due date">
              <input className="input bg-[#F9FAFB]" type="text" value={form.dueDate} readOnly />
            </Field>
          )}
        </div>

        <p className="mt-1 text-xs text-muted">
          Just enter the total shown on your bill. We handle the rest.
        </p>
        {success && <p className="mt-4 text-[13px] text-success">{success}</p>}
        <button className="primary-button mt-5 w-full" onClick={saveBill}>Save bill</button>
      </section>

      <section>
        <div className="section-label mb-3">Recent uploads</div>
        <div className="card p-5">
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Bill type</th><th>Provider</th><th>Month</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {bills.slice(0, 4).map((bill) => (
                  <tr key={bill.id}>
                    <td>{bill.type}</td><td>{bill.provider}</td><td>{formatBillMonth(bill)}</td><td>{formatRs(bill.amount)}</td><td className="text-success">Processed</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
