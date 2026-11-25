import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HelpCircle, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { useToast } from './ToastProvider';

export function ResponsiveNavbar({ onOpenSidebar }) {
  const { t } = useTranslation();
  const { user, logout, storageMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast('Logged out cleanly.', 'info');
    navigate('/');
  };

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-[#131520]/90">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-200"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link to="/dashboard" className="text-sm font-extrabold text-slate-900 lg:hidden dark:text-white">
          {t('brand.name')}
        </Link>

        {storageMode === 'non-persistent-preview' && (
          <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 sm:inline-flex dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
            Non-Persistent Demo Preview (DB Offline)
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          to="/guide"
          className="inline-flex items-center gap-1 rounded-xl border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('nav.userGuide')}</span>
        </Link>
        <LanguageSwitcher compact />
        <ThemeToggle />
        {user && (
          <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex dark:border-slate-700 dark:bg-slate-800/60">
            <div className="text-right">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{user.name}</div>
              <div className="text-[10px] uppercase tracking-wider text-violet-600 dark:text-violet-400">
                {user.role} {user.isDemoAccount ? '• Demo' : ''}
              </div>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          aria-label={t('nav.logout')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-rose-950/40"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{t('nav.logout')}</span>
        </button>
      </div>
    </header>
  );
}
