import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Moon, Plus, RefreshCw, Sun } from 'lucide-react';
import type {
  NavSection,
  SavedTimetable,
  StudyTask,
  Subject,
  SubjectProgress,
  ThemeMode,
  TimetableConfig,
  ToastMessage,
} from './types';
import { addDaysToToday, getDaysUntil } from './utils/date';
import { createSeedData } from './utils/seedData';
import {
  STORAGE_KEYS,
  loadAppData,
  loadInitialTheme,
  saveTheme,
  writeToStorage,
} from './utils/storage';
import { DEFAULT_TIMETABLE_CONFIG, generateTimetable } from './utils/timetable';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardView } from './components/DashboardView';
import { ProgressView } from './components/ProgressView';
import { Sidebar } from './components/Sidebar';
import { SubjectModal } from './components/SubjectModal';
import { SubjectsView } from './components/SubjectsView';
import { TaskModal } from './components/TaskModal';
import { TasksView } from './components/TasksView';
import { TimetableView } from './components/TimetableView';
import { ToastContainer } from './components/ToastContainer';

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of exams, tasks, and today’s schedule',
  },
  subjects: {
    title: 'Subjects',
    subtitle: 'Manage courses, exam dates, difficulty, and priority',
  },
  timetable: {
    title: 'Timetable',
    subtitle: 'Weighted daily study schedule with automatic breaks',
  },
  tasks: {
    title: 'Study Tasks',
    subtitle: 'Track pending and completed study checklist items',
  },
  progress: {
    title: 'Progress',
    subtitle: 'Subject-wise completion and overall exam readiness',
  },
};

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

interface ConfirmState {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [timetable, setTimetable] = useState<SavedTimetable | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Modals
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [defaultTaskSubjectId, setDefaultTaskSubjectId] = useState<string | undefined>(
    undefined
  );

  const [confirmState, setConfirmState] = useState<ConfirmState>({
    isOpen: false,
    title: '',
    description: '',
    confirmLabel: 'Delete',
    onConfirm: () => {},
  });

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimers = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = toastTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      const timer = window.setTimeout(() => dismissToast(id), 3600);
      toastTimers.current.set(id, timer);
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  // Sync theme to <html> element and localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Hydrate app state from localStorage (seed once on very first visit)
  useEffect(() => {
    const loaded = loadAppData();
    if (loaded.isFirstVisit) {
      const seed = createSeedData();
      setSubjects(seed.subjects);
      setTasks(seed.tasks);
      setTimetable(seed.timetable);
      writeToStorage(STORAGE_KEYS.subjects, seed.subjects);
      writeToStorage(STORAGE_KEYS.tasks, seed.tasks);
      writeToStorage(STORAGE_KEYS.timetable, seed.timetable);
      try {
        window.localStorage.setItem(STORAGE_KEYS.initialized, 'true');
      } catch {
        // Ignore storage errors
      }
    } else {
      setSubjects(loaded.subjects);
      setTasks(loaded.tasks);
      setTimetable(loaded.timetable);
    }
    setHydrated(true);
  }, []);

  // Persist changes back to localStorage after hydration
  useEffect(() => {
    if (!hydrated) return;
    writeToStorage(STORAGE_KEYS.subjects, subjects);
  }, [subjects, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeToStorage(STORAGE_KEYS.tasks, tasks);
  }, [tasks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeToStorage(STORAGE_KEYS.timetable, timetable);
  }, [timetable, hydrated]);

  // Derived subject progress metrics
  const subjectProgress: SubjectProgress[] = useMemo(() => {
    return subjects.map((subject) => {
      const subjectTasks = tasks.filter((t) => t.subjectId === subject.id);
      const completed = subjectTasks.filter((t) => t.completed);
      const totalEstimatedMinutes = subjectTasks.reduce(
        (sum, t) => sum + t.estimatedMinutes,
        0
      );
      const completedMinutes = completed.reduce(
        (sum, t) => sum + t.estimatedMinutes,
        0
      );
      const percentage =
        subjectTasks.length > 0
          ? Math.round((completed.length / subjectTasks.length) * 100)
          : 0;

      return {
        subject,
        totalTasks: subjectTasks.length,
        completedTasks: completed.length,
        pendingTasks: subjectTasks.length - completed.length,
        percentage,
        totalEstimatedMinutes,
        completedMinutes,
        daysUntilExam: getDaysUntil(subject.examDate),
      };
    });
  }, [subjects, tasks]);

  const pendingTaskCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );

  // Actions
  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLoadSampleData = () => {
    const seed = createSeedData();
    setSubjects(seed.subjects);
    setTasks(seed.tasks);
    setTimetable(seed.timetable);
    pushToast('success', 'Sample study plan loaded', 'Explore subjects, tasks, and timetable.');
  };

  const handleOpenAddSubject = () => {
    setEditingSubject(null);
    setSubjectModalOpen(true);
  };

  const handleEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = (
    data: Omit<Subject, 'id' | 'createdAt'>,
    editingId?: string
  ) => {
    if (editingId) {
      setSubjects((prev) =>
        prev.map((s) => (s.id === editingId ? { ...s, ...data } : s))
      );
      // Keep matching timetable slot names/colors synced if present
      setTimetable((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          slots: prev.slots.map((slot) =>
            slot.subjectId === editingId
              ? {
                  ...slot,
                  subjectName: data.name,
                  color: data.color,
                  difficulty: data.difficulty,
                  priority: data.priority,
                }
              : slot
          ),
        };
      });
      pushToast('success', 'Subject updated', `"${data.name}" has been saved.`);
    } else {
      const newSubject: Subject = {
        ...data,
        id: createId('sub'),
        createdAt: new Date().toISOString(),
      };
      setSubjects((prev) => [...prev, newSubject]);
      pushToast('success', 'Subject added', `"${data.name}" is now in your planner.`);
    }
  };

  const handleRequestDeleteSubject = (subject: Subject) => {
    const linkedTaskCount = tasks.filter((t) => t.subjectId === subject.id).length;
    setConfirmState({
      isOpen: true,
      title: `Delete "${subject.name}"?`,
      description:
        linkedTaskCount > 0
          ? `This will permanently remove this subject and its ${linkedTaskCount} linked study ${
              linkedTaskCount === 1 ? 'task' : 'tasks'
            }. Your timetable will update automatically.`
          : 'This will permanently remove this subject from your planner and timetable.',
      confirmLabel: 'Delete subject',
      onConfirm: () => {
        const remainingSubjects = subjects.filter((s) => s.id !== subject.id);
        setSubjects(remainingSubjects);
        setTasks((prev) => prev.filter((t) => t.subjectId !== subject.id));
        setTimetable((prev) => {
          if (!prev) return prev;
          if (remainingSubjects.length === 0) return null;
          return generateTimetable(remainingSubjects, prev.config, prev.seed);
        });
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        pushToast('info', 'Subject deleted', `"${subject.name}" was removed.`);
      },
    });
  };

  const handleOpenAddTask = (subjectId?: string) => {
    if (subjects.length === 0) {
      pushToast('error', 'Add a subject first', 'Create a subject before adding study tasks.');
      handleOpenAddSubject();
      return;
    }
    setEditingTask(null);
    setDefaultTaskSubjectId(subjectId);
    setTaskModalOpen(true);
  };

  const handleEditTask = (task: StudyTask) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const handleSaveTask = (
    data: Omit<StudyTask, 'id' | 'createdAt' | 'completed' | 'completedAt'>,
    editingId?: string
  ) => {
    if (editingId) {
      setTasks((prev) =>
        prev.map((t) => (t.id === editingId ? { ...t, ...data } : t))
      );
      pushToast('success', 'Task updated', `"${data.title}" has been saved.`);
    } else {
      const newTask: StudyTask = {
        ...data,
        id: createId('task'),
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setTasks((prev) => [newTask, ...prev]);
      pushToast('success', 'Task added', 'Your progress bars have been updated.');
    }
  };

  const handleQuickAddTask = (title: string, subjectId: string) => {
    const newTask: StudyTask = {
      id: createId('task'),
      subjectId,
      title,
      dueDate: addDaysToToday(2),
      estimatedMinutes: 45,
      priority: 'Medium',
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [newTask, ...prev]);
    pushToast('success', 'Task added', title);
  };

  const handleToggleTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const nextCompleted = !task.completed;
        return {
          ...task,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : undefined,
        };
      })
    );
  };

  const handleRequestDeleteTask = (task: StudyTask) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete study task?',
      description: `"${task.title}" will be permanently removed from your checklist.`,
      confirmLabel: 'Delete task',
      onConfirm: () => {
        setTasks((prev) => prev.filter((t) => t.id !== task.id));
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        pushToast('info', 'Task deleted');
      },
    });
  };

  const handleClearCompletedTasks = () => {
    const count = tasks.filter((t) => t.completed).length;
    if (count === 0) return;
    setConfirmState({
      isOpen: true,
      title: `Clear ${count} completed ${count === 1 ? 'task' : 'tasks'}?`,
      description: 'Completed tasks will be permanently removed from your checklist.',
      confirmLabel: 'Clear completed',
      onConfirm: () => {
        setTasks((prev) => prev.filter((t) => !t.completed));
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        pushToast('info', 'Completed tasks cleared', `Removed ${count} items.`);
      },
    });
  };

  const handleGenerateTimetable = (customConfig?: TimetableConfig) => {
    if (subjects.length === 0) {
      pushToast('error', 'No subjects available', 'Add at least one subject first.');
      return;
    }
    const configToUse = customConfig || timetable?.config || DEFAULT_TIMETABLE_CONFIG;
    const nextSeed = Date.now() + Math.floor(Math.random() * 10000);
    const nextTimetable = generateTimetable(subjects, configToUse, nextSeed);
    setTimetable(nextTimetable);
    pushToast(
      'success',
      timetable ? 'Timetable regenerated' : 'Timetable generated',
      `${nextTimetable.slots.filter((s) => s.type === 'study').length} study sessions scheduled with breaks.`
    );
  };

  const handleToggleSlotComplete = (slotId: string) => {
    setTimetable((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.id === slotId ? { ...slot, completed: !slot.completed } : slot
        ),
      };
    });
  };

  const handleResetCompletedSlots = () => {
    setTimetable((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        slots: prev.slots.map((slot) => ({ ...slot, completed: false })),
      };
    });
    pushToast('info', 'Timetable checkmarks cleared');
  };

  const currentMeta = SECTION_META[activeSection];

  const renderPrimaryHeaderAction = () => {
    if (activeSection === 'tasks') {
      return (
        <button
          type="button"
          onClick={() => handleOpenAddTask()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Add task</span>
        </button>
      );
    }
    if (activeSection === 'timetable') {
      return (
        <button
          type="button"
          onClick={() => handleGenerateTimetable()}
          disabled={subjects.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Regenerate</span>
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={handleOpenAddSubject}
        className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
      >
        <Plus className="h-4 w-4" />
        <span>Add subject</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        pendingTaskCount={pendingTaskCount}
        subjectCount={subjects.length}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Compact sticky top bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1120]/85 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                {currentMeta.title}
              </h1>
              <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131C31] dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )}
            </button>
            {renderPrimaryHeaderAction()}
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeSection === 'dashboard' && (
            <DashboardView
              subjects={subjects}
              tasks={tasks}
              subjectProgress={subjectProgress}
              timetable={timetable}
              theme={theme}
              onNavigate={setActiveSection}
              onToggleSlotComplete={handleToggleSlotComplete}
              onOpenAddSubject={handleOpenAddSubject}
              onOpenAddTask={() => handleOpenAddTask()}
              onGenerateTimetable={() => handleGenerateTimetable()}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeSection === 'subjects' && (
            <SubjectsView
              subjects={subjects}
              subjectProgress={subjectProgress}
              onAddSubject={handleOpenAddSubject}
              onEditSubject={handleEditSubject}
              onDeleteSubject={handleRequestDeleteSubject}
              onAddTaskForSubject={(subjectId) => handleOpenAddTask(subjectId)}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeSection === 'timetable' && (
            <TimetableView
              subjects={subjects}
              timetable={timetable}
              theme={theme}
              onGenerate={handleGenerateTimetable}
              onToggleSlotComplete={handleToggleSlotComplete}
              onResetCompletedSlots={handleResetCompletedSlots}
              onOpenAddSubject={handleOpenAddSubject}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeSection === 'tasks' && (
            <TasksView
              subjects={subjects}
              tasks={tasks}
              onQuickAddTask={handleQuickAddTask}
              onOpenAddTask={() => handleOpenAddTask()}
              onEditTask={handleEditTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleRequestDeleteTask}
              onClearCompleted={handleClearCompletedTasks}
              onOpenAddSubject={handleOpenAddSubject}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeSection === 'progress' && (
            <ProgressView
              subjects={subjects}
              tasks={tasks}
              subjectProgress={subjectProgress}
              theme={theme}
              onAddTaskForSubject={(subjectId) => handleOpenAddTask(subjectId)}
              onOpenAddSubject={handleOpenAddSubject}
              onLoadSampleData={handleLoadSampleData}
            />
          )}
        </main>
      </div>

      {/* Modals & Notifications */}
      <SubjectModal
        isOpen={subjectModalOpen}
        editingSubject={editingSubject}
        existingNames={subjects.map((s) => s.name)}
        onSave={handleSaveSubject}
        onClose={() => setSubjectModalOpen(false)}
      />

      <TaskModal
        isOpen={taskModalOpen}
        editingTask={editingTask}
        subjects={subjects}
        defaultSubjectId={defaultTaskSubjectId}
        onSave={handleSaveTask}
        onClose={() => setTaskModalOpen(false)}
      />

      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
