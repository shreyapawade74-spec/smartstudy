import type { SavedTimetable, StudyTask, Subject, ThemeMode } from '../types';

export const STORAGE_KEYS = {
  initialized: 'studyflow_initialized_v1',
  subjects: 'studyflow_subjects_v1',
  tasks: 'studyflow_tasks_v1',
  timetable: 'studyflow_timetable_v1',
  theme: 'studyflow_theme_v1',
} as const;

export function readFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeToStorage<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Fallback to light
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAppData(): {
  isFirstVisit: boolean;
  subjects: Subject[];
  tasks: StudyTask[];
  timetable: SavedTimetable | null;
} {
  try {
    const initialized = window.localStorage.getItem(STORAGE_KEYS.initialized);
    if (!initialized) {
      return {
        isFirstVisit: true,
        subjects: [],
        tasks: [],
        timetable: null,
      };
    }
    return {
      isFirstVisit: false,
      subjects: readFromStorage<Subject[]>(STORAGE_KEYS.subjects, []),
      tasks: readFromStorage<StudyTask[]>(STORAGE_KEYS.tasks, []),
      timetable: readFromStorage<SavedTimetable | null>(STORAGE_KEYS.timetable, null),
    };
  } catch {
    return {
      isFirstVisit: true,
      subjects: [],
      tasks: [],
      timetable: null,
    };
  }
}
