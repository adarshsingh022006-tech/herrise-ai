import { useEffect, useState } from 'react';
import { CalendarPlus, CheckCircle2 } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../components/ToastProvider';

export default function MentorDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState({ mentor: null, slots: [], bookings: [] });
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('03:30 PM - 04:00 PM');
  const [editingNotesId, setEditingNotesId] = useState(null);
  const [mentorNotes, setMentorNotes] = useState('');
  const [actionItemText, setActionItemText] = useState('');

  const loadPortal = async () => {
    setLoading(true);
    try {
      const res = await api.get('/mentors/my/dashboard');
      setData(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortal();
  }, []);

  const handleAddSlot = async (e) => {
    e.preventDefault();
    try {
      await api.post('/mentors/my/slots', { date, timeSlot });
      showToast('Demo availability slot added.');
      await loadPortal();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleSaveNotes = async (bookingId, status) => {
    try {
      const actionItems = actionItemText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await api.patch(`/consultations/${bookingId}/notes`, {
        mentorNotes,
        actionItems,
        status,
      });
      setEditingNotesId(null);
      showToast('Consultation notes updated.');
      await loadPortal();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <AppShell
      title="Demo Mentor Dashboard"
      subtitle={
        data.mentor
          ? `${data.mentor.name} (${data.mentor.label}) — Manage slots & consultation requests`
          : 'Demo Mentor portal'
      }
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="card-surface p-5">
              <h2 className="text-base font-bold">Add Demo Availability Slot</h2>
              <form onSubmit={handleAddSlot} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="slot-date" className="mb-1 block text-xs font-semibold">
                    Date
                  </label>
                  <input
                    id="slot-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="slot-time" className="mb-1 block text-xs font-semibold">
                    Time Slot
                  </label>
                  <input
                    id="slot-time"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    required
                    className="input-field"
                  />
                </div>
                <button type="submit" className="btn-primary w-full">
                  <CalendarPlus className="h-4 w-4" />
                  Publish Demo Slot
                </button>
              </form>
            </div>

            <div className="card-surface p-5">
              <h3 className="text-sm font-bold">Published Slots ({data.slots.length})</h3>
              <div className="mt-3 space-y-2 text-xs">
                {data.slots.map((s) => (
                  <div
                    key={s._id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900/60"
                  >
                    <span>
                      {s.date} • {s.timeSlot}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-bold ${
                        s.isBooked
                          ? 'bg-violet-100 text-violet-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {s.isBooked ? 'Booked' : 'Open'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-base font-bold">Consultation Requests ({data.bookings.length})</h2>
            {data.bookings.map((b) => (
              <div key={b._id} className="card-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-violet-700">
                      {b.status}
                    </span>
                    <h3 className="mt-2 text-sm font-bold">{b.topic}</h3>
                    <p className="text-xs text-slate-500">
                      {b.userId?.name || b.entrepreneurName || 'Entrepreneur'} • {b.date} • {b.timeSlot}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNotesId(b._id);
                      setMentorNotes(b.mentorNotes || '');
                      setActionItemText((b.actionItems || []).join('\n'));
                    }}
                    className="btn-secondary text-xs"
                  >
                    Add Notes / Complete
                  </button>
                </div>

                {b.notes && <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">Request notes: {b.notes}</p>}

                {editingNotesId === b._id && (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Mentor Educational Notes</label>
                      <textarea
                        rows={2}
                        value={mentorNotes}
                        onChange={(e) => setMentorNotes(e.target.value)}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">
                        Action Items (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={actionItemText}
                        onChange={(e) => setActionItemText(e.target.value)}
                        className="input-field"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveNotes(b._id, 'completed')}
                        className="btn-primary text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Save & Mark Completed
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNotesId(null)}
                        className="btn-secondary text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
