import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useToast } from './ToastProvider';

const LANG_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};

export function AudioExplainButton({ text, language = 'en', label = 'Listen Audio Summary' }) {
  const { showToast } = useToast();
  const [speaking, setSpeaking] = useState(false);

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supported]);

  const handleToggle = () => {
    if (!supported) {
      showToast('Voice playback is not supported in this browser.', 'info');
      return;
    }

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    if (!text?.trim()) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLocale = LANG_MAP[language] || 'en-IN';
    utterance.lang = targetLocale;
    utterance.rate = 0.96;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const matchedVoice =
      voices.find((v) => v.lang?.toLowerCase().startsWith(targetLocale.toLowerCase())) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith(language.toLowerCase()));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={!text?.trim()}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
        speaking
          ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
          : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200'
      }`}
    >
      {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      {speaking ? 'Stop Audio' : label}
    </button>
  );
}
