import Upload from './screens/Upload.jsx';
import Bills from './screens/Bills.jsx';
import Compare from './screens/Compare.jsx';
import Analytics from './screens/Analytics.jsx';
import Insights from './screens/Insights.jsx';
import { useState } from 'react';
import { BillsProvider, useBillsStore } from './store/billsStore.js';

const tabs = [
  { label: 'Upload', component: Upload },
  { label: 'Bills', component: Bills },
  { label: 'Compare', component: Compare },
  { label: 'Analytics', component: Analytics },
  { label: 'Insights', component: Insights },
];

function AuthField({ label, type, placeholder, helper }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-[#374151]">{label}</span>
      <input
        className="h-10 w-full rounded border border-[#D1D5DB] px-3 text-sm text-primary outline-none focus:border-accent"
        type={type}
        placeholder={placeholder}
      />
      {helper && <span className="mt-1.5 block text-xs text-muted">{helper}</span>}
    </label>
  );
}

function AuthPage({ mode, onModeChange, onEnterApp }) {
  const isLogin = mode === 'login';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-page px-4">
      <section className="w-full max-w-[400px] rounded-lg border border-border bg-white p-10">
        <div className="text-center">
          <div className="text-2xl font-bold text-accent">ClearBill</div>
          <p className="mb-8 mt-2 text-[13px] text-muted">
            Track, compare and understand all your bills in one place
          </p>
        </div>

        {isLogin ? (
          <>
            <h1 className="mb-1 text-lg font-semibold text-primary">Welcome back</h1>
            <p className="mb-6 text-[13px] text-muted">Enter your details to continue</p>

            <div className="space-y-4">
              <AuthField label="Email address" type="email" placeholder="you@example.com" />
              <AuthField label="Password" type="password" placeholder="Enter your password" />
            </div>

            <div className="mb-5 mt-3 text-right">
              <a href="#" className="text-xs text-accent hover:underline">Forgot password?</a>
            </div>

            <button className="w-full rounded bg-accent py-2.5 text-[15px] font-medium text-white" onClick={onEnterApp}>
              Log in
            </button>

            <p className="mt-6 text-center text-[13px] text-secondary">
              Don't have an account?{' '}
              <button className="text-accent hover:underline" onClick={() => onModeChange('signup')}>Sign up</button>
            </p>
          </>
        ) : (
          <>
            <h1 className="mb-1 text-lg font-semibold text-primary">Create your account</h1>
            <p className="mb-6 text-[13px] text-muted">Start tracking your bills for free</p>

            <div className="space-y-4">
              <AuthField label="Full name" type="text" placeholder="Your full name" />
              <AuthField label="Email address" type="email" placeholder="you@example.com" />
              <AuthField label="Password" type="password" placeholder="Create a password" />
              <AuthField label="Confirm password" type="password" placeholder="Repeat your password" helper="Use at least 8 characters" />
            </div>

            <button className="mt-6 w-full rounded bg-accent py-2.5 text-[15px] font-medium text-white" onClick={onEnterApp}>
              Create account
            </button>

            <p className="mt-6 text-center text-[13px] text-secondary">
              Already have an account?{' '}
              <button className="text-accent hover:underline" onClick={() => onModeChange('login')}>Log in</button>
            </p>
          </>
        )}
      </section>
      <footer className="mt-6 text-center text-xs text-muted">ClearBill - your bills, made simple</footer>
    </div>
  );
}

function WelcomeBanner({ onGoUpload }) {
  return (
    <section className="card p-10 text-center">
      <h1 className="text-lg font-semibold text-primary">Welcome to ClearBill</h1>
      <p className="mt-2 text-sm text-secondary">
        Start by adding your first bill. Upload a file or enter the details manually.
      </p>
      <button className="primary-button mt-5 px-5" onClick={onGoUpload}>Add your first bill</button>
    </section>
  );
}

function AppShell() {
  const [active, setActive] = useState('Upload');
  const [authMode, setAuthMode] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { bills } = useBillsStore();
  const ActiveScreen = tabs.find((tab) => tab.label === active).component;

  if (!isAuthenticated) {
    return (
      <AuthPage
        mode={authMode}
        onModeChange={setAuthMode}
        onEnterApp={() => setIsAuthenticated(true)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-page">
      <header className="fixed inset-x-0 top-0 z-20 h-[60px] border-b border-border bg-white">
        <div className="flex h-full items-center px-5 sm:px-10">
          <div className="w-[150px] text-[20px] font-bold tracking-[-0.3px] text-accent">ClearBill</div>
          <nav className="flex flex-1 items-center justify-start gap-1 overflow-x-auto sm:justify-center">
            {tabs.map((tab) => (
              <button
                key={tab.label}
                onClick={() => setActive(tab.label)}
                className={`rounded border-b-2 px-4 py-1.5 text-sm font-medium ${
                  active === tab.label
                    ? 'border-accent bg-accentLight text-accent'
                    : 'border-transparent bg-[#F3F4F6] text-secondary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
          <div className="hidden w-[150px] sm:block" />
        </div>
      </header>
      <main className="page-shell px-10 pb-10 pt-[92px]">
        {bills.length === 0 && active !== 'Upload' && (
          <WelcomeBanner onGoUpload={() => setActive('Upload')} />
        )}
        <div className={bills.length === 0 && active !== 'Upload' ? 'mt-6' : ''}>
          <ActiveScreen onNavigate={setActive} />
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BillsProvider>
      <AppShell />
    </BillsProvider>
  );
}
