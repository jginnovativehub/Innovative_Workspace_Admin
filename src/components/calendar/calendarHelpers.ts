import { CalendarCategory, RsvpStatus } from '../../types';

export const CATEGORY_OPTIONS: Array<{
  key: CalendarCategory;
  label: string;
  color: string;
  pillBg: string;
  pillText: string;
  border: string;
  requiresOrg?: boolean;
  requiresDept?: boolean;
}> = [
  { key: 'TEAM_MEETING', label: 'Team Meeting', color: '#4f46e5', pillBg: 'bg-indigo-50', pillText: 'text-indigo-700', border: 'border-indigo-200' },
  { key: 'DEPARTMENT_MEETING', label: 'Department Meeting', color: '#0891b2', pillBg: 'bg-cyan-50', pillText: 'text-cyan-700', border: 'border-cyan-200', requiresDept: true },
  { key: 'COMPANY_EVENT', label: 'Company Event', color: '#059669', pillBg: 'bg-emerald-50', pillText: 'text-emerald-700', border: 'border-emerald-200', requiresOrg: true },
  { key: 'TRAINING', label: 'Training Session', color: '#7c3aed', pillBg: 'bg-violet-50', pillText: 'text-violet-700', border: 'border-violet-200' },
  { key: 'WORKSHOP', label: 'Workshop', color: '#d97706', pillBg: 'bg-amber-50', pillText: 'text-amber-700', border: 'border-amber-200' },
  { key: 'HOLIDAY', label: 'Holiday', color: '#e11d48', pillBg: 'bg-rose-50', pillText: 'text-rose-700', border: 'border-rose-200', requiresOrg: true },
  { key: 'PERSONAL', label: 'Personal Event', color: '#475569', pillBg: 'bg-slate-100', pillText: 'text-slate-700', border: 'border-slate-300' },
  { key: 'PROJECT_REVIEW', label: 'Project Review', color: '#ea580c', pillBg: 'bg-orange-50', pillText: 'text-orange-700', border: 'border-orange-200' },
  { key: 'ANNOUNCEMENT', label: 'Important Announcement', color: '#c026d3', pillBg: 'bg-fuchsia-50', pillText: 'text-fuchsia-700', border: 'border-fuchsia-200', requiresOrg: true },
  { key: 'PROJECT_MILESTONE', label: 'Project Milestone', color: '#2563eb', pillBg: 'bg-blue-50', pillText: 'text-blue-700', border: 'border-blue-200' }
];

export const REMINDER_PRESETS: Array<{ label: string; offsetMinutes: number }> = [
  { label: 'At time of event', offsetMinutes: 0 },
  { label: '5 minutes before', offsetMinutes: 5 },
  { label: '15 minutes before', offsetMinutes: 15 },
  { label: '30 minutes before', offsetMinutes: 30 },
  { label: '1 hour before', offsetMinutes: 60 },
  { label: '1 day before', offsetMinutes: 1440 }
];

export const COMMON_TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
  'Asia/Dubai',
  'Asia/Tokyo',
  'Australia/Sydney'
];

export const PRIORITY_BADGES: Record<string, string> = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-blue-50 text-blue-700 border-blue-200',
  HIGH: 'bg-amber-50 text-amber-700 border-amber-200',
  CRITICAL: 'bg-red-50 text-red-700 border-red-200'
};

export const RSVP_BADGES: Record<RsvpStatus, { label: string; classes: string }> = {
  PENDING: { label: 'Pending', classes: 'bg-amber-50 text-amber-700 border-amber-200' },
  ACCEPTED: { label: 'Accepted', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DECLINED: { label: 'Declined', classes: 'bg-rose-50 text-rose-700 border-rose-200' },
  TENTATIVE: { label: 'Tentative', classes: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
};

export function toLocalDateTimeInputValue(isoString: string): string {
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toLocalDateInputValue(isoString: string): string {
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatEventTimeRange(startAt: string, endAt: string, allDay: boolean, timezone?: string): string {
  if (!startAt) return '';
  const s = new Date(startAt);
  const e = new Date(endAt || startAt);
  if (isNaN(s.getTime())) return startAt;

  if (allDay) {
    return `${s.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} (All day)`;
  }

  const opts: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...(timezone ? { timeZone: timezone } : {})
  };
  const endOpts: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    ...(timezone ? { timeZone: timezone } : {})
  };

  const sameDay = s.toDateString() === e.toDateString();
  if (sameDay) {
    return `${s.toLocaleString(undefined, opts)} – ${e.toLocaleTimeString(undefined, endOpts)}${timezone ? ` (${timezone})` : ''}`;
  }
  return `${s.toLocaleString(undefined, opts)} – ${e.toLocaleString(undefined, opts)}${timezone ? ` (${timezone})` : ''}`;
}
