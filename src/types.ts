export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';
export type PriorityLevel = 'Low' | 'Medium' | 'High';
export type NavSection = 'dashboard' | 'subjects' | 'timetable' | 'tasks' | 'progress';
export type ThemeMode = 'light' | 'dark';

export interface Subject {
  id: string;
  name: string;
  examDate: string; // YYYY-MM-DD
  difficulty: DifficultyLevel;
  priority: PriorityLevel;
  color: string; // Hex accent for charts and markers
  notes?: string;
  createdAt: string;
}

export interface StudyTask {
  id: string;
  subjectId: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  estimatedMinutes: number;
  priority: PriorityLevel;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface TimetableSlot {
  id: string;
  type: 'study' | 'break';
  subjectId?: string;
  subjectName: string;
  startTime: string; // HH:MM (24h)
  endTime: string;   // HH:MM (24h)
  durationMinutes: number;
  color?: string;
  difficulty?: DifficultyLevel;
  priority?: PriorityLevel;
  focusTip?: string;
  completed?: boolean;
}

export interface TimetableConfig {
  dailyHours: number;
  startTime: string; // HH:MM
  sessionDuration: number; // minutes
  breakDuration: number; // minutes
  longBreakAfter: number; // number of study sessions before a longer break
}

export interface SavedTimetable {
  generatedAt: string;
  config: TimetableConfig;
  slots: TimetableSlot[];
  totalStudyMinutes: number;
  totalBreakMinutes: number;
  seed: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface SubjectProgress {
  subject: Subject;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  percentage: number;
  totalEstimatedMinutes: number;
  completedMinutes: number;
  daysUntilExam: number;
}
