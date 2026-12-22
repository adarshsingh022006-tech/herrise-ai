import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useToast } from './ToastProvider';
import { formatINR, TRANSACTION_CATEGORY_OPTIONS } from '../utils/formatters';

const VOICE_LANGS = [
  { code: 'en', speechLocale: 'en-IN', label: 'English (India)' },
  { code: 'hi', speechLocale: 'hi-IN', label: 'हिंदी (Hindi)' },
  { code: 'mr', speechLocale: 'mr-IN', label: 'मराठी (Marathi)' },
];

const SAMPLE_UTTERANCES = [
  {
    lang: 'hi',
    label: 'Hindi/Hinglish Sample (Tiffin)',
    text: 'Aaj maine 15 tiffin beche, 1500 rupaye aaye aur 600 rupaye ka saman kharida.',
  },
  {
    lang: 'mr',
    label: 'Marathi Sample (Tailoring)',
    text: 'Aaj 1200 rupaye stitching che aale ani 450 rupaye thread ani material kharidi kele.',
  },
  {
    lang: 'en',
    label: 'English Sample (Ambiguous Test)',
    text: 'Kal I sold tiffins for 1200 rupees and bought 500 or 600 rupees vegetables.',
  },
  {
    lang: 'hi',
    label: 'UPI / WhatsApp Sale Example',
    text: 'Aaj 1800 rupaye GPay UPI se sale aaya aur 650 rupaye ka stock kharida.',
  },
];

export function VoiceBookkeepingPanel({ onTransactionsSaved, compact = false }) {
  const { showToast } = useToast();
  const recognitionRef = useRef(null);

  const [voiceLang, setVoiceLang] = useState('hi');
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [transcript, setTranscript] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseResult, setParseResult] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const SpeechRec =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    setSpeechSupported(Boolean(SpeechRec));

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, []);

  const parseTranscript = async (textToParse, langOverride = voiceLang) => {
    const cleaned = String(textToParse || '').trim();
    if (!cleaned) {
      showToast('Please speak or type an entry first.', 'error');
      return;
    }
    setParsing(true);
    setSpeechError('');
    try {
      const { data } = await api.post('/voice/parse', {
        transcript: cleaned,
        language: langOverride,
      });
      setParseResult(data);
      setDrafts(data.drafts || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setParsing(false);
    }
  };

  const handleStartListening = async () => {
    setSpeechError('');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechError(
        'Browser speech recognition is not supported in this browser. Use manual text entry or a sample phrase below.'
      );
      return;
    }

    // Explicit microphone permission check when navigator.mediaDevices is available
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch (permErr) {
        if (permErr?.name === 'NotAllowedError' || permErr?.name === 'PermissionDeniedError') {
          setSpeechError(
            'Microphone permission was denied. Allow mic access in your browser settings or type your entry manually below.'
          );
        } else {
          setSpeechError(
            'Could not access microphone hardware. Please check your device mic or use manual text entry.'
          );
        }
        return;
      }
    }

    const recognition = new SpeechRec();
    const locale = VOICE_LANGS.find((l) => l.code === voiceLang)?.speechLocale || 'hi-IN';
    recognition.lang = locale;
    recognition.continuous = false; // Never record continuously
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = (event) => {
      setListening(false);
      const code = event?.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setSpeechError(
          'Microphone access was denied. Please allow permission or use manual text input.'
        );
      } else if (code === 'no-speech') {
        setSpeechError(
          'No speech was detected. Please tap the mic again and speak clearly, or type below.'
        );
      } else if (code === 'audio-capture') {
        setSpeechError(
          'Audio capture failed (noisy environment or unavailable microphone). Please use manual text input.'
        );
      } else if (code === 'network') {
        setSpeechError(
          'Speech recognition network error. You can type your entry manually below without interruption.'
        );
      } else {
        setSpeechError(`Voice recognition stopped (${code || 'unknown error'}). Use manual text entry below.`);
      }
    };

    recognition.onresult = (event) => {
      const spoken = event?.results?.[0]?.[0]?.transcript || '';
      if (!spoken.trim()) {
        setSpeechError('Could not hear clear words due to background noise. Please retry or type below.');
        return;
      }
      setTranscript(spoken);
      parseTranscript(spoken, voiceLang);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setListening(false);
      setSpeechError('Could not start microphone capture. Please use manual text entry.');
    }
  };

  const handleStopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  };

  const updateDraft = (index, field, value) => {
    setDrafts((prev) =>
      prev.map((d, i) => (i === index ? { ...d, [field]: value, needsConfirmation: false } : d))
    );
  };

  const removeDraft = (index) => {
    setDrafts((prev) => prev.filter((_, i) => i !== index));
  };

  const addBlankDraft = () => {
    setDrafts((prev) => [
      ...prev,
      {
        tempId: `draft-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        type: 'income',
        amount: '',
        category: 'sales',
        notes: '',
        needsConfirmation: true,
        confidenceNote: 'Manual draft',
      },
    ]);
  };

  const liveIncome = drafts
    .filter((d) => d.type === 'income' && Number(d.amount) > 0)
    .reduce((s, d) => s + Number(d.amount), 0);
  const liveExpense = drafts
    .filter((d) => d.type === 'expense' && Number(d.amount) > 0)
    .reduce((s, d) => s + Number(d.amount), 0);
  const liveSurplus = liveIncome - liveExpense;

  const handleConfirmSave = async () => {
    if (!drafts.length) return;
    const invalid = drafts.find((d) => !d.date || !Number(d.amount) || Number(d.amount) <= 0);
    if (invalid) {
      showToast('Please confirm a valid positive ₹ amount and date for every draft row.', 'error');
      return;
    }

    setSaving(true);
    try {
      for (const draft of drafts) {
        await api.post('/transactions', {
          date: draft.date,
          type: draft.type,
          amount: Number(draft.amount),
          category: draft.category,
          notes: draft.notes || '',
        });
      }
      showToast(`Saved ${drafts.length} confirmed transaction(s) to your ledger!`);
      setDrafts([]);
      setParseResult(null);
      setTranscript('');
      onTransactionsSaved?.();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-surface border-2 border-violet-200/80 p-5 sm:p-6 dark:border-violet-900/50">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-800 dark:bg-violet-950 dark:text-violet-300">
              <Sparkles className="h-3 w-3" />
              Voice-to-Finance AI
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {speechSupported ? 'Browser Speech Ready (On Click)' : 'Manual Text Fallback Mode'}
            </span>
          </div>
          <h2 className="mt-2 text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
            Speak or Type Your Daily Sales &amp; Expenses
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Supports Hindi, Marathi &amp; English. Records only while mic is active and always asks you to review drafts before saving.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Voice input language"
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value)}
            className="input-field w-40 py-1.5 text-xs"
          >
            {VOICE_LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>

          {!listening ? (
            <button
              type="button"
              onClick={handleStartListening}
              className="btn-primary shrink-0 px-4 py-2.5"
            >
              <Mic className="h-4 w-4" />
              Speak Entry
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopListening}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm animate-pulse"
            >
              <MicOff className="h-4 w-4" />
              Stop Mic
            </button>
          )}
        </div>
      </div>

      {speechError && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{speechError}</span>
        </div>
      )}

      {/* Manual Text Entry + Sample Utterances */}
      <div className="mt-4 space-y-2.5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder='Example: "Aaj maine 15 tiffin beche, 1500 rupaye aaye aur 600 rupaye ka saman kharida."'
            aria-label="Spoken or typed bookkeeping sentence"
            className="input-field flex-1"
          />
          <button
            type="button"
            onClick={() => parseTranscript(transcript)}
            disabled={parsing || !transcript.trim()}
            className="btn-secondary shrink-0"
          >
            <Volume2 className="h-4 w-4" />
            {parsing ? 'Extracting...' : 'Extract Drafts'}
          </button>
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-slate-500">Demo phrases:</span>
            {SAMPLE_UTTERANCES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setVoiceLang(s.lang);
                  setTranscript(s.text);
                  parseTranscript(s.text, s.lang);
                }}
                className="rounded-full border border-violet-200 bg-violet-50/70 px-2.5 py-1 font-medium text-violet-800 hover:bg-violet-100 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-200"
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Editable Draft Review Panel */}
      {parseResult && (
        <div className="mt-5 space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-violet-600">
                Review &amp; Edit Before Saving
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Transcript: &ldquo;{parseResult.transcript}&rdquo;
              </p>
            </div>
            <button type="button" onClick={addBlankDraft} className="btn-secondary py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" />
              Add Row
            </button>
          </div>

          {parseResult.warnings?.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-bold">Please Confirm Ambiguous Details:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {parseResult.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-3">
            {drafts.map((draft, idx) => (
              <div
                key={draft.tempId || idx}
                className={`grid gap-2 rounded-xl border bg-white p-3 sm:grid-cols-12 dark:bg-[#171926] ${
                  draft.needsConfirmation
                    ? 'border-amber-300 dark:border-amber-800'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">
                    Date
                  </label>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => updateDraft(idx, 'date', e.target.value)}
                    className="input-field py-1.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">
                    Type
                  </label>
                  <select
                    value={draft.type}
                    onChange={(e) => updateDraft(idx, 'type', e.target.value)}
                    className="input-field py-1.5 text-xs"
                  >
                    <option value="income">Income (+)</option>
                    <option value="expense">Expense (-)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={draft.amount}
                    onChange={(e) => updateDraft(idx, 'amount', e.target.value)}
                    placeholder="Confirm ₹"
                    className="input-field py-1.5 text-xs font-bold"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">
                    Category
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) => updateDraft(idx, 'category', e.target.value)}
                    className="input-field py-1.5 text-xs"
                  >
                    {TRANSACTION_CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">
                    Notes
                  </label>
                  <input
                    value={draft.notes}
                    onChange={(e) => updateDraft(idx, 'notes', e.target.value)}
                    className="input-field py-1.5 text-xs"
                  />
                </div>
                <div className="flex items-end justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => removeDraft(idx)}
                    aria-label="Remove draft row"
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Cash Surplus Summary Box */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3.5 text-xs dark:bg-[#171926]">
            <div className="space-y-1">
              <div className="flex flex-wrap gap-4">
                <span>
                  Proposed Income:{' '}
                  <strong className="text-emerald-600">{formatINR(liveIncome)}</strong>
                </span>
                <span>
                  Proposed Expense:{' '}
                  <strong className="text-rose-600">{formatINR(liveExpense)}</strong>
                </span>
                <span>
                  Calculated Cash Surplus:{' '}
                  <strong className="text-violet-700 dark:text-violet-300">
                    {formatINR(liveSurplus)}
                  </strong>
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {parseResult.summary?.surplusNote}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setParseResult(null);
                  setDrafts([]);
                }}
                className="btn-secondary text-xs"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                disabled={saving || drafts.length === 0}
                className="btn-primary text-xs"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving ? 'Saving...' : `Confirm & Save (${drafts.length})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
