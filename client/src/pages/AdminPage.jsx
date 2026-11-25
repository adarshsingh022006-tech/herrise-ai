import { useEffect, useState } from 'react';
import { BookOpen, Landmark, MessageSquare, Plus, ShieldEllipsis, Trash2, Users } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { StatCard } from '../components/StatCard';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../components/ToastProvider';

export default function AdminPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [mentors, setMentors] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [content, setContent] = useState([]);
  const [tab, setTab] = useState('mentors');

  // Forms
  const [newMentor, setNewMentor] = useState({
    name: '',
    bio: '',
    cityState: 'Mumbai, Maharashtra',
  });
  const [slotInput, setSlotInput] = useState({
    mentorId: '',
    date: new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10),
    timeSlot: '02:00 PM - 02:30 PM',
  });
  const [newScheme, setNewScheme] = useState({
    title: '',
    category: 'demo_sample',
    intendedBeneficiaries: '',
    purpose: '',
    officialReferenceUrl: 'https://www.myscheme.gov.in/',
    howToVerify: 'Verify directly on myscheme.gov.in.',
  });
  const [newContent, setNewContent] = useState({
    title: '',
    topic: 'budgeting',
    summary: '',
  });

  const loadAdmin = async () => {
    setLoading(true);
    try {
      const [ovRes, mRes, sRes, cRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/mentors'),
        api.get('/schemes'),
        api.get('/admin/content'),
      ]);
      setOverview(ovRes.data);
      const mList = mRes.data.mentors || [];
      setMentors(mList);
      if (mList[0] && !slotInput.mentorId) {
        setSlotInput((prev) => ({ ...prev, mentorId: mList[0]._id }));
      }
      setSchemes(sRes.data.schemes || []);
      setContent(cRes.data.content || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  const handleCreateMentor = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/mentors', {
        ...newMentor,
        label: 'Demo Mentor',
        expertise: ['budgeting', 'financial_education'],
        languages: ['English', 'Hindi'],
      });
      setNewMentor({ name: '', bio: '', cityState: 'Mumbai, Maharashtra' });
      showToast('Fictional Demo Mentor added.');
      await loadAdmin();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/mentors/${slotInput.mentorId}/slots`, {
        date: slotInput.date,
        timeSlot: slotInput.timeSlot,
      });
      showToast('Demo mentor slot published.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteMentor = async (id) => {
    try {
      await api.delete(`/admin/mentors/${id}`);
      showToast('Mentor removed.', 'info');
      await loadAdmin();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleCreateScheme = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/schemes', { ...newScheme, isDemoSample: true });
      setNewScheme({
        title: '',
        category: 'demo_sample',
        intendedBeneficiaries: '',
        purpose: '',
        officialReferenceUrl: 'https://www.myscheme.gov.in/',
        howToVerify: 'Verify directly on myscheme.gov.in.',
      });
      showToast('Scheme entry added.');
      await loadAdmin();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteScheme = async (id) => {
    try {
      await api.delete(`/admin/schemes/${id}`);
      showToast('Scheme removed.', 'info');
      await loadAdmin();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleCreateContent = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/content', { ...newContent, keyTakeaways: [], language: 'en' });
      setNewContent({ title: '', topic: 'budgeting', summary: '' });
      showToast('Educational content published.');
      await loadAdmin();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteContent = async (id) => {
    try {
      await api.delete(`/admin/content/${id}`);
      showToast('Content removed.', 'info');
      await loadAdmin();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleMarkFeedback = async (id) => {
    try {
      await api.patch(`/admin/feedback/${id}`);
      await loadAdmin();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <AppShell
      title="Admin Console"
      subtitle="Aggregate demo analytics and catalogue management (protected by server-side Admin role check)."
    >
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard title="Demo Users" value={overview?.stats?.totalUsers ?? 0} icon={Users} tone="violet" />
            <StatCard title="Logged Transactions" value={overview?.stats?.totalTransactions ?? 0} icon={ShieldEllipsis} tone="emerald" />
            <StatCard title="Mentor Bookings" value={overview?.stats?.totalBookings ?? 0} icon={Landmark} tone="coral" />
            <StatCard title="Feedback Items" value={overview?.stats?.feedbackCount ?? 0} icon={MessageSquare} tone="slate" />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              ['mentors', 'Demo Mentors & Slots', Users],
              ['schemes', 'Scheme Catalogue', Landmark],
              ['content', 'Educational Content', BookOpen],
              ['feedback', 'User Feedback', MessageSquare],
            ].map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === key
                    ? 'bg-violet-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {tab === 'mentors' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-5">
                <form onSubmit={handleCreateMentor} className="card-surface space-y-3 p-5">
                  <h2 className="text-sm font-bold">Add Fictional Demo Mentor</h2>
                  <input
                    value={newMentor.name}
                    onChange={(e) => setNewMentor((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Mentor Name"
                    required
                    className="input-field"
                  />
                  <input
                    value={newMentor.cityState}
                    onChange={(e) => setNewMentor((p) => ({ ...p, cityState: e.target.value }))}
                    placeholder="City, State"
                    required
                    className="input-field"
                  />
                  <textarea
                    rows={3}
                    value={newMentor.bio}
                    onChange={(e) => setNewMentor((p) => ({ ...p, bio: e.target.value }))}
                    placeholder="Fictional bio & educational focus..."
                    required
                    minLength={10}
                    className="input-field"
                  />
                  <button type="submit" className="btn-primary w-full text-xs">
                    <Plus className="h-3.5 w-3.5" />
                    Add Demo Mentor
                  </button>
                </form>

                <form onSubmit={handleAddSlot} className="card-surface space-y-3 p-5">
                  <h2 className="text-sm font-bold">Publish Availability Slot</h2>
                  <select
                    value={slotInput.mentorId}
                    onChange={(e) => setSlotInput((p) => ({ ...p, mentorId: e.target.value }))}
                    className="input-field"
                  >
                    {mentors.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={slotInput.date}
                    onChange={(e) => setSlotInput((p) => ({ ...p, date: e.target.value }))}
                    required
                    className="input-field"
                  />
                  <input
                    value={slotInput.timeSlot}
                    onChange={(e) => setSlotInput((p) => ({ ...p, timeSlot: e.target.value }))}
                    required
                    className="input-field"
                  />
                  <button type="submit" className="btn-secondary w-full text-xs">
                    Add Slot
                  </button>
                </form>
              </div>

              <div className="space-y-3 lg:col-span-7">
                {mentors.map((m) => (
                  <div key={m._id} className="card-surface flex items-start justify-between gap-3 p-4">
                    <div>
                      <h3 className="text-sm font-bold">
                        {m.name} <span className="text-xs font-normal text-amber-600">({m.label})</span>
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">{m.bio}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMentor(m._id)}
                      aria-label={`Delete ${m.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'schemes' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form onSubmit={handleCreateScheme} className="card-surface space-y-3 p-5 lg:col-span-5">
                <h2 className="text-sm font-bold">Add Scheme Sample Entry</h2>
                <input
                  value={newScheme.title}
                  onChange={(e) => setNewScheme((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Title (mark Demo Sample if placeholder)"
                  required
                  className="input-field"
                />
                <input
                  value={newScheme.intendedBeneficiaries}
                  onChange={(e) =>
                    setNewScheme((p) => ({ ...p, intendedBeneficiaries: e.target.value }))
                  }
                  placeholder="Intended Beneficiaries"
                  required
                  className="input-field"
                />
                <textarea
                  rows={3}
                  value={newScheme.purpose}
                  onChange={(e) => setNewScheme((p) => ({ ...p, purpose: e.target.value }))}
                  placeholder="Basic purpose..."
                  required
                  minLength={10}
                  className="input-field"
                />
                <input
                  type="url"
                  value={newScheme.officialReferenceUrl}
                  onChange={(e) =>
                    setNewScheme((p) => ({ ...p, officialReferenceUrl: e.target.value }))
                  }
                  required
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full text-xs">
                  Add Scheme Card
                </button>
              </form>

              <div className="space-y-3 lg:col-span-7">
                {schemes.map((s) => (
                  <div key={s._id} className="card-surface flex items-start justify-between gap-3 p-4">
                    <div>
                      <h3 className="text-sm font-bold">{s.title}</h3>
                      <p className="mt-1 text-xs text-slate-500">{s.purpose}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteScheme(s._id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'content' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form onSubmit={handleCreateContent} className="card-surface space-y-3 p-5 lg:col-span-5">
                <h2 className="text-sm font-bold">Publish Educational Guide</h2>
                <input
                  value={newContent.title}
                  onChange={(e) => setNewContent((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Lesson Title"
                  required
                  className="input-field"
                />
                <select
                  value={newContent.topic}
                  onChange={(e) => setNewContent((p) => ({ ...p, topic: e.target.value }))}
                  className="input-field"
                >
                  <option value="budgeting">Budgeting</option>
                  <option value="bookkeeping">Bookkeeping</option>
                  <option value="pricing">Pricing</option>
                  <option value="emi_basics">EMI Basics</option>
                  <option value="cash_flow">Cash Flow</option>
                  <option value="savings">Savings</option>
                </select>
                <textarea
                  rows={3}
                  value={newContent.summary}
                  onChange={(e) => setNewContent((p) => ({ ...p, summary: e.target.value }))}
                  placeholder="Educational summary..."
                  required
                  minLength={10}
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full text-xs">
                  Publish Guide
                </button>
              </form>

              <div className="space-y-3 lg:col-span-7">
                {content.map((c) => (
                  <div key={c._id} className="card-surface flex items-start justify-between gap-3 p-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-violet-600">{c.topic}</span>
                      <h3 className="text-sm font-bold">{c.title}</h3>
                      <p className="mt-1 text-xs text-slate-500">{c.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteContent(c._id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'feedback' && (
            <div className="space-y-3">
              {(overview?.feedback || []).map((f) => (
                <div key={f._id} className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase dark:bg-slate-800">
                      {f.category} • {f.status}
                    </span>
                    <p className="mt-1.5 text-sm">{f.message}</p>
                  </div>
                  {f.status !== 'reviewed' && (
                    <button
                      type="button"
                      onClick={() => handleMarkFeedback(f._id)}
                      className="btn-secondary text-xs"
                    >
                      Mark Reviewed
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
