import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { AudioExplainButton } from '../components/AudioExplainButton';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { useToast } from '../components/ToastProvider';

function HighlightedMessage({ text, excerpts = [] }) {
  if (!text) return null;
  const cleanExcerpts = excerpts.filter(Boolean);
  if (!cleanExcerpts.length) {
    return <p className="whitespace-pre-wrap text-xs leading-relaxed">{text}</p>;
  }

  // Highlight matched excerpts safely as static text spans (never clickable links)
  const escaped = cleanExcerpts.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <p className="whitespace-pre-wrap text-xs leading-relaxed">
      {parts.map((part, idx) => {
        const isMatch = cleanExcerpts.some((e) => e.toLowerCase() === part.toLowerCase());
        return isMatch ? (
          <mark
            key={idx}
            className="rounded bg-rose-200 px-1 py-0.5 font-bold text-rose-950 dark:bg-rose-900/80 dark:text-rose-100"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        );
      })}
    </p>
  );
}

export default function FraudShieldPage() {
  const { i18n } = useTranslation();
  const { showToast } = useToast();

  const [message, setMessage] = useState('');
  const [offerDetails, setOfferDetails] = useState('');
  const [saveOptIn, setSaveOptIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [samples, setSamples] = useState([]);
  const [savedReports, setSavedReports] = useState([]);

  const loadData = async () => {
    try {
      const [sRes, savedRes] = await Promise.all([
        api.get('/fraud-shield/samples'),
        api.get('/fraud-shield/saved'),
      ]);
      setSamples(sRes.data.samples || []);
      setSavedReports(savedRes.data.reports || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAnalyze = async (overrideText = null) => {
    const textToScreen = (overrideText ?? message).trim();
    if (textToScreen.length < 5) {
      showToast('Please paste a message or offer text (at least 5 characters).', 'error');
      return;
    }
    setLoading(true);
    try {
      const lang = ['en', 'hi', 'mr'].includes(i18n.language) ? i18n.language : 'en';
      const { data } = await api.post('/fraud-shield/analyze', {
        message: textToScreen,
        offerDetails,
        language: lang,
        saveOptIn,
      });
      setAnalysis(data.analysis);
      if (data.persisted) {
        showToast('Screened and saved anonymized note (opt-in enabled).', 'info');
        await loadData();
      } else {
        showToast('Message screened locally — not saved permanently.', 'info');
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSaved = async (id) => {
    try {
      await api.delete(`/fraud-shield/saved/${id}`);
      showToast('Saved note removed.', 'info');
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const badgeTone =
    analysis?.riskCategory === 'Multiple warning signs'
      ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-100'
      : analysis?.riskCategory === 'Some warning signs'
      ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-100'
      : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-100';

  return (
    <AppShell
      title="Financial Fraud & Scam Awareness Shield"
      subtitle="Screen suspicious loan offers, SMS, or WhatsApp texts for common scam warning signs without clicking any links."
    >
      <DisclaimerBanner
        variant="warning"
        className="mb-6"
        message="Educational screening tool only — never guarantees safety or makes legal accusations against named organizations. Vyapaar AI never visits, clicks, or fetches pasted URLs, and does not save submitted messages unless you explicitly opt in."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Input Form */}
        <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-6">
          <h2 className="text-base font-bold">Paste Message or Offer Details</h2>

          <div>
            <label htmlFor="fraud-msg" className="mb-1.5 block text-xs font-semibold">
              Message / SMS / WhatsApp Text
            </label>
            <textarea
              id="fraud-msg"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Paste the message text here to check for common warning signs..."
              className="input-field text-xs"
            />
          </div>

          <div>
            <label htmlFor="fraud-offer" className="mb-1.5 block text-xs font-semibold">
              Optional Extra Offer Details (e.g., asked fee or promised terms)
            </label>
            <input
              id="fraud-offer"
              value={offerDetails}
              onChange={(e) => setOfferDetails(e.target.value)}
              placeholder="e.g., Asked ₹1,500 via UPI before loan release"
              className="input-field text-xs"
            />
          </div>

          <p className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500 dark:bg-slate-900/60">
            <strong>Screenshot note:</strong> Screenshot OCR is not active because no OCR provider is configured; please copy-paste text or type key offer terms above.
          </p>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={saveOptIn}
              onChange={(e) => setSaveOptIn(e.target.checked)}
              className="h-4 w-4 accent-violet-600"
            />
            <span>Opt-in: Save an anonymized summary to my learning log (off by default)</span>
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleAnalyze()}
              disabled={loading || message.trim().length < 5}
              className="btn-primary flex-1"
            >
              <ShieldAlert className="h-4 w-4" />
              {loading ? 'Screening...' : 'Check Warning Signs'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMessage('');
                setOfferDetails('');
                setAnalysis(null);
              }}
              className="btn-secondary"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Results Panel */}
        <div className="space-y-4 lg:col-span-6">
          {!analysis ? (
            <div className="card-surface flex h-full min-h-[320px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-bold">Ready to Screen Messages</h3>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                Paste any suspicious loan message or try one of the fictional training examples below to see how warning phrases are highlighted and explained.
              </p>
            </div>
          ) : (
            <>
              <div className={`rounded-2xl border p-5 ${badgeTone}`}>
                <div className="flex items-center gap-2">
                  {analysis.riskCategory === 'No obvious warning sign detected' ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                  )}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                      Risk Indicators Category
                    </p>
                    <h3 className="text-lg font-extrabold">{analysis.riskCategory}</h3>
                  </div>
                </div>
                <div className="mt-3">
                  <AudioExplainButton
                    language={i18n.language === 'hi' || i18n.language === 'mr' ? i18n.language : 'en'}
                    label="Listen Alert Summary"
                    text={`${analysis.riskCategory}. ${analysis.educationalExplanation} ${
                      analysis.triggeredWarnings?.length
                        ? `Detected signals: ${analysis.triggeredWarnings.map((w) => w.title).join(', ')}.`
                        : ''
                    }`}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed">{analysis.educationalExplanation}</p>
                <p className="mt-2 text-[11px] font-semibold opacity-80">
                  {analysis.categoryDisclaimer}
                </p>
              </div>

              {/* Highlighted Excerpts */}
              <div className="card-surface p-5">
                <h3 className="text-sm font-bold">Highlighted Message Inspection</h3>
                <div className="mt-2.5 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/60">
                  <HighlightedMessage
                    text={analysis.analyzedText}
                    excerpts={analysis.triggeredWarnings.map((w) => w.excerpt)}
                  />
                </div>
              </div>

              {/* Triggered Explanations */}
              {analysis.triggeredWarnings.length > 0 && (
                <div className="card-surface space-y-2.5 p-5">
                  <h3 className="text-sm font-bold">Why Warnings Were Triggered</h3>
                  {analysis.triggeredWarnings.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs dark:border-rose-900/50 dark:bg-rose-950/30"
                    >
                      <p className="font-bold text-rose-900 dark:text-rose-200">{w.title}</p>
                      <p className="mt-1 text-slate-700 dark:text-slate-300">
                        Matched phrase: <code className="font-bold">&ldquo;{w.excerpt}&rdquo;</code>
                      </p>
                      <p className="mt-1 text-slate-600 dark:text-slate-300">{w.why}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Safe Next Steps */}
              <div className="card-surface p-5">
                <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  Safe Next Steps
                </h3>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-300">
                  {analysis.safeNextSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Learn to Spot Scams Interactive Training */}
      <section className="mt-8">
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-violet-600" />
          <h2 className="text-lg font-extrabold">
            Learn to Spot Scams (Fictional Interactive Training)
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {samples.map((s) => (
            <div key={s.id} className="card-surface flex flex-col justify-between p-5">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <Sparkles className="h-3 w-3" />
                  Fictional Training Example
                </span>
                <h3 className="mt-2 text-sm font-bold">{s.title}</h3>
                <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs italic text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                  &ldquo;{s.message}&rdquo;
                </p>
                <p className="mt-2 text-xs text-slate-500">{s.takeaway}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMessage(s.message);
                  setOfferDetails('');
                  handleAnalyze(s.message);
                }}
                className="btn-secondary mt-4 w-full text-xs"
              >
                Test This Example Above
              </button>
            </div>
          ))}
        </div>
      </section>

      {savedReports.length > 0 && (
        <section className="mt-8 card-surface p-5">
          <h3 className="text-sm font-bold">Your Opt-In Learning Log</h3>
          <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {savedReports.map((r) => (
              <div key={r._id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <span className="font-bold">{r.riskCategory}</span> —{' '}
                  <span className="text-slate-500">{r.redactedPreview}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSaved(r._id)}
                  className="text-slate-400 hover:text-rose-600"
                  aria-label="Delete saved report"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
