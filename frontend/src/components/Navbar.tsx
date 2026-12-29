import { FileCheck2, LayoutDashboard, Plus, Menu, X } from 'lucide-react';
import { useState } from 'react';

export type ActiveView = 'dashboard' | 'new' | 'analysis';

interface NavbarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  geminiConfigured: boolean | null;
}

export function Navbar({ activeView, onNavigate, geminiConfigured }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: ActiveView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white shadow-sm">
            <FileCheck2 className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-navy-900">BriefReady</span>
            <span className="hidden text-xs text-slate-500 sm:block">
              AI Requirement & Brief Studio
            </span>
          </div>
        </button>

        <nav className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeView === 'dashboard'
                ? 'bg-slate-100 text-navy-900'
                : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => handleNav('new')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            New Project Analysis
          </button>

          {geminiConfigured !== null && (
            <span
              className={`ml-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                geminiConfigured
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
              title={
                geminiConfigured
                  ? 'GEMINI_API_KEY is configured on the backend'
                  : 'GEMINI_API_KEY is not configured in .env'
              }
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  geminiConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {geminiConfigured ? 'Gemini Ready' : 'API Key Needed'}
            </span>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                activeView === 'dashboard'
                  ? 'bg-slate-100 text-navy-900'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => handleNav('new')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white"
            >
              <Plus className="h-4 w-4" />
              New Project Analysis
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
