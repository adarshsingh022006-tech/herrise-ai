import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { ChatPanel } from '../components/ChatPanel';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { useToast } from '../components/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_LANGUAGES } from '../i18n';

const VALID_LANGS = SUPPORTED_LANGUAGES.map((l) => l.code);

export default function CoachPage() {
  const { i18n } = useTranslation();
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [externalAiConfigured, setExternalAiConfigured] = useState(false);
  const [includeContext, setIncludeContext] = useState(true);
  const [consentModalOpen, setConsentModalOpen] = useState(false);

  useEffect(() => {
    api
      .get('/assistant/history')
      .then(({ data }) => {
        setMessages(data.messages || []);
        setExternalAiConfigured(Boolean(data.externalAiConfigured));
      })
      .catch(() => {});
  }, []);

  const handleConsentToggle = async (nextConsent) => {
    try {
      await api.patch('/assistant/consent', { aiExternalConsent: nextConsent });
      setUser((prev) => (prev ? { ...prev, aiExternalConsent: nextConsent } : prev));
      setConsentModalOpen(false);
      showToast(
        nextConsent
          ? 'External AI processing permission enabled.'
          : 'External AI processing permission turned off. Using local Demo Guidance.',
        'info'
      );
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleSend = async (text) => {
    setInput('');
    const optimisticUser = { role: 'user', content: text };
    setMessages((prev) => [...prev, optimisticUser]);
    setLoading(true);
    try {
      const { data } = await api.post('/assistant/chat', {
        message: text,
        language: VALID_LANGS.includes(i18n.language) ? i18n.language : 'en',
        includeFinancialContext: includeContext,
      });
      setMessages((prev) => [...prev, data.reply]);
      setExternalAiConfigured(Boolean(data.externalAiConfigured));
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    try {
      await api.delete('/assistant/history');
      setMessages([]);
      showToast('Conversation cleared.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const usingExternalAi = externalAiConfigured && user?.aiExternalConsent;

  return (
    <AppShell
      title="AI Financial Assistant"
      subtitle="Context-aware guidance on your cash flow, expenses, Financial Decision Twin, loan terms, and growth scenarios."
    >
      <DisclaimerBanner
        className="mb-4"
        message="Vyapaar AI Financial Assistant provides educational explanations only—not regulated financial advice. Never type Aadhaar, PAN, bank account numbers, or passwords."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#171926]">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(e) => setIncludeContext(e.target.checked)}
              className="h-4 w-4 rounded accent-violet-600"
            />
            <span>Personalize explanations using my recorded monthly summary</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span className="text-slate-600 dark:text-slate-300">
            External AI Consent:{' '}
            <strong>{user?.aiExternalConsent ? 'Granted' : 'Not granted (Local Demo Guidance)'}</strong>
          </span>
          {externalAiConfigured && (
            <button
              type="button"
              onClick={() => setConsentModalOpen(true)}
              className="font-bold text-violet-600 hover:underline"
            >
              Manage Permission
            </button>
          )}
        </div>
      </div>

      <ChatPanel
        messages={messages}
        input={input}
        onInputChange={setInput}
        onSend={handleSend}
        onClear={handleClear}
        loading={loading}
        modeLabel={usingExternalAi ? 'AI Guidance' : 'Demo Guidance'}
      />

      {consentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="card-surface max-w-md p-6">
            <h3 className="text-base font-bold">Permission for External AI Service</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              When enabled, your question and non-identifying business summary (category, city/state, average monthly revenue/expenses) are sent server-side to Gemini to generate educational explanations. You can turn this off anytime and still use local Demo Guidance.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => handleConsentToggle(false)}
                className="btn-secondary"
              >
                Use Local Demo Only
              </button>
              <button
                type="button"
                onClick={() => handleConsentToggle(true)}
                className="btn-primary"
              >
                Allow External AI
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
