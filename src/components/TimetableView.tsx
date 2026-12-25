import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  Clock,
  Coffee,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SavedTimetable, Subject, ThemeMode, TimetableConfig } from '../types';
import {
  formatMinutesToDuration,
  formatTime12Hour,
} from '../utils/date';
import {
  DEFAULT_TIMETABLE_CONFIG,
  calculateAllocations,
} from '../utils/timetable';
import { EmptyState } from './EmptyState';

interface TimetableViewProps {
  subjects: Subject[];
  timetable: SavedTimetable | null;
  theme: ThemeMode;
  onGenerate: (config: TimetableConfig) => void;
  onToggleSlotComplete: (slotId: string) => void;
  onResetCompletedSlots: () => void;
  onOpenAddSubject: () => void;
  onLoadSampleData: () => void;
}

const SESSION_LENGTHS = [30, 45, 50, 60, 90];
const BREAK_LENGTHS = [5, 10, 15, 20];

export function TimetableView({
  subjects,
  timetable,
  theme,
  onGenerate,
  onToggleSlotComplete,
  onResetCompletedSlots,
  onOpenAddSubject,
  onLoadSampleData,
}: TimetableViewProps) {
  const [config, setConfig] = useState<TimetableConfig>(
    timetable?.config || DEFAULT_TIMETABLE_CONFIG
  );

  useEffect(() => {
    if (timetable?.config) {
      setConfig(timetable.config);
    }
  }, [timetable?.config]);

  const allocations = useMemo(
    () => calculateAllocations(subjects, Math.round(config.dailyHours * 60)),
    [subjects, config.dailyHours]
  );

  const allocationChartData = useMemo(
    () =>
      allocations.map((item) => ({
        name:
          item.subjectName.length > 18
            ? `${item.subjectName.slice(0, 16)}…`
            : item.subjectName,
        fullName: item.subjectName,
        minutes: item.minutes,
        share: item.sharePercent,
        color: item.color,
        difficulty: item.difficulty,
        priority: item.priority,
      })),
    [allocations]
  );

  if (subjects.length === 0) {
    return (
      <div className="animate-fade-up">
        <EmptyState
          icon={CalendarClock}
          title="Add subjects to generate a timetable"
          description="Your daily study timetable automatically allocates more time to harder, higher-priority subjects and upcoming exams with breaks built in."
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

  const studySlots = (timetable?.slots || []).filter((s) => s.type === 'study');
  const completedCount = studySlots.filter((s) => s.completed).length;
  const finishTime =
    timetable && timetable.slots.length > 0
      ? formatTime12Hour(timetable.slots[timetable.slots.length - 1].endTime)
      : '—';

  const handleGenerateClick = () => {
    onGenerate(config);
  };

  return (
    <div className="animate-fade-up grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left column: Generator Controls & Allocation Breakdown */}
      <div className="space-y-6 xl:col-span-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Schedule settings
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Higher-priority, harder, and closer exams receive larger shares of study time.
          </p>

          <div className="mt-5 space-y-5">
            {/* Available study hours */}
            <div>
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="daily-hours"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Daily study hours
                </label>
                <span className="font-mono text-sm font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {config.dailyHours} {config.dailyHours === 1 ? 'hour' : 'hours'}
                </span>
              </div>
              <input
                id="daily-hours"
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={config.dailyHours}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    dailyHours: Number(e.target.value),
                  }))
                }
                className="mt-2.5 w-full accent-indigo-600"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-slate-400">
                <span>1h</span>
                <span>6h</span>
                <span>12h</span>
              </div>
            </div>

            {/* Start Time */}
            <div>
              <label
                htmlFor="start-time"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Start time
              </label>
              <input
                id="start-time"
                type="time"
                value={config.startTime}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    startTime: e.target.value || '09:00',
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-white"
              />
            </div>

            {/* Session duration */}
            <div>
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Session length
              </span>
              <div className="mt-1.5 grid grid-cols-5 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0F172A]">
                {SESSION_LENGTHS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, sessionDuration: mins }))
                    }
                    className={`rounded-md py-1.5 font-mono text-xs font-medium tabular-nums transition-all ${
                      config.sessionDuration === mins
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-indigo-600 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            {/* Break duration */}
            <div>
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Break between sessions
              </span>
              <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0F172A]">
                {BREAK_LENGTHS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, breakDuration: mins }))
                    }
                    className={`rounded-md py-1.5 font-mono text-xs font-medium tabular-nums transition-all ${
                      config.breakDuration === mins
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-violet-600 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            {/* Long break interval */}
            <div>
              <label
                htmlFor="long-break-after"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Longer break every
              </label>
              <select
                id="long-break-after"
                value={config.longBreakAfter}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    longBreakAfter: Number(e.target.value),
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-white"
              >
                <option value={2}>2 study sessions</option>
                <option value={3}>3 study sessions</option>
                <option value={4}>4 study sessions</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleGenerateClick}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <RefreshCw className="h-4 w-4" />
              <span>{timetable ? 'Regenerate timetable' : 'Generate timetable'}</span>
            </button>
          </div>
        </section>

        {/* Weighted Time Allocation Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31]">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Recommended time share
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Weighted by difficulty, priority, and exam countdown
          </p>

          <div className="mt-4 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={allocationChartData}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
              >
                <XAxis
                  type="number"
                  hide
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={118}
                  tick={{
                    fill: theme === 'dark' ? '#CBD5E1' : '#334155',
                    fontSize: 11,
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
                  formatter={(val, _name, item) => [
                    `${formatMinutesToDuration(Number(val))} (${item.payload.share}%)`,
                    `${item.payload.difficulty} · ${item.payload.priority}`,
                  ]}
                  labelFormatter={(_label, payload) =>
                    payload?.[0]?.payload?.fullName || ''
                  }
                />
                <Bar dataKey="minutes" radius={[0, 6, 6, 0]} barSize={18}>
                  {allocationChartData.map((entry, idx) => (
                    <Cell key={`alloc-${idx}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Right column: Daily Timeline */}
      <div className="space-y-5 xl:col-span-8">
        {/* Timetable summary strip */}
        {timetable && timetable.slots.length > 0 && (
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31] sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total study</p>
              <p className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {formatMinutesToDuration(timetable.totalStudyMinutes)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total breaks</p>
              <p className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {formatMinutesToDuration(timetable.totalBreakMinutes)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Finishes at</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                {finishTime}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Sessions done</p>
              <p className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {completedCount}/{studySlots.length}
              </p>
            </div>
          </div>
        )}

        {/* Timeline list */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C31] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Daily study timeline
              </h2>
              {timetable && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Generated{' '}
                  {new Date(timetable.generatedAt).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}{' '}
                  · Check off sessions as you complete them
                </p>
              )}
            </div>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={onResetCompletedSlots}
                className="text-xs font-medium text-slate-500 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
              >
                Reset checks
              </button>
            )}
          </div>

          {!timetable || timetable.slots.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-14 text-center dark:border-slate-700">
              <Clock className="h-7 w-7 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Ready to build today’s schedule
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Adjust your available hours and break intervals, then generate a balanced plan.
              </p>
              <button
                type="button"
                onClick={handleGenerateClick}
                className="mt-4 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-medium text-white shadow-sm hover:from-indigo-500 hover:to-violet-500"
              >
                Generate timetable
              </button>
            </div>
          ) : (
            <ol className="mt-5 divide-y divide-slate-100 dark:divide-slate-800/80">
              {timetable.slots.map((slot) => {
                const isBreak = slot.type === 'break';

                return (
                  <li
                    key={slot.id}
                    className={`flex flex-col gap-3 py-4 transition-opacity sm:flex-row sm:items-center sm:justify-between ${
                      slot.completed && !isBreak ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-4 sm:items-center">
                      {/* Time column */}
                      <div className="w-[144px] shrink-0 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {formatTime12Hour(slot.startTime)}
                        </span>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-600">–</span>
                        <span>{formatTime12Hour(slot.endTime)}</span>
                      </div>

                      {/* Marker / Check */}
                      {isBreak ? (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          <Coffee className="h-4 w-4" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleSlotComplete(slot.id)}
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                            slot.completed
                              ? 'border-indigo-600 bg-gradient-to-br from-indigo-600 to-violet-600 text-white'
                              : 'border-slate-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-[#0F172A]'
                          }`}
                          aria-label={
                            slot.completed
                              ? `Mark ${slot.subjectName} session incomplete`
                              : `Mark ${slot.subjectName} session complete`
                          }
                        >
                          {slot.completed ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: slot.color || '#6366F1' }}
                            />
                          )}
                        </button>
                      )}

                      {/* Details */}
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            isBreak
                              ? 'text-slate-600 dark:text-slate-300'
                              : slot.completed
                                ? 'text-slate-500 line-through dark:text-slate-400'
                                : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {slot.subjectName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {isBreak ? (
                            slot.focusTip
                          ) : (
                            <>
                              <span>{slot.difficulty}</span>
                              <span className="mx-1.5">·</span>
                              <span>{slot.priority} priority</span>
                              {slot.focusTip && (
                                <>
                                  <span className="mx-1.5">·</span>
                                  <span>{slot.focusTip}</span>
                                </>
                              )}
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-end pl-[192px] sm:pl-0">
                      <span className="font-mono text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                        {slot.durationMinutes} min
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
