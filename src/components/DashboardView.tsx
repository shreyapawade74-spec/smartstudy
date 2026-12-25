import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  ListTodo,
  Plus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  NavSection,
  SavedTimetable,
  StudyTask,
  Subject,
  SubjectProgress,
  ThemeMode,
} from '../types';
import {
  formatCountdownLabel,
  formatMinutesToDuration,
  formatReadableDate,
  formatTime12Hour,
  getDaysUntil,
} from '../utils/date';
import { EmptyState } from './EmptyState';

interface DashboardViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  subjectProgress: SubjectProgress[];
  timetable: SavedTimetable | null;
  theme: ThemeMode;
  onNavigate: (section: NavSection) => void;
  onToggleSlotComplete: (slotId: string) => void;
  onOpenAddSubject: () => void;
  onOpenAddTask: () => void;
  onGenerateTimetable: () => void;
  onLoadSampleData: () => void;
}

export function DashboardView({
  subjects,
  tasks,
  subjectProgress,
  timetable,
  theme,
  onNavigate,
  onToggleSlotComplete,
  onOpenAddSubject,
  onOpenAddTask,
  onGenerateTimetable,
  onLoadSampleData,
}: DashboardViewProps) {
  const upcomingExams = subjects
    .filter((s) => getDaysUntil(s.examDate) >= 0)
    .sort((a, b) => getDaysUntil(a.examDate) - getDaysUntil(b.examDate));

  const nextExam = upcomingExams[0] || null;
  const completedTasks = tasks.filter((t) => t.completed);
  const pendingTasks = tasks.filter((t) => !t.completed);
  const pendingMinutes = pendingTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);
  const overallPercent =
    tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

  const hardOrHighCount = subjects.filter(
    (s) => s.difficulty === 'Hard' || s.priority === 'High'
  ).length;

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const studySlots = (timetable?.slots || []).filter((slot) => slot.type === 'study');
  const completedStudySlots = studySlots.filter((s) => s.completed).length;

  const chartData = subjectProgress.map((sp) => ({
    name: sp.subject.name.length > 16 ? `${sp.subject.name.slice(0, 14)}…` : sp.subject.name,
    fullName: sp.subject.name,
    progress: sp.percentage,
    completed: sp.completedTasks,
    total: sp.totalTasks,
    color: sp.subject.color,
  }));

  if (subjects.length === 0 && tasks.length === 0) {
    return (
      <div className="animate-fade-up space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 p-7 text-white shadow-sm sm:p-9">
          <p className="text-sm font-medium text-indigo-100">{todayFormatted}</p>
          <h2 className="mt-2 max-w-2xl font-display text-2xl font-bold tracking-tight text-balance sm:text-3xl">
            Plan your semester with clarity and calm
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-indigo-100/90 sm:text-base">
            Add your subjects and exam dates to automatically generate balanced daily study
            timetables, track tasks, and watch your readiness grow.
          </p>
        </div>

        <EmptyState
          icon={BookOpen}
          title="Your study planner is empty"
          description="Start by adding your first subject with an exam date, or load realistic college sample data to explore every feature immediately."
          primaryAction={{
            label: 'Add your first subject',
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

  return (
    <div className="animate-fade-up space-y-6">
      {/* Focused Overview Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-indigo-100">{todayFormatted}</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-balance sm:text-[26px]">
              {nextExam
                ? `Next exam: ${nextExam.name}`
                : 'Stay consistent with your study plan'}
            </h2>
            <p className="mt-1.5 text-sm text-indigo-100/90">
              {nextExam ? (
                <>
                  <span className="tabular-nums font-medium text-white">
                    {formatCountdownLabel(getDaysUntil(nextExam.examDate))}
                  </span>
                  <span className="mx-2 opacity-60">·</span>
                  <span>{formatReadableDate(nextExam.examDate)}</span>
                  <span className="mx-2 opacity-60">·</span>
                  <span>
                    {nextExam.difficulty} difficulty, {nextExam.priority} priority
                  </span>
                </>
              ) : (
                `${subjects.length} subjects tracked · ${pendingTasks.length} tasks waiting`
              )}
            </p>
          </div>

          <div className="w-full max-w-xs shrink-0">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-indigo-100">Overall study progress</span>
              <span className="font-mono text-lg font-semibold tabular-nums text-white">
                {overallPercent}%
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-indigo-100/90 tabular-nums">
              {completedTasks.length} of {tasks.length} study tasks completed
            </p>
          </div>
        </div>
      </section>

      {/* 4-column KPI Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Total subjects
            </span>
            <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {subjects.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">{hardOrHighCount}</span> hard or high priority
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Upcoming exams
            </span>
            <CalendarClock className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {upcomingExams.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {nextExam
              ? `Closest in ${formatCountdownLabel(getDaysUntil(nextExam.examDate))}`
              : 'No upcoming dates set'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Pending tasks
            </span>
            <ListTodo className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {pendingTasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Est. <span className="tabular-nums">{formatMinutesToDuration(pendingMinutes)}</span>{' '}
            remaining
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Completed tasks
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {completedTasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">{overallPercent}%</span> overall completion
          </p>
        </div>
      </section>

      {/* Main 2-column row: Schedule + Exam Countdown */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Today's Study Schedule */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31] xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Today’s study schedule
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {timetable && timetable.slots.length > 0 ? (
                  <>
                    <span className="tabular-nums">
                      {formatMinutesToDuration(timetable.totalStudyMinutes)}
                    </span>{' '}
                    study
                    <span className="mx-1.5">·</span>
                    <span className="tabular-nums">
                      {completedStudySlots}/{studySlots.length}
                    </span>{' '}
                    sessions done
                  </>
                ) : (
                  'Generate a daily schedule based on exam urgency and priority'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 whitespace-nowrap shrink-0"
            >
              <span>Open timetable</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {!timetable || timetable.slots.length === 0 ? (
            <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-700/80">
              <Clock className="h-6 w-6 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                No timetable generated yet
              </p>
              <button
                type="button"
                onClick={onGenerateTimetable}
                className="mt-4 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-medium text-white shadow-sm hover:from-indigo-500 hover:to-violet-500"
              >
                Generate timetable
              </button>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
              {timetable.slots.slice(0, 7).map((slot) => {
                const isBreak = slot.type === 'break';
                return (
                  <li
                    key={slot.id}
                    className={`flex items-center justify-between gap-3 py-3 ${
                      slot.completed && !isBreak ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="w-[74px] shrink-0 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {formatTime12Hour(slot.startTime)}
                      </span>

                      {isBreak ? (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          <Coffee className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleSlotComplete(slot.id)}
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                            slot.completed
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-[#0F172A]'
                          }`}
                          aria-label={
                            slot.completed
                              ? `Mark ${slot.subjectName} incomplete`
                              : `Mark ${slot.subjectName} complete`
                          }
                        >
                          {slot.completed && <Check className="h-3.5 w-3.5" />}
                        </button>
                      )}

                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-medium ${
                            isBreak
                              ? 'text-slate-500 dark:text-slate-400'
                              : slot.completed
                                ? 'text-slate-500 line-through dark:text-slate-400'
                                : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {slot.subjectName}
                        </p>
                        {!isBreak && (
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {slot.difficulty} · {slot.priority} priority
                          </p>
                        )}
                      </div>
                    </div>

                    <span className="shrink-0 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {slot.durationMinutes}m
                    </span>
                  </li>
                );
              })}
              {timetable.slots.length > 7 && (
                <li className="pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => onNavigate('timetable')}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    View all {timetable.slots.length} scheduled blocks
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>

        {/* Exam Countdown */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31] xl:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Exam countdown
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Sorted by nearest exam date
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAddTask}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add task</span>
            </button>
          </div>

          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
            {[...subjectProgress]
              .sort((a, b) => a.daysUntilExam - b.daysUntilExam)
              .slice(0, 6)
              .map((item) => {
                const isUrgent = item.daysUntilExam >= 0 && item.daysUntilExam <= 5;
                const isPast = item.daysUntilExam < 0;
                return (
                  <li key={item.subject.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: item.subject.color }}
                            aria-hidden="true"
                          />
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {item.subject.name}
                          </p>
                        </div>
                        <p className="mt-0.5 pl-[18px] text-xs text-slate-500 dark:text-slate-400">
                          {formatReadableDate(item.subject.examDate)} · {item.subject.difficulty}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs font-medium tabular-nums ${
                          isPast
                            ? 'text-slate-400 dark:text-slate-500'
                            : isUrgent
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        {formatCountdownLabel(item.daysUntilExam)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-3 pl-[18px]">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: item.subject.color,
                          }}
                        />
                      </div>
                      <span className="w-9 text-right font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {item.percentage}%
                      </span>
                    </div>
                  </li>
                );
              })}
          </ul>
        </div>
      </section>

      {/* Subject-wise Readiness Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Subject completion overview
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Updates automatically as you check off study tasks
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 whitespace-nowrap shrink-0"
          >
            <span>Detailed analytics</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-5 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={theme === 'dark' ? '#1E293B' : '#E2E8F0'}
              />
              <XAxis
                dataKey="name"
                tick={{
                  fill: theme === 'dark' ? '#94A3B8' : '#64748B',
                  fontSize: 12,
                }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                unit="%"
                tick={{
                  fill: theme === 'dark' ? '#94A3B8' : '#64748B',
                  fontSize: 12,
                }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: theme === 'dark' ? 'rgba(99,102,241,0.08)' : 'rgba(99,102,241,0.06)' }}
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                  borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: theme === 'dark' ? '#F8FAFC' : '#0F172A',
                }}
                formatter={(value, _name, item) => [
                  `${value}% (${item.payload.completed}/${item.payload.total} tasks)`,
                  item.payload.fullName,
                ]}
                labelFormatter={() => ''}
              />
              <Bar dataKey="progress" radius={[6, 6, 0, 0]} maxBarSize={52}>
                {chartData.map((entry, idx) => (
                  <Cell key={`bar-${idx}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
