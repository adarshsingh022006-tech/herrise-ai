import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CheckCircle2, XCircle } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { EmptyState } from '../components/EmptyState';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../components/ToastProvider';

export default function ConsultationsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/consultations/mine');
      setBookings(data.bookings || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (id) => {
    try {
      await api.patch(`/consultations/${id}/cancel`);
      showToast('Demo consultation cancelled and slot released.', 'info');
      await loadBookings();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <AppShell
      title="Consultation History"
      subtitle="Review scheduled, completed, and cancelled Demo Mentor sessions."
      actions={
        <Link to="/mentors" className="btn-primary">
          Book New Demo Session
        </Link>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : bookings.length ? (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="card-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        b.status === 'scheduled'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : b.status === 'completed'
                          ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {b.mentorId?.label || 'Demo Mentor'}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                    {b.topic}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    With <strong>{b.mentorId?.name || 'Demo Mentor'}</strong> • {b.date} •{' '}
                    {b.timeSlot}
                  </p>
                </div>

                {b.status === 'scheduled' && (
                  <button
                    type="button"
                    onClick={() => handleCancel(b._id)}
                    className="btn-secondary text-xs text-rose-600 hover:bg-rose-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel Booking
                  </button>
                )}
              </div>

              {b.notes && (
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                  <strong>Your Notes:</strong> {b.notes}
                </p>
              )}

              {b.mentorNotes && (
                <p className="mt-2 rounded-xl bg-violet-50/70 p-3 text-xs text-violet-900 dark:bg-violet-950/40 dark:text-violet-200">
                  <strong>Demo Mentor Notes:</strong> {b.mentorNotes}
                </p>
              )}

              {b.actionItems?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Action Items
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {b.actionItems.map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={CalendarClock}
          title="No consultations booked yet"
          description="Browse fictional Demo Mentors to book a practice session."
          action={
            <Link to="/mentors" className="btn-primary">
              Browse Demo Mentors
            </Link>
          }
        />
      )}
    </AppShell>
  );
}
