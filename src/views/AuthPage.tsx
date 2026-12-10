import React, { useEffect, useState } from 'react';
import { useData } from '../context/DataContext';
import type { UserRole } from '../types/ecosync';
import {
  CheckCircle,
  Compass,
  KeyRound,
  LogIn,
  MailCheck,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';

interface AuthPageProps {
  onLoginSuccess: () => void;
  onEnterDemo: () => void;
  initialTab?: 'login' | 'signup';
  initialRole?: Exclude<UserRole, 'Admin' | 'Verifier'>;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onLoginSuccess,
  onEnterDemo,
  initialTab = 'login',
  initialRole = 'Organization',
}) => {
  const { login, signup, sendPasswordReset, isSupabaseConfigured, enterDemoMode } = useData();
  const [activeTab, setActiveTab] = useState<'login' | 'signup' | 'reset'>(initialTab);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupRole, setSignupRole] = useState<Exclude<UserRole, 'Admin' | 'Verifier'>>(initialRole);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setSignupRole(initialRole);
  }, [initialRole]);

  const [resetEmail, setResetEmail] = useState('');
  const [authError, setAuthError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setInfoMessage('');
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Please enter both your email and password.');
      return;
    }
    setSubmitting(true);
    const res = await login(loginEmail, loginPassword);
    setSubmitting(false);
    if (res.error) {
      setAuthError(res.error);
      return;
    }
    onLoginSuccess();
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setInfoMessage('');
    if (!signupName.trim() || !signupEmail.trim() || !signupPassword) {
      setAuthError('Please complete all registration fields.');
      return;
    }
    if (signupPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const res = await signup(signupName, signupEmail, signupPassword, signupRole);
    setSubmitting(false);

    if (res.error) {
      setAuthError(res.error);
      return;
    }
    if (res.needsEmailConfirmation) {
      setInfoMessage(
        'Account created! Please check your inbox and confirm your email address, then sign in.'
      );
      setActiveTab('login');
      setLoginEmail(signupEmail);
      return;
    }
    onLoginSuccess();
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setInfoMessage('');
    if (!resetEmail.trim()) {
      setAuthError('Enter your registered email address.');
      return;
    }
    setSubmitting(true);
    const res = await sendPasswordReset(resetEmail);
    setSubmitting(false);
    if (res.error) {
      setAuthError(res.error);
      return;
    }
    setInfoMessage('Password reset instructions have been sent to your email.');
  };

  const handleLaunchGuestDemo = () => {
    enterDemoMode('Organization');
    onEnterDemo();
  };

  return (
    <div className="max-w-md mx-auto my-8 space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-md">
        {/* Header Tabs */}
        <div className="flex border-b border-slate-200">
          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setAuthError('');
              setInfoMessage('');
            }}
            className={`flex-1 py-4 text-center font-bold text-sm transition-colors duration-200 flex items-center justify-center gap-2 ${
              activeTab === 'login' || activeTab === 'reset'
                ? 'text-emerald-600 bg-slate-50 border-b-2 border-emerald-500'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50/50'
            }`}
          >
            <LogIn size={16} />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('signup');
              setAuthError('');
              setInfoMessage('');
            }}
            className={`flex-1 py-4 text-center font-bold text-sm transition-colors duration-200 flex items-center justify-center gap-2 ${
              activeTab === 'signup'
                ? 'text-emerald-600 bg-slate-50 border-b-2 border-emerald-500'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50/50'
            }`}
          >
            <UserPlus size={16} />
            Create Account
          </button>
        </div>

        <div className="p-6 md:p-8 space-y-5">
          {!isSupabaseConfigured && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-xs leading-relaxed">
              <p className="font-bold">Live Database Keys Not Configured</p>
              <p className="mt-0.5">
                Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to{' '}
                <code className="font-mono">.env.local</code> for live accounts, or launch Guest Demo below.
              </p>
            </div>
          )}

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-semibold">
              {authError}
            </div>
          )}

          {infoMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-start gap-2">
              <MailCheck size={16} className="shrink-0 mt-0.5 text-emerald-600" />
              <span>{infoMessage}</span>
            </div>
          )}

          {activeTab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Email Address
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('reset');
                      setAuthError('');
                      setInfoMessage('');
                    }}
                    className="text-[11px] font-semibold text-emerald-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold rounded-lg shadow-md transition duration-200 text-sm"
              >
                {submitting ? 'Signing In...' : 'Sign In to EcoSync'}
              </button>
            </form>
          )}

          {activeTab === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <KeyRound size={15} className="text-emerald-600" />
                <span>Enter your account email to receive a password reset link.</span>
              </div>
              <input
                type="email"
                placeholder="name@company.com"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 text-sm"
                required
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('login')}
                  className="w-1/3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-2/3 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold rounded-lg text-sm"
                >
                  {submitting ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Company / Entity Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acme Manufacturing Pvt Ltd"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Work Email Address
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="contact@company.com"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Password (min. 6 characters)
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  minLength={6}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Platform Role
                </label>
                <select
                  value={signupRole}
                  onChange={(e) => setSignupRole(e.target.value as Exclude<UserRole, 'Admin' | 'Verifier'>)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-emerald-500 text-sm"
                >
                  <option value="Organization">Organization (Buyer — Upgrades & ESG)</option>
                  <option value="Vendor">Vendor (Hardware Supplier & Bidder)</option>
                  <option value="Recycler">Recycler (Certified E-Waste Processor)</option>
                </select>
              </div>

              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-2">
                <CheckCircle size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Instant Access:</strong> Start using the platform immediately. An Admin can
                  award a <strong>Verified Partner</strong> trust badge after due diligence.
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold rounded-lg shadow-md transition duration-200 text-sm"
              >
                {submitting ? 'Creating Account...' : 'Create B2B Account'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Explicit Opt-In Guest Demo Mode */}
      <div className="bg-white/95 border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 shrink-0">
            <Compass size={18} />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">Just Exploring as a Guest?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Launch our isolated <strong>Interactive Guest Demo</strong> to test every role
              (Organization, Vendor, Recycler, Admin) with sample data—no sign-up required.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLaunchGuestDemo}
          className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs transition flex items-center justify-center gap-2"
        >
          <ShieldCheck size={15} className="text-emerald-400" />
          Explore as Guest (Interactive Demo Sandbox)
        </button>
      </div>
    </div>
  );
};
