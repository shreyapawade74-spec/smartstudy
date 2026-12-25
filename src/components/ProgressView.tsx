import { Plus, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { StudyTask, Subject, SubjectProgress, ThemeMode } from '../types';
import { formatCountdownLabel, formatMinutesToDuration } from '../utils/date';
import { EmptyState } from './EmptyState';

interface ProgressViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  subjectProgress: SubjectProgress[];
  theme: ThemeMode;
  onAddTaskForSubject: (subjectId: string) => void;
  onOpenAddSubject: () => void;
  onLoadSampleData: () => void;
}

export function ProgressView({
  subjects,
  tasks,
  subjectProgress,
  theme,
  onAddTaskForSubject,
  onOpenAddSubject,
  onLoadSampleData,
}: ProgressViewProps) {
  if (subjects.length === 0) {
    return (
      <div className="animate-fade-up">
        <EmptyState
          icon={TrendingUp}
          title="No progress data yet"
          description="Add subjects and study tasks to unlock subject-wise progress bars, completion charts, and exam readiness tracking."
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

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const overallPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalEstimatedMinutes = tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);
  const completedMinutes = tasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + t.estimatedMinutes, 0);

  // SVG Ring math
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (overallPercent / 100) * circumference;

  // Stacked bar chart data
  const stackedChartData = subjectProgress.map((sp) => ({
    name:
      sp.subject.name.length > 14
        ? `${sp.subject.name.slice(0, 12)}…`
        : sp.subject.name,
    fullName: sp.subject.name,
    Completed: sp.completedTasks,
    Pending: sp.pendingTasks,
  }));

  // Difficulty workload pie data
  const difficultyDistribution = (['Hard', 'Medium', 'Easy'] as const)
    .map((level) => ({
      name: level,
      value: subjects.filter((s) => s.difficulty === level).length,
      color:
        level === 'Hard'
          ? '#6366F1'
          : level === 'Medium'
            ? '#8B5CF6'
            : '#0EA5E9',
    }))
    .filter((item) => item.value > 0);

  return (
    <div className="animate-fade-up space-y-6">
      {/* Top Overview Split */}
      <section className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31] lg:grid-cols-12 lg:items-center">
        <div className="flex flex-col items-center gap-6 sm:flex-row lg:col-span-7">
          <div className="relative h-36 w-36 shrink-0">
            <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
              <defs>
                <linearGradient id="progressRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4F46E5" />
                  <stop offset="50%" stopColor="#7C3AED" />
                  <stop offset="100%" stopColor="#2563EB" />
                </linearGradient>
              </defs>
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={theme === 'dark' ? '#1E293B' : '#E2E8F0'}
                strokeWidth="12"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="url(#progressRingGrad)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {overallPercent}%
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Complete
              </span>
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Overall study readiness
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
              {overallPercent === 100 && totalTasks > 0
                ? 'Every planned task is complete. Consider running timed mock exams for final polish.'
                : overallPercent >= 60
                  ? 'Strong momentum. Keep prioritizing subjects with the closest exam dates.'
                  : totalTasks === 0
                    ? 'Add study tasks to your subjects to begin measuring dynamic progress.'
                    : 'Focus on completing high-priority tasks one session at a time.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-4 lg:col-span-5 lg:grid-cols-2 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Tasks done</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {completedTasks}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Remaining</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {pendingTasks}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Time completed</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
              {formatMinutesToDuration(completedMinutes)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total planned</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {formatMinutesToDuration(totalEstimatedMinutes)}
            </p>
          </div>
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31] xl:col-span-8">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Tasks completed vs pending
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Task distribution across each subject
          </p>

          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stackedChartData}
                margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
              >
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
                  allowDecimals={false}
                  tick={{
                    fill: theme === 'dark' ? '#94A3B8' : '#64748B',
                    fontSize: 12,
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{
                    fill:
                      theme === 'dark'
                        ? 'rgba(99,102,241,0.08)'
                        : 'rgba(99,102,241,0.06)',
                  }}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: theme === 'dark' ? '#F8FAFC' : '#0F172A',
                  }}
                  labelFormatter={(_label, payload) =>
                    payload?.[0]?.payload?.fullName || ''
                  }
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                />
                <Bar
                  dataKey="Completed"
                  stackId="tasks"
                  fill="#6366F1"
                  radius={[0, 0, 0, 0]}
                  maxBarSize={48}
                />
                <Bar
                  dataKey="Pending"
                  stackId="tasks"
                  fill={theme === 'dark' ? '#334155' : '#CBD5E1'}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31] xl:col-span-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Course difficulty mix
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Breakdown of your {subjects.length} subjects
          </p>

          <div className="mt-4 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={difficultyDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                  stroke="none"
                >
                  {difficultyDistribution.map((entry, idx) => (
                    <Cell key={`pie-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: theme === 'dark' ? '#F8FAFC' : '#0F172A',
                  }}
                  formatter={(value) => [`${value} subjects`, 'Count']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            {difficultyDistribution.map((item) => (
              <span key={item.name} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>
                  {item.name} ({item.value})
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Subject-wise Progress Bars */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131C31]">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Subject-wise progress
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Dynamic completion percentages based on each subject’s checklist
        </p>

        <ul className="mt-5 divide-y divide-slate-100 dark:divide-slate-800/80">
          {subjectProgress.map((sp) => (
            <li key={sp.subject.id} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: sp.subject.color }}
                    />
                    <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {sp.subject.name}
                    </h4>
                  </div>
                  <p className="mt-0.5 pl-5 text-xs text-slate-500 dark:text-slate-400">
                    {sp.subject.difficulty} · {sp.subject.priority} priority ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatCountdownLabel(sp.daysUntilExam)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                      {sp.percentage}%
                    </p>
                    <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {sp.completedTasks}/{sp.totalTasks} tasks ·{' '}
                      {formatMinutesToDuration(sp.completedMinutes)}/
                      {formatMinutesToDuration(sp.totalEstimatedMinutes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddTaskForSubject(sp.subject.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:text-indigo-400 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Task</span>
                  </button>
                </div>
              </div>

              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${sp.percentage}%`,
                    background: `linear-gradient(90deg, ${sp.subject.color}, #7C3AED)`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
