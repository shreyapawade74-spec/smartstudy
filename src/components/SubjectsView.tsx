import { useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type {
  DifficultyLevel,
  PriorityLevel,
  Subject,
  SubjectProgress,
} from '../types';
import { formatCountdownLabel, formatReadableDate } from '../utils/date';
import { EmptyState } from './EmptyState';

interface SubjectsViewProps {
  subjects: Subject[];
  subjectProgress: SubjectProgress[];
  onAddSubject: () => void;
  onEditSubject: (subject: Subject) => void;
  onDeleteSubject: (subject: Subject) => void;
  onAddTaskForSubject: (subjectId: string) => void;
  onLoadSampleData: () => void;
}

type SortOption = 'examDate' | 'priority' | 'name' | 'progress';

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

export function SubjectsView({
  subjects,
  subjectProgress,
  onAddSubject,
  onEditSubject,
  onDeleteSubject,
  onAddTaskForSubject,
  onLoadSampleData,
}: SubjectsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('examDate');

  const progressMap = useMemo(
    () => new Map(subjectProgress.map((sp) => [sp.subject.id, sp])),
    [subjectProgress]
  );

  const filteredSubjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return subjects
      .filter((subject) => {
        if (difficultyFilter !== 'All' && subject.difficulty !== difficultyFilter) return false;
        if (priorityFilter !== 'All' && subject.priority !== priorityFilter) return false;
        if (query) {
          const matchesName = subject.name.toLowerCase().includes(query);
          const matchesNotes = (subject.notes || '').toLowerCase().includes(query);
          if (!matchesName && !matchesNotes) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const progA = progressMap.get(a.id);
        const progB = progressMap.get(b.id);
        if (sortBy === 'examDate') {
          return (progA?.daysUntilExam ?? 0) - (progB?.daysUntilExam ?? 0);
        }
        if (sortBy === 'priority') {
          return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        }
        if (sortBy === 'progress') {
          return (progB?.percentage ?? 0) - (progA?.percentage ?? 0);
        }
        return a.name.localeCompare(b.name);
      });
  }, [subjects, searchQuery, difficultyFilter, priorityFilter, sortBy, progressMap]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || difficultyFilter !== 'All' || priorityFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setDifficultyFilter('All');
    setPriorityFilter('All');
  };

  if (subjects.length === 0) {
    return (
      <div className="animate-fade-up">
        <EmptyState
          icon={BookOpen}
          title="No subjects added yet"
          description="Add your college courses with exam dates, difficulty, and priority so StudyFlow can calculate your ideal daily study timetable."
          primaryAction={{
            label: 'Add first subject',
            onClick: onAddSubject,
          }}
          secondaryAction={{
            label: 'Load sample data',
            onClick: onLoadSampleData,
          }}
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-up space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C31] lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subjects or notes..."
            aria-label="Search subjects"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3.5 pl-9 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Difficulty segmented filter */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0F172A]">
            {(['All', 'Easy', 'Medium', 'Hard'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficultyFilter(level)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                  difficultyFilter === level
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-indigo-600 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'All' | PriorityLevel)}
            aria-label="Filter by priority"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200"
          >
            <option value="All">All priorities</option>
            <option value="High">High priority</option>
            <option value="Medium">Medium priority</option>
            <option value="Low">Low priority</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort subjects"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200"
          >
            <option value="examDate">Sort: Soonest exam</option>
            <option value="priority">Sort: Highest priority</option>
            <option value="progress">Sort: Progress</option>
            <option value="name">Sort: Name A–Z</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {filteredSubjects.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching subjects"
          description="Try adjusting your search query or clearing your difficulty and priority filters."
          primaryAction={
            hasActiveFilters
              ? {
                  label: 'Clear filters',
                  onClick: resetFilters,
                }
              : undefined
          }
        />
      ) : (
        <>
          {/* Desktop Data Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-[#0F172A]/80 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Subject</th>
                    <th className="px-4 py-3.5">Exam date</th>
                    <th className="px-4 py-3.5">Countdown</th>
                    <th className="px-4 py-3.5">Difficulty</th>
                    <th className="px-4 py-3.5">Priority</th>
                    <th className="px-4 py-3.5">Progress</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredSubjects.map((subject) => {
                    const prog = progressMap.get(subject.id);
                    const days = prog?.daysUntilExam ?? 0;
                    const isUrgent = days >= 0 && days <= 5;
                    const isPast = days < 0;

                    return (
                      <tr
                        key={subject.id}
                        className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-2.5">
                            <span
                              className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: subject.color }}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 dark:text-white">
                                {subject.name}
                              </p>
                              {subject.notes && (
                                <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                                  {subject.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatReadableDate(subject.examDate)}
                        </td>
                        <td
                          className={`px-4 py-4 font-mono text-xs font-medium tabular-nums whitespace-nowrap ${
                            isPast
                              ? 'text-slate-400 dark:text-slate-500'
                              : isUrgent
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-indigo-600 dark:text-indigo-400'
                          }`}
                        >
                          {formatCountdownLabel(days)}
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {subject.difficulty}
                        </td>
                        <td
                          className={`px-4 py-4 text-xs font-medium whitespace-nowrap ${
                            subject.priority === 'High'
                              ? 'text-violet-700 dark:text-violet-400'
                              : subject.priority === 'Medium'
                                ? 'text-blue-700 dark:text-blue-400'
                                : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {subject.priority}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex w-32 items-center gap-2.5">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${prog?.percentage ?? 0}%`,
                                  backgroundColor: subject.color,
                                }}
                              />
                            </div>
                            <span className="w-8 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                              {prog?.percentage ?? 0}%
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                            {prog?.completedTasks ?? 0}/{prog?.totalTasks ?? 0} tasks
                          </p>
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onAddTaskForSubject(subject.id)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
                              title={`Add task for ${subject.name}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Task</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditSubject(subject)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                              aria-label={`Edit ${subject.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSubject(subject)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                              aria-label={`Delete ${subject.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="grid grid-cols-1 gap-3.5 md:hidden">
            {filteredSubjects.map((subject) => {
              const prog = progressMap.get(subject.id);
              const days = prog?.daysUntilExam ?? 0;
              const isUrgent = days >= 0 && days <= 5;
              const isPast = days < 0;

              return (
                <article
                  key={subject.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C31]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: subject.color }}
                        />
                        <h3 className="truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
                          {subject.name}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {subject.difficulty} · {subject.priority} priority
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-xs font-medium tabular-nums ${
                        isPast
                          ? 'text-slate-400'
                          : isUrgent
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                    >
                      {formatCountdownLabel(days)}
                    </span>
                  </div>

                  {subject.notes && (
                    <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">
                      {subject.notes}
                    </p>
                  )}

                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${prog?.percentage ?? 0}%`,
                          backgroundColor: subject.color,
                        }}
                      />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {prog?.percentage ?? 0}%
                    </span>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {formatReadableDate(subject.examDate)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onAddTaskForSubject(subject.id)}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
                      >
                        + Task
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditSubject(subject)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label={`Edit ${subject.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSubject(subject)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                        aria-label={`Delete ${subject.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
