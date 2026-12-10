import React, { useState } from 'react';
import { DataProvider, useData } from './context/DataContext';
import { LandingPage } from './views/LandingPage';
import { AuthPage } from './views/AuthPage';
import { AdminPanel } from './views/AdminPanel';
import { VerifierDashboard } from './views/VerifierDashboard';
import { OrgDashboard } from './views/OrgDashboard';
import { VendorDashboard } from './views/VendorDashboard';
import { RecyclerDashboard } from './views/RecyclerDashboard';
import { VerifiedBadge } from './components/VerifiedBadge';
import { EcoSyncLogo } from './components/landing/EcoSyncLogo';
import type { UserRole } from './types/ecosync';
import {
  FlaskConical,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Shield,
  X,
} from 'lucide-react';

const AppContent: React.FC = () => {
  const {
    currentUser,
    isDemoMode,
    isLoading,
    logout,
    enterDemoMode,
    exitDemoMode,
    setDemoRole,
  } = useData();

  const [currentView, setCurrentView] = useState<string>('landing');
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [authRole, setAuthRole] = useState<Exclude<UserRole, 'Admin' | 'Verifier'>>('Organization');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigate = (view: string) => {
    if (view === 'auth') {
      setAuthTab('login');
    }
    setCurrentView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignupWithRole = (role: Exclude<UserRole, 'Admin' | 'Verifier'>) => {
    setAuthTab('signup');
    setAuthRole(role);
    setCurrentView('auth');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = () => {
    setCurrentView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterDemo = () => {
    setCurrentView('dashboard');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickDemoFromNav = () => {
    enterDemoMode('Organization');
    handleEnterDemo();
  };

  const handleLogout = async () => {
    await logout();
    setCurrentView('landing');
  };

  const handleExitDemo = () => {
    exitDemoMode();
    setCurrentView('landing');
  };

  const renderActiveView = () => {
    if (isLoading && !isDemoMode && currentView === 'dashboard') {
      return (
        <div className="max-w-md mx-auto my-20 bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <p className="text-sm font-bold text-slate-700">Loading your EcoSync workspace...</p>
        </div>
      );
    }

    if (currentView === 'landing') {
      return (
        <LandingPage
          onNavigate={handleNavigate}
          onEnterDemo={handleEnterDemo}
          onSignupWithRole={handleSignupWithRole}
        />
      );
    }

    if (currentView === 'auth') {
      return (
        <AuthPage
          onLoginSuccess={handleLoginSuccess}
          onEnterDemo={handleEnterDemo}
          initialTab={authTab}
          initialRole={authRole}
        />
      );
    }

    if (currentView === 'dashboard') {
      if (!currentUser) {
        return (
          <AuthPage
            onLoginSuccess={handleLoginSuccess}
            onEnterDemo={handleEnterDemo}
            initialTab="login"
          />
        );
      }
      switch (currentUser.role) {
        case 'Admin':
          return <AdminPanel />;
        case 'Verifier':
          return <VerifierDashboard />;
        case 'Organization':
          return <OrgDashboard />;
        case 'Vendor':
          return <VendorDashboard />;
        case 'Recycler':
          return <RecyclerDashboard />;
        default:
          return (
            <LandingPage
              onNavigate={handleNavigate}
              onEnterDemo={handleEnterDemo}
              onSignupWithRole={handleSignupWithRole}
            />
          );
      }
    }

    return (
      <LandingPage
        onNavigate={handleNavigate}
        onEnterDemo={handleEnterDemo}
        onSignupWithRole={handleSignupWithRole}
      />
    );
  };

  const navLinks = [
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Calculator', href: '#calculator' },
    { label: 'For Partners', href: '#roles' },
    { label: 'FAQ', href: '#faq' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* Guest Demo Mode Banner (Shown ONLY when user opts into Guest Sandbox) */}
      {isDemoMode && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900">
          <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
            <div className="flex items-center gap-2 font-semibold">
              <FlaskConical size={14} className="text-amber-600 shrink-0" />
              <span>
                <strong className="font-bold">Interactive Guest Demo Mode:</strong> Exploring with
                sample data in your browser.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  exitDemoMode();
                  handleNavigate('auth');
                }}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold transition"
              >
                Sign In with Real Account
              </button>
              <button
                type="button"
                onClick={handleExitDemo}
                className="px-2.5 py-1 bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 rounded font-bold transition inline-flex items-center gap-1"
              >
                <X size={12} />
                Exit Demo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/70 px-4 md:px-8 py-3">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-4">
          {/* Left: New EcoSync Logo */}
          <button
            type="button"
            onClick={() => handleNavigate('landing')}
            className="cursor-pointer focus:outline-none"
            aria-label="EcoSync Home"
          >
            <EcoSyncLogo variant="light" size={34} />
          </button>

          {/* Center Navigation */}
          {currentView === 'landing' ? (
            <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="hover:text-emerald-600 transition"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          ) : (
            <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
              <button
                type="button"
                onClick={() => handleNavigate('landing')}
                className="flex items-center gap-1.5 text-slate-600 hover:text-emerald-600 transition"
              >
                <Home size={15} />
                Home
              </button>
              {currentUser && (
                <button
                  type="button"
                  onClick={() => handleNavigate('dashboard')}
                  className={`flex items-center gap-1.5 transition ${
                    currentView === 'dashboard'
                      ? 'text-emerald-600'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutDashboard size={15} />
                  My Dashboard
                </button>
              )}
            </nav>
          )}

          {/* Right Actions */}
          <div className="flex items-center gap-2.5 text-xs">
            {currentUser ? (
              <div className="flex items-center gap-2.5">
                {currentView === 'landing' && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('dashboard')}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold transition shadow-2xs"
                  >
                    <LayoutDashboard size={14} />
                    Dashboard
                  </button>
                )}
                <div className="text-right hidden lg:block space-y-0.5">
                  <div className="flex items-center justify-end gap-1.5">
                    <span className="text-slate-800 font-bold">{currentUser.name}</span>
                    <VerifiedBadge isVerified={currentUser.isVerified} compact />
                  </div>
                  <span className="text-slate-500 font-mono text-[10px] block">
                    {currentUser.role}
                    {isDemoMode ? ' • Demo' : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-lg border border-slate-200 transition inline-flex items-center gap-1.5 font-bold"
                  title="Sign Out"
                >
                  <LogOut size={14} />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                {!isDemoMode && (
                  <button
                    type="button"
                    onClick={handleQuickDemoFromNav}
                    className="px-3.5 py-2 text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-bold rounded-lg transition text-xs"
                  >
                    Try Demo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleNavigate('auth')}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-sm transition inline-flex items-center gap-1.5 text-xs sm:text-sm"
                >
                  <LogIn size={14} />
                  Sign In
                </button>
              </div>
            )}

            {/* Mobile Hamburger Drawer Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden pt-3 pb-2 mt-3 border-t border-slate-200 space-y-2 text-sm">
            {currentView === 'landing' ? (
              <div className="flex flex-col space-y-1.5">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-2 py-1.5 font-semibold text-slate-700 hover:text-emerald-600 rounded"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ) : (
              <div className="flex flex-col space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleNavigate('landing')}
                  className="px-2 py-1.5 text-left font-semibold text-slate-700 hover:text-emerald-600"
                >
                  Home
                </button>
                {currentUser && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('dashboard')}
                    className="px-2 py-1.5 text-left font-semibold text-emerald-700"
                  >
                    My Dashboard
                  </button>
                )}
              </div>
            )}

            {!currentUser && (
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                {!isDemoMode && (
                  <button
                    type="button"
                    onClick={handleQuickDemoFromNav}
                    className="w-1/2 py-2 bg-slate-100 text-slate-800 font-bold rounded-lg text-xs"
                  >
                    Try Demo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleNavigate('auth')}
                  className="w-full py-2 bg-emerald-600 text-white font-bold rounded-lg text-xs"
                >
                  Sign In / Get Started
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main Content Area */}
      {currentView === 'landing' ? (
        <main className="flex-1 w-full">{renderActiveView()}</main>
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-8">
          {renderActiveView()}
        </main>
      )}

      {/* Sandbox Controller (Shown ONLY in Guest Demo Mode) */}
      {isDemoMode && (
        <div className="sticky bottom-0 z-50 bg-white/95 border-t border-slate-200 p-4 shadow-xl backdrop-blur-md">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse"></span>
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                <Shield size={14} className="text-violet-600" />
                Guest Demo Role Switcher
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-500">Switch Demo Role:</span>
              <button
                type="button"
                onClick={() => {
                  setDemoRole('Guest');
                  handleNavigate('landing');
                }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded transition font-medium"
              >
                Guest Explorer
              </button>
              <button
                type="button"
                onClick={() => {
                  setDemoRole('Admin');
                  handleNavigate('dashboard');
                }}
                className="px-2.5 py-1 bg-violet-100 hover:bg-violet-200 text-violet-800 border border-violet-200 rounded transition font-semibold"
              >
                Admin (Governor)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDemoRole('Verifier');
                  handleNavigate('dashboard');
                }}
                className="px-2.5 py-1 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 rounded transition font-semibold"
              >
                Verifier (Employee)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDemoRole('Organization');
                  handleNavigate('dashboard');
                }}
                className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-200 rounded transition font-semibold"
              >
                Tata Corp (Org)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDemoRole('Vendor');
                  handleNavigate('dashboard');
                }}
                className="px-2.5 py-1 bg-blue-100 hover:bg-blue-200 text-blue-800 border border-blue-200 rounded transition font-semibold"
              >
                GreenVolt (Vendor)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDemoRole('Recycler');
                  handleNavigate('dashboard');
                }}
                className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 border border-amber-200 rounded transition font-semibold"
              >
                CleanCycle (Recycler)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-landing Footer */}
      {currentView !== 'landing' && (
        <footer className="bg-white border-t border-slate-200 py-5 text-center text-slate-500 text-xs">
          <p className="max-w-md mx-auto">
            EcoSync: Clean hardware upgrades &amp; verified e-waste recycling in one loop.
          </p>
        </footer>
      )}
    </div>
  );
};

function App() {
  return (
    <DataProvider>
      <AppContent />
    </DataProvider>
  );
}

export default App;
