import { Calendar, Globe2, MapPin } from 'lucide-react';
import { EXPERTISE_LABELS } from '../utils/formatters';

export function MentorCard({ mentor, onBook }) {
  return (
    <div className="card-surface flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:shadow-soft">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {mentor.label || 'Demo Mentor'} • Fictional Profile
            </span>
            <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
              {mentor.name}
            </h3>
          </div>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {mentor.bio}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(mentor.expertise || []).map((tag) => (
            <span
              key={tag}
              className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
            >
              {EXPERTISE_LABELS[tag] || tag}
            </span>
          ))}
        </div>

        <div className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            <span>{mentor.cityState}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Globe2 className="h-3.5 w-3.5" />
            <span>{(mentor.languages || []).join(', ')}</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onBook(mentor)}
        className="btn-primary mt-5 w-full"
      >
        <Calendar className="h-4 w-4" />
        View Demo Slots & Book
      </button>
    </div>
  );
}
