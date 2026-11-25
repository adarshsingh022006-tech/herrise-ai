import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { ResponsiveNavbar } from './ResponsiveNavbar';
import { DisclaimerBanner } from './DisclaimerBanner';
import { useAuth } from '../context/AuthContext';

export function AppShell({ title, subtitle, actions, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { t } = useTranslation();
  const { storageMode } = useAuth();

  return (
    <div className="flex min-h-screen bg-[#faf8f5] dark:bg-[#0f1018]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <ResponsiveNavbar onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {storageMode === 'non-persistent-preview' && (
            <DisclaimerBanner
              variant="warning"
              message={t('disclaimers.nonPersistent')}
              className="no-print mb-4"
            />
          )}

          {(title || actions) && (
            <div className="no-print mb-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                {title && (
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
                )}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
