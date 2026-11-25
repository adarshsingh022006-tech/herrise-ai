import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { MentorCard } from '../components/MentorCard';
import { BookingModal } from '../components/BookingModal';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { EmptyState } from '../components/EmptyState';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../components/ToastProvider';
import { EXPERTISE_LABELS } from '../utils/formatters';

export default function MentorsPage() {
  const { showToast } = useToast();
  const [mentors, setMentors] = useState([]);
  const [expertise, setExpertise] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedMentor, setSelectedMentor] = useState(null);

  const loadMentors = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/mentors', { params: { expertise } });
      setMentors(data.mentors || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMentors();
  }, [expertise]);

  return (
    <AppShell
      title="Expert Consultation Booking (Demo)"
      subtitle="Practice scheduling free educational sessions with fictional Demo Mentors."
      actions={
        <Link to="/consultations" className="btn-secondary">
          My Consultation History →
        </Link>
      }
    >
      <DisclaimerBanner
        variant="warning"
        className="mb-6"
        message="All mentor profiles below are fictional Demo Mentors for prototype demonstration. They are not licensed financial, tax, or legal professionals, and no paid checkout is offered."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setExpertise('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            expertise === 'all'
              ? 'bg-violet-600 text-white'
              : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          All Expertise Areas
        </button>
        {Object.entries(EXPERTISE_LABELS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setExpertise(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              expertise === key
                ? 'bg-violet-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : mentors.length ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {mentors.map((mentor) => (
            <MentorCard key={mentor._id} mentor={mentor} onBook={setSelectedMentor} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Users}
          title="No mentors in this category"
          description="Try selecting All Expertise Areas above."
        />
      )}

      {selectedMentor && (
        <BookingModal
          mentor={selectedMentor}
          onClose={() => setSelectedMentor(null)}
          onBooked={loadMentors}
        />
      )}
    </AppShell>
  );
}
