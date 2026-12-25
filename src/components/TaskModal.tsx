import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { PriorityLevel, StudyTask, Subject } from '../types';
import { addDaysToToday } from '../utils/date';

interface TaskModalProps {
  isOpen: boolean;
  editingTask: StudyTask | null;
  subjects: Subject[];
  defaultSubjectId?: string;
  onSave: (
    data: Omit<StudyTask, 'id' | 'createdAt' | 'completed' | 'completedAt'>,
    editingId?: string
  ) => void;
  onClose: () => void;
}

const PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High'];

interface FormErrors {
  title?: string;
  subjectId?: string;
  dueDate?: string;
  estimatedMinutes?: string;
}

export function TaskModal({
  isOpen,
  editingTask,
  subjects,
  defaultSubjectId,
  onSave,
  onClose,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [dueDate, setDueDate] = useState(addDaysToToday(2));
  const [estimatedMinutes, setEstimatedMinutes] = useState('45');
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setSubjectId(editingTask.subjectId);
      setDueDate(editingTask.dueDate);
      setEstimatedMinutes(String(editingTask.estimatedMinutes));
      setPriority(editingTask.priority);
    } else {
      setTitle('');
      setSubjectId(
        defaultSubjectId && subjects.some((s) => s.id === defaultSubjectId)
          ? defaultSubjectId
          : subjects[0]?.id || ''
      );
      setDueDate(addDaysToToday(2));
      setEstimatedMinutes('45');
      setPriority('Medium');
    }
    setErrors({});
  }, [isOpen, editingTask, subjects, defaultSubjectId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const trimmedTitle = title.trim();
    const minutes = Number(estimatedMinutes);

    if (!trimmedTitle) {
      nextErrors.title = 'Task title is required.';
    } else if (trimmedTitle.length < 3) {
      nextErrors.title = 'Enter at least 3 characters.';
    } else if (trimmedTitle.length > 120) {
      nextErrors.title = 'Keep the title under 120 characters.';
    }

    if (!subjectId || !subjects.some((s) => s.id === subjectId)) {
      nextErrors.subjectId = 'Choose a valid subject.';
    }

    if (!dueDate) {
      nextErrors.dueDate = 'Select a target date.';
    }

    if (!Number.isFinite(minutes) || minutes < 5 || minutes > 480) {
      nextErrors.estimatedMinutes = 'Enter between 5 and 480 minutes.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSave(
      {
        title: title.trim(),
        subjectId,
        dueDate,
        estimatedMinutes: Math.round(Number(estimatedMinutes)),
        priority,
      },
      editingTask?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-in w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700/80 dark:bg-[#131C31]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2
            id="task-modal-title"
            className="font-display text-lg font-semibold text-slate-900 dark:text-white"
          >
            {editingTask ? 'Edit task' : 'Add study task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="task-title"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Task description
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g. Complete Chapter 4 practice problems"
              className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500 ${
                errors.title
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
              }`}
              autoFocus
            />
            {errors.title && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.title}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-subject"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Subject
            </label>
            <select
              id="task-subject"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                if (errors.subjectId) setErrors((prev) => ({ ...prev, subjectId: undefined }));
              }}
              className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 dark:bg-[#0F172A] dark:text-white ${
                errors.subjectId
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
              }`}
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
            {errors.subjectId && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.subjectId}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-due-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Due date
              </label>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }));
                }}
                className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums transition-colors focus:outline-none focus:ring-2 dark:bg-[#0F172A] dark:text-white ${
                  errors.dueDate
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
                }`}
              />
              {errors.dueDate && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.dueDate}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="task-minutes"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Estimated time (minutes)
              </label>
              <input
                id="task-minutes"
                type="number"
                min={5}
                max={480}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => {
                  setEstimatedMinutes(e.target.value);
                  if (errors.estimatedMinutes) {
                    setErrors((prev) => ({ ...prev, estimatedMinutes: undefined }));
                  }
                }}
                className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums transition-colors focus:outline-none focus:ring-2 dark:bg-[#0F172A] dark:text-white ${
                  errors.estimatedMinutes
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
                }`}
              />
              {errors.estimatedMinutes && (
                <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                  {errors.estimatedMinutes}
                </p>
              )}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Priority
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0F172A]">
              {PRIORITIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPriority(level)}
                  className={`rounded-md py-1.5 text-xs font-medium transition-all ${
                    priority === level
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-violet-600 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {editingTask ? 'Save changes' : 'Add task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
