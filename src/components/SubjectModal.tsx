import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { DifficultyLevel, PriorityLevel, Subject } from '../types';
import { addDaysToToday } from '../utils/date';
import { SUBJECT_COLORS } from '../utils/timetable';

interface SubjectModalProps {
  isOpen: boolean;
  editingSubject: Subject | null;
  existingNames: string[];
  onSave: (data: Omit<Subject, 'id' | 'createdAt'>, editingId?: string) => void;
  onClose: () => void;
}

const DIFFICULTIES: DifficultyLevel[] = ['Easy', 'Medium', 'Hard'];
const PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High'];

interface FormErrors {
  name?: string;
  examDate?: string;
  notes?: string;
}

export function SubjectModal({
  isOpen,
  editingSubject,
  existingNames,
  onSave,
  onClose,
}: SubjectModalProps) {
  const [name, setName] = useState('');
  const [examDate, setExamDate] = useState(addDaysToToday(7));
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingSubject) {
      setName(editingSubject.name);
      setExamDate(editingSubject.examDate);
      setDifficulty(editingSubject.difficulty);
      setPriority(editingSubject.priority);
      setColor(editingSubject.color);
      setNotes(editingSubject.notes || '');
    } else {
      setName('');
      setExamDate(addDaysToToday(10));
      setDifficulty('Medium');
      setPriority('Medium');
      const nextColor = SUBJECT_COLORS[existingNames.length % SUBJECT_COLORS.length];
      setColor(nextColor);
      setNotes('');
    }
    setErrors({});
  }, [isOpen, editingSubject, existingNames.length]);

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
    const trimmedName = name.trim();

    if (!trimmedName) {
      nextErrors.name = 'Subject name is required.';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Enter at least 2 characters.';
    } else if (trimmedName.length > 60) {
      nextErrors.name = 'Keep the subject name under 60 characters.';
    } else {
      const lowerNames = existingNames
        .filter((n) => !editingSubject || n.toLowerCase() !== editingSubject.name.toLowerCase())
        .map((n) => n.toLowerCase());
      if (lowerNames.includes(trimmedName.toLowerCase())) {
        nextErrors.name = 'A subject with this name already exists.';
      }
    }

    if (!examDate) {
      nextErrors.examDate = 'Select an exam date.';
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
      nextErrors.examDate = 'Enter a valid date.';
    }

    if (notes.trim().length > 220) {
      nextErrors.notes = 'Notes must be 220 characters or fewer.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSave(
      {
        name: name.trim(),
        examDate,
        difficulty,
        priority,
        color,
        notes: notes.trim() || undefined,
      },
      editingSubject?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-in max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700/80 dark:bg-[#131C31]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2
            id="subject-modal-title"
            className="font-display text-lg font-semibold text-slate-900 dark:text-white"
          >
            {editingSubject ? 'Edit subject' : 'Add subject'}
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
          {/* Subject Name */}
          <div>
            <label
              htmlFor="subject-name"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Subject name
            </label>
            <input
              id="subject-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g. Organic Chemistry"
              className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500 ${
                errors.name
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
              }`}
              autoFocus
            />
            {errors.name && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.name}</p>
            )}
          </div>

          {/* Exam Date */}
          <div>
            <label
              htmlFor="subject-exam-date"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Exam date
            </label>
            <input
              id="subject-exam-date"
              type="date"
              value={examDate}
              onChange={(e) => {
                setExamDate(e.target.value);
                if (errors.examDate) setErrors((prev) => ({ ...prev, examDate: undefined }));
              }}
              className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums transition-colors focus:outline-none focus:ring-2 dark:bg-[#0F172A] dark:text-white ${
                errors.examDate
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700'
              }`}
            />
            {errors.examDate && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{errors.examDate}</p>
            )}
          </div>

          {/* Difficulty & Priority */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Difficulty level
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0F172A]">
                {DIFFICULTIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={`rounded-md py-1.5 text-xs font-medium transition-all ${
                      difficulty === level
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-indigo-600 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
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
          </div>

          {/* Color Accent */}
          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Chart color
            </span>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              {SUBJECT_COLORS.map((swatch) => {
                const selected = color === swatch;
                return (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    className={`h-7 w-7 rounded-full transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      selected
                        ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-[#131C31]'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch }}
                    aria-label={`Select color ${swatch}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="subject-notes"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Focus notes <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {notes.length}/220
              </span>
            </div>
            <textarea
              id="subject-notes"
              rows={2}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (errors.notes) setErrors((prev) => ({ ...prev, notes: undefined }));
              }}
              placeholder="Key chapters, formulas, or exam format..."
              className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500"
            />
            {errors.notes && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.notes}</p>
            )}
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
              {editingSubject ? 'Save changes' : 'Add subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
