import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  BookOpen,
  Bot,
  Calculator,
  Cpu,
  FileBarChart2,
  FileSearch,
  Landmark,
  LayoutDashboard,
  PiggyBank,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShieldEllipsis,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Sidebar({ open, onClose }) {
  const { t } = useTranslation();
  const { user } = useAuth();

  // Exact 9-item primary fintech SaaS navigation from HerRise AI 2.0 spec
  const primaryNav = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/coach', label: t('nav.aiCoach'), icon: Bot },
    {
      to: '/business-digital-twin',
      label: t('nav.businessTwin'),
      icon: Cpu,
      badge: 'Flagship',
    },
    { to: '/transactions', label: t('nav.transactions'), icon: Wallet },
    { to: '/loan-document-decoder', label: t('nav.loanDecoder'), icon: FileSearch },
    { to: '/growth-planner', label: t('nav.growthPlanner'), icon: TrendingUp },
    { to: '/community-savings', label: t('nav.communitySavings'), icon: PiggyBank },
    { to: '/passport', label: t('nav.passport'), icon: FileBarChart2 },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
  ];

  // Compact secondary tools preserving all existing routes without overcrowding
  const secondaryNav = [
    { to: '/loan-simulator', label: t('nav.loanSimulator'), icon: Calculator },
    { to: '/stress-simulator', label: t('nav.stressSimulator'), icon: Activity },
    { to: '/fraud-shield', label: t('nav.fraudShield'), icon: ShieldAlert },
    { to: '/schemes', label: t('nav.schemes'), icon: Landmark },
    { to: '/mentors', label: t('nav.mentors'), icon: Users },
    { to: '/guide', label: t('nav.userGuide'), icon: BookOpen },
    { to: '/privacy', label: t('nav.privacy'), icon: ShieldCheck },
  ];

  if (user?.role === 'mentor' || user?.role === 'admin') {
    secondaryNav.unshift({ to: '/mentor-dashboard', label: t('nav.mentorPortal'), icon: UserCheck });
  }
  if (user?.role === 'admin') {
    secondaryNav.unshift({ to: '/admin', label: t('nav.admin'), icon: ShieldEllipsis });
  }

  const renderLinks = (items, compact = false) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onClose}
          className={({ isActive }) =>
            `flex items-center justify-between gap-2.5 rounded-xl px-3 ${
              compact ? 'py-2 text-xs' : 'py-2.5 text-sm'
            } font-medium transition ${
              isActive
                ? 'bg-gradient-to-r from-blue-600 to-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
            }`
          }
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </span>
          {item.badge && (
            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              {item.badge}
            </span>
          )}
        </NavLink>
      );
    });

  const linkList = (
    <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
      <div className="space-y-1">{renderLinks(primaryNav)}</div>

      <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-slate-800">
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          More Tools &amp; Safety
        </p>
        <div className="space-y-0.5">{renderLinks(secondaryNav, true)}</div>
      </div>
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#0f1522] lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200/90 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 font-extrabold text-white shadow-sm">
            HR
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
              HerRise AI 2.0
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Financial Intelligence
            </div>
          </div>
        </div>
        {linkList}
      </aside>

      {/* Mobile Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl dark:bg-[#0f1522]">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
              <span className="text-base font-extrabold text-slate-900 dark:text-white">
                HerRise AI 2.0
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {linkList}
          </aside>
        </div>
      )}
    </>
  );
}
