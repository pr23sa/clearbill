# ClearBill

A smart bill analyzer web app that helps Indian households upload, 
track, compare, and understand all their utility bills in one place.

---

## What it does

- Upload any Indian utility bill as a photo or image
- AI reads the bill and fills in the details automatically
- Track bills across months — electricity, water, gas, internet, phone, rent, insurance
- Compare two months of the same bill type side by side
- See spending trends and patterns in Analytics
- Get anomaly alerts and saving tips in Insights

---

## Tech stack

| Technology | Purpose |
|---|---|
| React 18 | Frontend framework |
| Vite | Build tool |
| Tailwind CSS | Styling |
| Chart.js | Charts and graphs |
| Claude API (claude-sonnet-4-6) | AI bill extraction |
| localStorage | Bill data storage |

---

## Project structure
clearbill/

├── public/

├── src/

│   ├── components/        reusable UI components

│   ├── screens/

│   │   ├── Upload.jsx     upload and manual entry

│   │   ├── Bills.jsx      bill history and filters

│   │   ├── Compare.jsx    side by side comparison

│   │   ├── Analytics.jsx  charts and spending trends

│   │   └── Insights.jsx   anomalies and recommendations

│   ├── store/

│   │   └── billsStore.js  global state with localStorage

│   ├── App.jsx            main app and navigation

│   ├── main.jsx           entry point

│   └── styles.css         global styles

├── index.html

├── package.json

├── tailwind.config.js

├── postcss.config.js

└── vite.config.js

---

## Getting started

### Requirements
- Node.js version 18 or above
- npm

### Steps

**1. Clone the repository**
git clone https://github.com/your-username/clearbill.git

**2. Go into the project folder**
cd clearbill

**3. Install dependencies**
npm install

**4. Start the app**
npm run dev

**5. Open in browser**


---

## How to use

**Step 1 — Add your bills**
- Go to the Upload screen
- Take a photo of your bill and upload it
- Claude AI will read and fill the details automatically
- Review the details and click Save bill

**Step 2 — View your bills**
- Go to the Bills screen
- Filter by bill type, month, or year
- All your added bills appear here

**Step 3 — Compare bills**
- Go to the Compare screen
- Select a bill type (e.g. Electricity)
- Select two months to compare
- See what changed and by how much

**Step 4 — Check Analytics**
- Go to Analytics to see your spending trends
- Charts update automatically based on your bills

**Step 5 — Read Insights**
- Go to Insights for anomaly alerts
- Get personalized recommendations based on your bills

---

## Supported bill types

- Electricity — BESCOM, MSEDCL, TNEB, TSSPDCL, UPPCL and all state DISCOMs
- Water — BWSSB, DJB, MCGM, HMWSSB and municipal boards
- Gas — IGL, MGL, GAIL, Adani Gas, Gujarat Gas
- Internet — Airtel, Jio, BSNL, ACT Fibernet, Hathway
- Phone — Airtel, Jio, Vi, BSNL
- Insurance — LIC, Star Health, HDFC Ergo, New India
- Rent and other bills

---

## Features

### Upload screen
- Drag and drop or browse to upload a bill image
- AI auto-fills bill type, provider, month, year, amount, usage
- Manual entry fallback with simple 4-field form
- Shows recent uploads at the bottom

### Bills screen
- Clean table of all bills
- Filter by type, month, year — no button needed, filters instantly
- Color coded bill type indicators on each row
- Delete any bill with confirmation

### Compare screen
- Pick a bill type then pick two months
- Newest month always shown as Bill A
- Amount difference in red if price went up, green if went down
- Usage comparison with unit (kWh, kL, SCM)
- Cost per unit calculation for electricity bills
- Plain English summary sentence

### Analytics screen
- Total spend and monthly average from real bill data
- Stacked bar chart — monthly spend by bill type
- Horizontal bar — spend split by bill type
- Year over year line chart (shows when 2+ years of data exist)
- All charts update as you add more bills

### Insights screen
- Anomaly detection — flags any bill 15% above your average for that type
- Cost breakdown insights based on your actual spending
- Recommendations that update based on your real bill patterns

---


