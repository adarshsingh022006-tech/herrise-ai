import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  BookOpen,
  Bot,
  Calculator,
  CalendarClock,
  Cpu,
  FileBadge2,
  FileSearch,
  Landmark,
  LayoutDashboard,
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

  const navItems = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/transactions', label: t('nav.transactions'), icon: Wallet },
    { to: '/passport', label: t('nav.passport'), icon: FileBadge2 },
    { to: '/loan-simulator', label: t('nav.loanSimulator'), icon: Calculator },
    { to: '/stress-simulator', label: t('nav.stressSimulator'), icon: Activity },
    { to: '/growth-planner', label: t('nav.growthPlanner'), icon: TrendingUp },
    { to: '/business-digital-twin', label: t('nav.businessTwin'), icon: Cpu },
    { to: '/loan-document-decoder', label: t('nav.loanDecoder'), icon: FileSearch },
    { to: '/fraud-shield', label: t('nav.fraudShield'), icon: ShieldAlert },
    { to: '/coach', label: t('nav.aiCoach'), icon: Bot },
    { to: '/schemes', label: t('nav.schemes'), icon: Landmark },
    { to: '/mentors', label: t('nav.mentors'), icon: Users },
    { to: '/consultations', label: t('nav.consultations'), icon: CalendarClock },
  ];

  if (user?.role === 'mentor' || user?.role === 'admin') {
    navItems.push({ to: '/mentor-dashboard', label: t('nav.mentorPortal'), icon: UserCheck });
  }
  if (user?.role === 'admin') {
    navItems.push({ to: '/admin', label: t('nav.admin'), icon: ShieldEllipsis });
  }

  navItems.push(
    { to: '/guide', label: t('nav.userGuide'), icon: BookOpen },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
    { to: '/privacy', label: t('nav.privacy'), icon: ShieldCheck }
  );

  const linkList = (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-violet-50/80 hover:text-violet-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#131520] lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200/80 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-emerald-500 font-extrabold text-white shadow-sm">
            HR
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
              {t('brand.name')}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              Planning Prototype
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
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl dark:bg-[#131520]">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
              <span className="text-base font-extrabold text-slate-900 dark:text-white">
                {t('brand.name')}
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
