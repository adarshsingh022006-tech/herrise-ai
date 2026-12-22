import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Bot,
  Calculator,
  CheckSquare,
  Download,
  FileSearch,
  FileText,
  FileUp,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { AudioExplainButton } from '../components/AudioExplainButton';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { useToast } from '../components/ToastProvider';
import { calculateEMILocal } from '../utils/financialClient';
import { downloadLoanDecoderSummaryPDF } from '../utils/pdfExport';
import { formatINR } from '../utils/formatters';

export default function LoanDocumentDecoderPage() {
  const { i18n } = useTranslation();
  const { showToast } = useToast();

  const [samples, setSamples] = useState([]);
  const [textInput, setTextInput] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [decoderLang, setDecoderLang] = useState(
    ['en', 'hi', 'mr'].includes(i18n.language) ? i18n.language : 'en'
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorNote, setErrorNote] = useState('');
  const [checkedItems, setCheckedItems] = useState({});
  const [docQuestion, setDocQuestion] = useState('');
  const [docQa, setDocQa] = useState([]);
  const [askingDoc, setAskingDoc] = useState(false);

  // User-confirmed figures for comparison against EMI calculator
  const [confirmedInputs, setConfirmedInputs] = useState({
    principal: 50000,
    annualRate: 12,
    tenureMonths: 12,
    processingFee: 500,
  });

  useEffect(() => {
    api
      .get('/loan-decoder/samples')
      .then(({ data }) => setSamples(data.samples || []))
      .catch(() => {});
  }, []);

  const emiComparison = useMemo(
    () => calculateEMILocal(confirmedInputs),
    [confirmedInputs]
  );

  const applyAnalysisResponse = (data) => {
    setResult(data);
    setErrorNote('');
    if (data?.analysis?.confirmedDefaults) {
      setConfirmedInputs({
        principal: data.analysis.confirmedDefaults.principal,
        annualRate: data.analysis.confirmedDefaults.annualRate,
        tenureMonths: data.analysis.confirmedDefaults.tenureMonths,
        processingFee: data.analysis.confirmedDefaults.processingFee,
      });
    }
    setCheckedItems({});
    setDocQa([]);
    setDocQuestion('');
  };

  const handleAnalyzeFile = async (file) => {
    if (!file) return;
    setSelectedFile(file);
    setLoading(true);
    setErrorNote('');
    try {
      const formData = new FormData();
      formData.append('document', file);
      formData.append('language', decoderLang);
      const { data } = await api.post('/loan-decoder/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      applyAnalysisResponse(data);
      showToast('Document parsed for educational review.');
    } catch (err) {
      const msg = getErrorMessage(err);
      setErrorNote(msg);
      setResult(null);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeText = async (overrideText) => {
    const payloadText = (overrideText ?? textInput).trim();
    if (payloadText.length < 15) {
      showToast('Please paste at least a short loan/KFS excerpt or pick a sample below.', 'error');
      return;
    }
    setLoading(true);
    setErrorNote('');
    try {
      const { data } = await api.post('/loan-decoder/analyze', {
        text: payloadText,
        language: decoderLang,
      });
      applyAnalysisResponse(data);
      showToast('Loan text analyzed for educational review.');
    } catch (err) {
      const msg = getErrorMessage(err);
      setErrorNote(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setResult(null);
    setSelectedFile(null);
    setTextInput('');
    setErrorNote('');
    setDocQa([]);
    setDocQuestion('');
    showToast('Document session cleared from memory.', 'info');
  };

  const handleAskDocQuestion = async (qOverride = null) => {
    const q = (qOverride ?? docQuestion).trim();
    if (!q || !result?.analysis) return;
    setDocQuestion('');
    setDocQa((prev) => [...prev, { role: 'user', text: q }]);
    setAskingDoc(true);
    try {
      const { data } = await api.post('/loan-decoder/ask', {
        question: q,
        language: decoderLang,
        analysis: {
          fields: result.analysis.fields,
          inconsistencyFlags: result.analysis.inconsistencyFlags,
        },
      });
      setDocQa((prev) => [
        ...prev,
        { role: 'assistant', text: data.answer, mode: data.mode },
      ]);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setAskingDoc(false);
    }
  };

  const analysis = result?.analysis;

  return (
    <AppShell
      title="AI Loan Document Decoder"
      subtitle="Upload a PDF Key Fact Statement (KFS) or paste offer text to inspect terms, missing disclosures, and math checks."
      actions={
        result && (
          <div className="flex flex-wrap gap-2">
            <AudioExplainButton
              language={decoderLang}
              label="Listen Summary"
              text={
                analysis
                  ? `Vyapaar AI Loan Document Summary. ${analysis.fields
                      .filter((f) => f.found)
                      .slice(0, 5)
                      .map((f) => `${f.label}: ${f.displayValue}`)
                      .join('. ')}. ${
                      analysis.inconsistencyFlags?.length
                        ? `Review alerts: ${analysis.inconsistencyFlags.join('. ')}`
                        : 'Please verify all clauses against the original document before signing.'
                    }`
                  : ''
              }
            />
            <button
              type="button"
              onClick={() =>
                downloadLoanDecoderSummaryPDF({
                  analysis,
                  confirmedInputs,
                  emiComparison,
                })
              }
              className="btn-primary"
            >
              <Download className="h-4 w-4" />
              Download Reviewed Summary
            </button>
            <button type="button" onClick={handleClear} className="btn-secondary">
              <Trash2 className="h-4 w-4" />
              Clear Document
            </button>
          </div>
        )
      }
    >
      <DisclaimerBanner
        variant="warning"
        className="mb-6"
        message="AI-generated educational explanation. Verify all details against the original lender document. Vyapaar AI does not submit loan applications, make approval decisions, or claim lender partnerships."
      />

      {/* Upload & Sample Section */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">1. Provide Loan Document</h2>
            <select
              aria-label="Explanation language"
              value={decoderLang}
              onChange={(e) => setDecoderLang(e.target.value)}
              className="input-field w-32 py-1 text-xs"
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="mr">मराठी</option>
            </select>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/50 p-6 text-center transition hover:bg-violet-50 dark:border-violet-800 dark:bg-violet-950/20">
            <FileUp className="h-8 w-8 text-violet-600" />
            <span className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
              Upload PDF (or JPG/PNG, max 5 MB)
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Processed short-lived in memory only; never stored publicly.
            </span>
            <input
              type="file"
              accept=".pdf,application/pdf,image/jpeg,image/png"
              onChange={(e) => handleAnalyzeFile(e.target.files?.[0])}
              className="hidden"
            />
          </label>

          {selectedFile && (
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Selected file: <strong>{selectedFile.name}</strong>
            </p>
          )}

          <div>
            <label htmlFor="kfs-text" className="mb-1.5 block text-xs font-semibold">
              Or Paste Loan / KFS Text Directly
            </label>
            <textarea
              id="kfs-text"
              rows={5}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Paste Key Fact Statement or loan summary text here..."
              className="input-field text-xs"
            />
            <button
              type="button"
              onClick={() => handleAnalyzeText()}
              disabled={loading || textInput.trim().length < 15}
              className="btn-primary mt-2.5 w-full"
            >
              <FileSearch className="h-4 w-4" />
              {loading ? 'Analyzing Document...' : 'Decode Document Terms'}
            </button>
          </div>

          {samples.length > 0 && (
            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
                <Sparkles className="h-3.5 w-3.5" />
                Try Fictional Sample KFS Documents
              </p>
              <div className="space-y-2">
                {samples.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setTextInput(s.text);
                      handleAnalyzeText(s.text);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs transition hover:border-violet-400 hover:bg-violet-50/40 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <p className="font-bold text-slate-900 dark:text-white">{s.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{s.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results Panel */}
        <div className="space-y-6 lg:col-span-7">
          {errorNote && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-xs leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-100">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">Could Not Read Text Automatically</p>
                  <p className="mt-1">{errorNote}</p>
                </div>
              </div>
            </div>
          )}

          {!analysis && !errorNote && (
            <div className="card-surface flex h-full min-h-[340px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
                <FileText className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-bold">Upload a PDF or Load a Sample KFS</h3>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                We extract only terms genuinely present in your document alongside source excerpts, flag missing disclosures as &ldquo;Not found in uploaded document&rdquo;, and check EMI arithmetic.
              </p>
            </div>
          )}

          {analysis && (
            <>
              {/* Inconsistency Flags */}
              {analysis.inconsistencyFlags?.length > 0 && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-5 dark:border-amber-900/60 dark:bg-amber-950/40">
                  <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                    <h3 className="text-sm font-bold">
                      Items Flagged for Manual Review (Not a Legal Determination)
                    </h3>
                  </div>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                    {analysis.inconsistencyFlags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted Fields Table */}
              <div className="card-surface overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                  <h3 className="text-base font-bold">2. Extracted Terms &amp; Source Excerpts</h3>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Sensitive identifiers (PAN/Aadhaar/phone/account patterns) are masked in excerpts.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                    <thead className="bg-slate-50 font-semibold dark:bg-slate-900/70">
                      <tr>
                        <th className="px-4 py-3">Term</th>
                        <th className="px-4 py-3">Detected Value</th>
                        <th className="px-4 py-3">Original Source Excerpt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {analysis.fields.map((f) => (
                        <tr key={f.key}>
                          <td className="whitespace-nowrap px-4 py-3 font-semibold">{f.label}</td>
                          <td className="px-4 py-3">
                            {f.found ? (
                              <span className="font-bold text-slate-900 dark:text-white">
                                {f.displayValue}
                              </span>
                            ) : (
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800">
                                {f.displayValue}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                            {f.pageNumber ? (
                              <span className="mr-1.5 rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                                Page {f.pageNumber}
                              </span>
                            ) : null}
                            {f.sourceExcerpt}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* EMI Calculator Cross-Check */}
              <div className="card-surface p-5">
                <div className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-violet-600" />
                  <h3 className="text-base font-bold">
                    3. Verify User-Confirmed Numbers with EMI Calculator
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Edit the extracted numbers below to verify how a fixed annual nominal reducing-balance EMI compares to the document.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold">Principal (₹)</label>
                    <input
                      type="number"
                      min={1}
                      value={confirmedInputs.principal}
                      onChange={(e) =>
                        setConfirmedInputs((p) => ({
                          ...p,
                          principal: Math.max(1, Number(e.target.value) || 0),
                        }))
                      }
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold">Rate (% p.a.)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={confirmedInputs.annualRate}
                      onChange={(e) =>
                        setConfirmedInputs((p) => ({
                          ...p,
                          annualRate: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold">Tenure (Months)</label>
                    <input
                      type="number"
                      min={1}
                      value={confirmedInputs.tenureMonths}
                      onChange={(e) =>
                        setConfirmedInputs((p) => ({
                          ...p,
                          tenureMonths: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold">Fee (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={confirmedInputs.processingFee}
                      onChange={(e) =>
                        setConfirmedInputs((p) => ({
                          ...p,
                          processingFee: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                </div>

                {emiComparison && (
                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-4 dark:bg-slate-900/60">
                    <div>
                      <span className="text-slate-500">Calculated EMI</span>
                      <p className="mt-0.5 text-base font-extrabold text-violet-700 dark:text-violet-300">
                        {formatINR(emiComparison.monthlyEmi)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Document EMI</span>
                      <p className="mt-0.5 text-base font-extrabold">
                        {analysis.confirmedDefaults?.documentEmi
                          ? formatINR(analysis.confirmedDefaults.documentEmi)
                          : 'Not found'}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Calculated Interest</span>
                      <p className="mt-0.5 text-base font-extrabold text-rose-600">
                        {formatINR(emiComparison.totalInterest)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Total + Fee</span>
                      <p className="mt-0.5 text-base font-extrabold text-emerald-600">
                        {formatINR(emiComparison.totalAmountWithFee)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Plain-Language Explanations + Checklist */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="card-surface p-5">
                  <h3 className="text-sm font-bold">Plain-Language Term Guide</h3>
                  <div className="mt-3 space-y-2.5 text-xs">
                    {analysis.termExplanations.map((item) => (
                      <div key={item.term} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60">
                        <p className="font-bold text-violet-700 dark:text-violet-300">{item.term}</p>
                        <p className="mt-0.5 text-slate-600 dark:text-slate-300">{item.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card-surface p-5">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-emerald-600" />
                    <h3 className="text-sm font-bold">Things to Check Before Signing</h3>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    {analysis.beforeSigningChecklist.map((item, idx) => (
                      <label
                        key={item}
                        className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/60"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(checkedItems[idx])}
                          onChange={(e) =>
                            setCheckedItems((p) => ({ ...p, [idx]: e.target.checked }))
                          }
                          className="mt-0.5 h-4 w-4 accent-emerald-600"
                        />
                        <span className={checkedItems[idx] ? 'line-through opacity-70' : ''}>
                          {item}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Follow-Up Q&A About Uploaded Document */}
              <div className="card-surface p-5">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-blue-600" />
                  <h3 className="text-sm font-bold">
                    4. Ask Follow-Up Questions About This Document
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Answers use strictly the extracted clauses above—missing fields are never invented.
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[
                    'What are the late payment charges?',
                    'Is there a prepayment penalty?',
                    'Why does the stated EMI differ?',
                    'Explain Interest Rate vs APR',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleAskDocQuestion(chip)}
                      className="rounded-full border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {docQa.length > 0 && (
                  <div className="mt-3 max-h-60 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60">
                    {docQa.map((item, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl px-3 py-2 text-xs whitespace-pre-line ${
                          item.role === 'user'
                            ? 'ml-auto max-w-[85%] bg-blue-600 text-white'
                            : 'mr-auto max-w-[90%] border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#131a26] dark:text-slate-200'
                        }`}
                      >
                        {item.text}
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskDocQuestion();
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input
                    type="text"
                    value={docQuestion}
                    onChange={(e) => setDocQuestion(e.target.value)}
                    placeholder="Ask a question about fees, penalties, or terms..."
                    className="input-field flex-1 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={askingDoc || !docQuestion.trim()}
                    className="btn-primary shrink-0 px-3 text-xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {askingDoc ? 'Asking...' : 'Ask'}
                  </button>
                </form>
              </div>

              <p className="text-center text-xs font-semibold text-slate-500">
                {analysis.disclaimer}
              </p>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
