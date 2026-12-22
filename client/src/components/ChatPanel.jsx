import { Link } from 'react-router-dom';
import { Bot, Send, Sparkles, Trash2 } from 'lucide-react';

const PROMPT_CHIPS = [
  'Analyze my monthly income and top expenses',
  'How would a ₹2,00,000 loan affect my cash flow?',
  'Explain reducing balance EMI and prepayment terms',
  'How can a Samuh savings group support working capital?',
  'How do I price my products without losing cash flow?',
];

export function ChatPanel({
  messages = [],
  input,
  onInputChange,
  onSend,
  onClear,
  loading = false,
  modeLabel = 'Demo Guidance',
}) {
  return (
    <div className="card-surface flex h-[600px] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">AI Financial Assistant</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                <Sparkles className="h-3 w-3" />
                {modeLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Context-aware financial education & cash-flow Q&A (not regulated financial advice)
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
              <Bot className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Ask Vyapaar AI Assistant anything about business finances
            </h3>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Explore budgeting, bookkeeping, pricing basics, EMI concepts, or questions to prepare for a mentor or lender.
            </p>
            <div className="mt-5 flex max-w-xl flex-wrap justify-center gap-2">
              {PROMPT_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => onSend(chip)}
                  className="rounded-full border border-violet-200 bg-violet-50/70 px-3 py-1.5 text-xs font-medium text-violet-800 transition hover:bg-violet-100 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-200"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={index}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed sm:text-sm ${
                    isUser
                      ? 'bg-violet-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-100'
                  }`}
                >
                  {!isUser && (
                    <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                      {msg.mode === 'ai-guidance' ? 'AI Guidance' : 'Demo Guidance'}
                    </div>
                  )}
                  <div className="whitespace-pre-line">{msg.content}</div>
                  {!isUser && msg.suggestedLinks?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-200/70 pt-2 dark:border-slate-700">
                      {msg.suggestedLinks.map((lnk) => (
                        <Link
                          key={lnk.to}
                          to={lnk.to}
                          className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-violet-700 shadow-sm hover:bg-violet-50 dark:bg-slate-800 dark:text-violet-300"
                        >
                          Open {lnk.label} →
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/70">
              Thinking through educational guidance...
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        {messages.length > 0 && (
          <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
            {PROMPT_CHIPS.slice(0, 3).map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onSend(chip)}
                className="shrink-0 rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {chip}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim() && !loading) onSend(input.trim());
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder="Ask about budgeting, pricing, EMI basics, or lender questions..."
            aria-label="Ask Vyapaar AI Financial Assistant"
            className="input-field flex-1"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="btn-primary shrink-0 px-4"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
