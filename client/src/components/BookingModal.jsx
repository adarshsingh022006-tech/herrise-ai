import { useEffect, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useToast } from './ToastProvider';

export function BookingModal({ mentor, onClose, onBooked }) {
  const { showToast } = useToast();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!mentor) return;
    let active = true;
    setLoading(true);
    api
      .get(`/mentors/${mentor._id}/availability`)
      .then(({ data }) => {
        if (!active) return;
        const available = (data.slots || []).filter((s) => !s.isBooked);
        setSlots(available);
        if (available[0]) setSelectedSlotId(available[0]._id);
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mentor, showToast]);

  if (!mentor) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlotId) {
      showToast('Please select an available demo slot.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/consultations', {
        mentorId: mentor._id,
        availabilityId: selectedSlotId,
        topic,
        notes,
      });
      showToast('Demo consultation booked! View it in Consultation History.');
      onBooked?.();
      onClose();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="card-surface w-full max-w-lg p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              Demo Mentor Booking (Free Educational Prototype)
            </span>
            <h3 id="booking-modal-title" className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              Book Session with {mentor.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Available Demo Time Slots
            </label>
            {loading ? (
              <p className="text-xs text-slate-500">Loading available slots...</p>
            ) : slots.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                No unbooked demo slots remain for this mentor right now. An Admin or Mentor can add more slots.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {slots.map((slot) => (
                  <button
                    key={slot._id}
                    type="button"
                    onClick={() => setSelectedSlotId(slot._id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                      selectedSlotId === slot._id
                        ? 'border-violet-600 bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <div>
                      <div className="font-bold">{slot.date}</div>
                      <div className="text-[11px] opacity-80">{slot.timeSlot}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="booking-topic" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Discussion Topic
            </label>
            <input
              id="booking-topic"
              required
              minLength={3}
              maxLength={140}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Separating household and business expenses"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="booking-notes" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Questions or Context (Optional — do not share passwords or bank details)
            </label>
            <textarea
              id="booking-notes"
              rows={3}
              maxLength={600}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What would you like to practice or review?"
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting || slots.length === 0} className="btn-primary">
              {submitting ? 'Booking...' : 'Confirm Demo Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
