import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { PriorityLevel, StudyTask, Subject } from '../types';
import {
  addDaysToToday,
  formatCountdownLabel,
  formatMinutesToDuration,
  getDaysUntil,
} from '../utils/date';
import { EmptyState } from './EmptyState';

interface TasksViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  onQuickAddTask: (title: string, subjectId: string) => void;
  onOpenAddTask: () => void;
  onEditTask: (task: StudyTask) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (task: StudyTask) => void;
  onClearCompleted: () => void;
  onOpenAddSubject: () => void;
  onLoadSampleData: () => void;
}

type StatusFilter = 'all' | 'pending' | 'completed';

export function TasksView({
  subjects,
  tasks,
  onQuickAddTask,
  onOpenAddTask,
  onEditTask,
  onToggleTask,
  onDeleteTask,
  onClearCompleted,
  onOpenAddSubject,
  onLoadSampleData,
}: TasksViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick-add state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickSubjectId, setQuickSubjectId] = useState(subjects[0]?.id || '');
  const [quickError, setQuickError] = useState('');

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const effectiveQuickSubjectId =
    quickSubjectId && subjectMap.has(quickSubjectId)
      ? quickSubjectId
      : subjects[0]?.id || '';

  const completedCount = tasks.filter((t) => t.completed).length;
  const pendingCount = tasks.length - completedCount;
  const overallPercent =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks
      .filter((task) => {
        if (statusFilter === 'pending' && task.completed) return false;
        if (statusFilter === 'completed' && !task.completed) return false;
        if (subjectFilter !== 'all' && task.subjectId !== subjectFilter) return false;
        if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
        if (q) {
          const subjectName = subjectMap.get(task.subjectId)?.name || '';
          if (
            !task.title.toLowerCase().includes(q) &&
            !subjectName.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [tasks, statusFilter, subjectFilter, priorityFilter, searchQuery, subjectMap]);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) {
      setQuickError('Enter a task description first.');
      return;
    }
    if (trimmed.length < 3) {
      setQuickError('Enter at least 3 characters.');
      return;
    }
    if (!effectiveQuickSubjectId) {
      setQuickError('Add a subject before creating a task.');
      return;
    }
    onQuickAddTask(trimmed, effectiveQuickSubjectId);
    setQuickTitle('');
    setQuickError('');
  };

  if (subjects.length === 0) {
    return (
      <div className="animate-fade-up">
        <EmptyState
          icon={CheckSquare}
          title="Add a subject before adding tasks"
          description="Tasks link directly to your subjects so your study progress updates automatically as you complete them."
          primaryAction={{
            label: 'Add first subject',
            onClick: onOpenAddSubject,
          }}
          secondaryAction={{
            label: 'Load sample data',
            onClick: onLoadSampleData,
          }}
        />
      </div>
    );
  }

  const hasFilters =
    statusFilter !== 'all' ||
    subjectFilter !== 'all' ||
    priorityFilter !== 'all' ||
    searchQuery.trim() !== '';

  return (
    <div className="animate-fade-up space-y-5">
      {/* Quick-add bar */}
      <form
        onSubmit={handleQuickAddSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C31]"
        noValidate
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => {
              setQuickTitle(e.target.value);
              if (quickError) setQuickError('');
            }}
            placeholder="Quick add a study task (e.g. Revise Chapter 3 notes)..."
            aria-label="Quick add study task"
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500"
          />
          <select
            value={effectiveQuickSubjectId}
            onChange={(e) => setQuickSubjectId(e.target.value)}
            aria-label="Subject for new task"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 sm:max-w-[210px]"
          >
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        </div>
        {quickError && (
          <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{quickError}</p>
        )}
      </form>

      {/* Progress summary line */}
      {tasks.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              <span className="tabular-nums">{completedCount}</span> of{' '}
              <span className="tabular-nums">{tasks.length}</span> tasks completed
            </p>
            <div className="flex items-center gap-4">
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={onClearCompleted}
                  className="text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                >
                  Clear completed
                </button>
              )}
              <span className="font-mono text-sm font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                {overallPercent}%
              </span>
            </div>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Filters toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C31] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status segmented control */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0F172A]">
            {(
              [
                { id: 'all', label: `All (${tasks.length})` },
                { id: 'pending', label: `Pending (${pendingCount})` },
                { id: 'completed', label: `Done (${completedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition-all whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-indigo-600 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter tasks by subject"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200"
          >
            <option value="all">All subjects</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | PriorityLevel)}
            aria-label="Filter tasks by priority"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200"
          >
            <option value="all">All priorities</option>
            <option value="High">High priority</option>
            <option value="Medium">Medium priority</option>
            <option value="Low">Low priority</option>
          </select>
        </div>

        <div className="relative lg:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks..."
            aria-label="Search tasks"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500"
          />
        </div>
      </div>

      {/* Checklist */}
      {tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No study tasks yet"
          description="Break your exam syllabus into small, achievable tasks using the quick-add bar above or create a detailed task."
          primaryAction={{
            label: 'Add detailed task',
            onClick: onOpenAddTask,
          }}
        />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No tasks match your filters"
          description="Try switching status tabs or clearing your active search and dropdown filters."
          primaryAction={
            hasFilters
              ? {
                  label: 'Reset filters',
                  onClick: () => {
                    setStatusFilter('all');
                    setSubjectFilter('all');
                    setPriorityFilter('all');
                    setSearchQuery('');
                  },
                }
              : undefined
          }
        />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131C31]">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredTasks.map((task) => {
              const subject = subjectMap.get(task.subjectId);
              const daysUntilDue = getDaysUntil(task.dueDate || addDaysToToday(0));
              const isOverdue = !task.completed && daysUntilDue < 0;

              return (
                <li
                  key={task.id}
                  className="flex items-start justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:mt-0 ${
                        task.completed
                          ? 'border-indigo-600 bg-gradient-to-br from-indigo-600 to-violet-600 text-white'
                          : 'border-slate-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-[#0F172A]'
                      }`}
                      aria-label={
                        task.completed
                          ? `Mark "${task.title}" as pending`
                          : `Mark "${task.title}" as completed`
                      }
                    >
                      {task.completed && <Check className="h-3.5 w-3.5" />}
                    </button>

                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium transition-colors ${
                          task.completed
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: subject?.color || '#6366F1' }}
                            aria-hidden="true"
                          />
                          <span>{subject?.name || 'General'}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono tabular-nums ${
                            isOverdue ? 'font-medium text-rose-600 dark:text-rose-400' : ''
                          }`}
                        >
                          {isOverdue ? 'Overdue · ' : ''}
                          {formatCountdownLabel(daysUntilDue)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatMinutesToDuration(task.estimatedMinutes)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            task.priority === 'High' && !task.completed
                              ? 'font-medium text-violet-600 dark:text-violet-400'
                              : ''
                          }
                        >
                          {task.priority} priority
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                      aria-label={`Edit task ${task.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                      aria-label={`Delete task ${task.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
