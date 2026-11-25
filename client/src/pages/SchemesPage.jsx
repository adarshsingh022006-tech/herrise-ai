import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink, Landmark, Search, ShieldAlert } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AppShell } from '../components/AppShell';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { EmptyState } from '../components/EmptyState';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../components/ToastProvider';

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'demo_sample', label: 'Demo Sample Guides' },
  { value: 'women_enterprise', label: 'Women Enterprise' },
  { value: 'skill_training', label: 'Skill Training' },
  { value: 'digital_tools', label: 'Digital & Registration' },
  { value: 'credit_education', label: 'Credit Education' },
];

export default function SchemesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [schemes, setSchemes] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [schemeRes, contentRes] = await Promise.all([
        api.get('/schemes', { params: { category, search } }),
        api.get('/educational-content'),
      ]);
      setSchemes(schemeRes.data.schemes || []);
      setLessons(contentRes.data.content || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(t);
  }, [category, search]);

  const contentBody = (
    <>
      <DisclaimerBanner
        variant="warning"
        className="mb-6"
        message="Demo — verify with official government portal. HerRise AI has no government affiliation and never promises eligibility, subsidies, or loan approval."
      />

      {/* Search & Category Filter */}
      <div className="card-surface mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search schemes or topics..."
            aria-label="Search schemes"
            className="input-field pl-9"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter scheme category"
          className="input-field sm:w-56"
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : schemes.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {schemes.map((scheme) => (
            <article key={scheme._id} className="card-surface flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    <ShieldAlert className="h-3 w-3" />
                    {scheme.isDemoSample
                      ? 'Demo — verify with official government portal'
                      : 'Reference Entry'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Updated: {scheme.lastUpdatedLabel}
                  </span>
                </div>

                <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                  {scheme.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {scheme.purpose}
                </p>

                <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-900/60">
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      Intended Beneficiaries:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {scheme.intendedBeneficiaries}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      Documents Note:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {scheme.requiredDocumentsNote}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      How to Verify:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {scheme.howToVerify}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <a
                  href={scheme.officialReferenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary w-full"
                >
                  Open Official Portal Reference
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Landmark}
          title="No schemes matched your search"
          description="Try clearing the search box or switching to All Categories."
        />
      )}

      {/* Educational Micro-Lessons */}
      {lessons.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-bold">Financial Literacy Learning Guides</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {lessons.map((lesson) => (
              <div key={lesson._id} className="card-surface p-5">
                <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                  {lesson.topic.replace('_', ' ')}
                </span>
                <h3 className="mt-2.5 text-sm font-bold">{lesson.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {lesson.summary}
                </p>
                {lesson.keyTakeaways?.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-4 text-[11px] text-slate-500 dark:text-slate-400">
                    {lesson.keyTakeaways.map((k) => (
                      <li key={k}>{k}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );

  if (user) {
    return (
      <AppShell
        title="Government Scheme Navigator"
        subtitle="Educational directory showing how to locate and verify public support programs safely."
      >
        {contentBody}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] px-4 py-10 dark:bg-[#0f1018]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">Government Scheme Navigator</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Educational directory showing how to locate and verify public support programs safely.
            </p>
          </div>
          <Link to="/" className="btn-secondary text-xs">
            ← Back to Home
          </Link>
        </div>
        {contentBody}
      </div>
    </div>
  );
}
