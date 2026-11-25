import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ToastProvider';
import { SUPPORTED_LANGUAGES } from '../i18n';

export function LanguageSwitcher({ compact = false }) {
  const { i18n, t } = useTranslation();
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const handleChange = async (lang) => {
    await i18n.changeLanguage(lang);
    localStorage.setItem('herrise_lang', lang);
    if (user) {
      try {
        const { data } = await api.patch('/auth/preferences', { preferredLanguage: lang });
        setUser(data.user);
      } catch {
        // Local UI still switches cleanly even if preference sync fails
      }
    }
    showToast(t('notifications.languageChanged'), 'info');
  };

  return (
    <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
      <Languages className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
      <select
        aria-label="Language selector"
        value={i18n.language}
        onChange={(e) => handleChange(e.target.value)}
        className="cursor-pointer bg-transparent text-xs font-semibold text-slate-700 focus:outline-none dark:text-slate-100"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
          >
            {compact ? lang.native : `${lang.native} (${lang.label})`}
          </option>
        ))}
      </select>
    </div>
  );
}
