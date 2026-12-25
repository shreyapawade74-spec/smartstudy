import type {
  DifficultyLevel,
  PriorityLevel,
  SavedTimetable,
  Subject,
  TimetableConfig,
  TimetableSlot,
} from '../types';
import { getDaysUntil, minutesToTime24, time24ToMinutes } from './date';

export const SUBJECT_COLORS = [
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
  '#3B82F6', // Blue
  '#0EA5E9', // Sky
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F59E0B', // Amber
  '#10B981', // Emerald
];

const DIFFICULTY_WEIGHT: Record<DifficultyLevel, number> = {
  Easy: 1.0,
  Medium: 1.6,
  Hard: 2.3,
};

const PRIORITY_WEIGHT: Record<PriorityLevel, number> = {
  Low: 1.0,
  Medium: 1.5,
  High: 2.2,
};

const FOCUS_TIPS = [
  'Active recall & practice problems',
  'Summarize core concepts without notes',
  'Solve timed past exam questions',
  'Review flashcards & tricky formulas',
  'Draw mind-maps connecting key chapters',
  'Teach the topic aloud to verify clarity',
];

function getUrgencyWeight(daysUntil: number): number {
  if (daysUntil < 0) return 0.55;
  if (daysUntil === 0) return 2.8;
  if (daysUntil <= 3) return 2.5;
  if (daysUntil <= 7) return 2.0;
  if (daysUntil <= 14) return 1.5;
  if (daysUntil <= 30) return 1.2;
  return 1.0;
}

export function calculateSubjectWeight(subject: Subject): number {
  const days = getDaysUntil(subject.examDate);
  const diff = DIFFICULTY_WEIGHT[subject.difficulty];
  const prio = PRIORITY_WEIGHT[subject.priority];
  const urgency = getUrgencyWeight(days);
  return Number((diff * prio * urgency).toFixed(2));
}

export interface AllocationSummary {
  subjectId: string;
  subjectName: string;
  color: string;
  difficulty: DifficultyLevel;
  priority: PriorityLevel;
  weight: number;
  minutes: number;
  sharePercent: number;
}

export function calculateAllocations(
  subjects: Subject[],
  totalStudyMinutes: number
): AllocationSummary[] {
  if (subjects.length === 0 || totalStudyMinutes <= 0) return [];

  const weighted = subjects.map((subject) => ({
    subject,
    weight: calculateSubjectWeight(subject),
  }));

  const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);

  return weighted
    .map((item) => {
      const share = totalWeight > 0 ? item.weight / totalWeight : 1 / subjects.length;
      return {
        subjectId: item.subject.id,
        subjectName: item.subject.name,
        color: item.subject.color,
        difficulty: item.subject.difficulty,
        priority: item.subject.priority,
        weight: item.weight,
        minutes: Math.max(15, Math.round((share * totalStudyMinutes) / 5) * 5),
        sharePercent: Math.round(share * 100),
      };
    })
    .sort((a, b) => b.weight - a.weight);
}

// Deterministic seeded pseudo-random helper so Regenerate creates noticeable variety
function createSeededRandom(seed: number) {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export const DEFAULT_TIMETABLE_CONFIG: TimetableConfig = {
  dailyHours: 5,
  startTime: '09:00',
  sessionDuration: 50,
  breakDuration: 10,
  longBreakAfter: 3,
};

export function generateTimetable(
  subjects: Subject[],
  config: TimetableConfig,
  seed: number = Date.now()
): SavedTimetable {
  const totalTargetMinutes = Math.max(30, Math.round(config.dailyHours * 60));

  if (subjects.length === 0) {
    return {
      generatedAt: new Date().toISOString(),
      config,
      slots: [],
      totalStudyMinutes: 0,
      totalBreakMinutes: 0,
      seed,
    };
  }

  const rand = createSeededRandom(seed);
  const weighted = subjects.map((subject) => ({
    subject,
    weight: calculateSubjectWeight(subject),
  }));
  const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);

  // Build initial session blocks proportional to weight
  const sessionLen = Math.max(20, Math.min(120, config.sessionDuration));
  const rawCount = Math.max(1, Math.round(totalTargetMinutes / sessionLen));

  // Distribute session counts using largest remainder method
  const exactShares = weighted.map((item) => ({
    subject: item.subject,
    weight: item.weight,
    exact: (item.weight / totalWeight) * rawCount,
  }));

  const countMap = new Map<string, number>();
  let assigned = 0;

  for (const item of exactShares) {
    const base = Math.floor(item.exact);
    countMap.set(item.subject.id, base);
    assigned += base;
  }

  // Ensure highest-priority/most-urgent subjects get remainder sessions
  const remainders = exactShares
    .map((item) => ({
      id: item.subject.id,
      rem: item.exact - Math.floor(item.exact),
      weight: item.weight,
    }))
    .sort((a, b) => b.rem - a.rem || b.weight - a.weight);

  let idx = 0;
  while (assigned < rawCount) {
    const target = remainders[idx % remainders.length];
    countMap.set(target.id, (countMap.get(target.id) || 0) + 1);
    assigned += 1;
    idx += 1;
  }

  // Ensure at least top subjects appear if rawCount >= subjects.length
  if (rawCount >= subjects.length) {
    for (const s of subjects) {
      if ((countMap.get(s.id) || 0) === 0) {
        // Borrow 1 session from the subject with the most sessions
        let donorId = '';
        let maxCount = 0;
        for (const [id, cnt] of countMap.entries()) {
          if (cnt > maxCount) {
            maxCount = cnt;
            donorId = id;
          }
        }
        if (donorId && maxCount > 1) {
          countMap.set(donorId, maxCount - 1);
          countMap.set(s.id, 1);
        }
      }
    }
  }

  // Assemble ordered study queue avoiding repeating the same subject back-to-back
  const remaining = new Map(countMap);
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const orderedSubjects: Subject[] = [];
  let lastSubjectId = '';

  for (let i = 0; i < rawCount; i++) {
    const candidates = Array.from(remaining.entries()).filter(([, cnt]) => cnt > 0);
    if (candidates.length === 0) break;

    const nonRepeating = candidates.filter(([id]) => id !== lastSubjectId);
    const pool = nonRepeating.length > 0 ? nonRepeating : candidates;

    // Sort by remaining count + slight seeded jitter for fresh regenerations
    pool.sort((a, b) => {
      const scoreA = a[1] + (rand() - 0.5) * 1.15;
      const scoreB = b[1] + (rand() - 0.5) * 1.15;
      return scoreB - scoreA;
    });

    const chosenId = pool[0][0];
    const chosenSubject = subjectById.get(chosenId);
    if (chosenSubject) {
      orderedSubjects.push(chosenSubject);
      remaining.set(chosenId, (remaining.get(chosenId) || 1) - 1);
      lastSubjectId = chosenId;
    }
  }

  // Assign concrete clock times + breaks
  const slots: TimetableSlot[] = [];
  let cursor = time24ToMinutes(config.startTime);
  let totalStudyMinutes = 0;
  let totalBreakMinutes = 0;

  orderedSubjects.forEach((subject, i) => {
    const isLast = i === orderedSubjects.length - 1;
    // Adjust final session so total study minutes matches user target neatly
    let blockDuration = sessionLen;
    if (isLast) {
      const left = totalTargetMinutes - totalStudyMinutes;
      if (left >= 20 && Math.abs(left - sessionLen) <= 25) {
        blockDuration = Math.round(left / 5) * 5;
      }
    }

    const startTime = minutesToTime24(cursor);
    const endTime = minutesToTime24(cursor + blockDuration);
    const tipIndex = Math.floor(rand() * FOCUS_TIPS.length);

    slots.push({
      id: `slot-study-${seed}-${i}`,
      type: 'study',
      subjectId: subject.id,
      subjectName: subject.name,
      startTime,
      endTime,
      durationMinutes: blockDuration,
      color: subject.color,
      difficulty: subject.difficulty,
      priority: subject.priority,
      focusTip: FOCUS_TIPS[tipIndex],
      completed: false,
    });

    cursor += blockDuration;
    totalStudyMinutes += blockDuration;

    if (!isLast && config.breakDuration > 0) {
      const isLongBreak = (i + 1) % config.longBreakAfter === 0;
      const breakLen = isLongBreak ? Math.min(45, config.breakDuration * 2) : config.breakDuration;
      const breakStart = minutesToTime24(cursor);
      const breakEnd = minutesToTime24(cursor + breakLen);

      slots.push({
        id: `slot-break-${seed}-${i}`,
        type: 'break',
        subjectName: isLongBreak ? 'Long Break & Recharge' : 'Short Break',
        startTime: breakStart,
        endTime: breakEnd,
        durationMinutes: breakLen,
        focusTip: isLongBreak
          ? 'Step away from screens, hydrate, or grab a light snack'
          : 'Stretch your shoulders, rest your eyes, and drink water',
        completed: false,
      });

      cursor += breakLen;
      totalBreakMinutes += breakLen;
    }
  });

  return {
    generatedAt: new Date().toISOString(),
    config,
    slots,
    totalStudyMinutes,
    totalBreakMinutes,
    seed,
  };
}
