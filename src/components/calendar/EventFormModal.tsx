import React, { useState, useEffect } from 'react';
import {
  X, Calendar as CalendarIcon, Clock, MapPin, Video, Users, Bell,
  Repeat, ShieldAlert, Search, Check, Sparkles, AlertTriangle
} from 'lucide-react';
import {
  CalendarAvailabilityUser,
  CalendarCategory,
  CalendarEventItem,
  CalendarMetaResponse,
  CalendarVisibility,
  RecurrenceEditScope,
  RecurrenceFrequency,
  User
} from '../../types';
import {
  CATEGORY_OPTIONS,
  COMMON_TIMEZONES,
  REMINDER_PRESETS,
  toLocalDateInputValue,
  toLocalDateTimeInputValue
} from './calendarHelpers';
import { toast } from '../../context/ToastContext';

interface EventFormModalProps {
  currentUser: User;
  meta: CalendarMetaResponse;
  calendarClient: any;
  initialDate?: string | null;
  editingEvent?: CalendarEventItem | null;
  themeAccent?: 'indigo' | 'red';
  onClose: () => void;
  onSaved: () => void;
}

const WEEKDAY_LABELS = [
  { day: 0, short: 'Sun' },
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' }
];

export const EventFormModal: React.FC<EventFormModalProps> = ({
  currentUser,
  meta,
  calendarClient,
  initialDate,
  editingEvent,
  themeAccent = 'indigo',
  onClose,
  onSaved
}) => {
  const isEditing = Boolean(editingEvent);
  const isRecurringEdit = Boolean(editingEvent?.recurrence?.enabled || editingEvent?.isRecurringInstance);
  const defaultTz = meta.settings?.defaultTimezone || 'Asia/Kolkata';

  const buildDefaultTimes = () => {
    if (editingEvent) {
      return {
        allDay: Boolean(editingEvent.allDay),
        startDt: toLocalDateTimeInputValue(editingEvent.startAt),
        endDt: toLocalDateTimeInputValue(editingEvent.endAt || editingEvent.startAt),
        startDateOnly: toLocalDateInputValue(editingEvent.startAt),
        endDateOnly: toLocalDateInputValue(editingEvent.endAt || editingEvent.startAt)
      };
    }
    const base = initialDate ? new Date(`${initialDate.slice(0, 10)}T10:00:00`) : new Date();
    if (!initialDate) {
      base.setMinutes(0, 0, 0);
      base.setHours(base.getHours() + 1);
    }
    const end = new Date(base.getTime() + 60 * 60 * 1000);
    return {
      allDay: false,
      startDt: toLocalDateTimeInputValue(base.toISOString()),
      endDt: toLocalDateTimeInputValue(end.toISOString()),
      startDateOnly: toLocalDateInputValue(base.toISOString()),
      endDateOnly: toLocalDateInputValue(end.toISOString())
    };
  };

  const defaults = buildDefaultTimes();

  const availableCategories = CATEGORY_OPTIONS.filter(c => {
    if (c.key === 'PROJECT_MILESTONE') return false;
    if (c.key === 'PERSONAL') return true;
    if (c.requiresOrg) return meta.capabilities.canCreateOrgEvent;
    if (c.requiresDept) return meta.capabilities.canCreateDeptEvent;
    return meta.capabilities.canScheduleMeetings;
  });

  const initialCategory: CalendarCategory = editingEvent
    ? editingEvent.category
    : (availableCategories.find(c => c.key === 'TEAM_MEETING')?.key || availableCategories[0]?.key || 'PERSONAL');

  const [title, setTitle] = useState(editingEvent?.title || '');
  const [category, setCategory] = useState<CalendarCategory>(initialCategory);
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>(
    (editingEvent?.priority as any) || 'MEDIUM'
  );
  const [visibilityScope, setVisibilityScope] = useState<CalendarVisibility>(
    editingEvent?.visibilityScope ||
    (initialCategory === 'PERSONAL' ? 'PRIVATE' : initialCategory === 'COMPANY_EVENT' ? 'ORGANIZATION' : 'INVITED')
  );
  const [allDay, setAllDay] = useState(defaults.allDay);
  const [startInput, setStartInput] = useState(defaults.allDay ? defaults.startDateOnly : defaults.startDt);
  const [endInput, setEndInput] = useState(defaults.allDay ? defaults.endDateOnly : defaults.endDt);
  const [timezone, setTimezone] = useState(editingEvent?.timezone || defaultTz);
  const [location, setLocation] = useState(editingEvent?.location || '');
  const [meetingUrl, setMeetingUrl] = useState(editingEvent?.meetingUrl || '');
  const [department, setDepartment] = useState(editingEvent?.department || currentUser.department || '');
  const [projectId, setProjectId] = useState<string>(editingEvent?.projectId ? String(editingEvent.projectId) : '');
  const [description, setDescription] = useState(editingEvent?.description || '');
  const [agenda, setAgenda] = useState(editingEvent?.agenda || '');

  const [attendeeIds, setAttendeeIds] = useState<number[]>(() => {
    if (editingEvent?.attendees) {
      return editingEvent.attendees
        .filter(a => Number(a.userId) !== Number(currentUser.id))
        .map(a => Number(a.userId));
    }
    return [];
  });
  const [attendeeSearch, setAttendeeSearch] = useState('');

  const [reminderOffsets, setReminderOffsets] = useState<number[]>(() => {
    if (editingEvent?.reminders && editingEvent.reminders.length > 0) {
      return editingEvent.reminders.map(r => Number(r.offsetMinutes));
    }
    return meta.settings?.defaultReminderMinutes || [15];
  });

  const [recurrenceFreq, setRecurrenceFreq] = useState<RecurrenceFrequency>(
    editingEvent?.recurrence?.enabled ? editingEvent.recurrence.frequency : 'NONE'
  );
  const [recurrenceInterval, setRecurrenceInterval] = useState<number>(
    editingEvent?.recurrence?.interval || 1
  );
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    editingEvent?.recurrence?.daysOfWeek || []
  );
  const [customUnit, setCustomUnit] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>(
    editingEvent?.recurrence?.customUnit || 'WEEKLY'
  );
  const [endType, setEndType] = useState<'NEVER' | 'ON_DATE' | 'AFTER_COUNT'>(
    editingEvent?.recurrence?.endType || 'AFTER_COUNT'
  );
  const [recurrenceEndDate, setRecurrenceEndDate] = useState(
    editingEvent?.recurrence?.endDate || ''
  );
  const [recurrenceCount, setRecurrenceCount] = useState<number>(
    editingEvent?.recurrence?.count || 10
  );

  const [editScope, setEditScope] = useState<RecurrenceEditScope>('THIS_ONLY');
  const [availabilityMap, setAvailabilityMap] = useState<Record<string, CalendarAvailabilityUser> | null>(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [saving, setSaving] = useState(false);

  const accentBtn = themeAccent === 'red'
    ? 'bg-red-600 hover:bg-red-700 text-white'
    : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const accentRing = themeAccent === 'red'
    ? 'focus:border-red-500 focus:ring-red-500'
    : 'focus:border-indigo-500 focus:ring-indigo-500';
  const accentChip = themeAccent === 'red'
    ? 'bg-red-600 text-white border-red-600'
    : 'bg-indigo-600 text-white border-indigo-600';

  useEffect(() => {
    if (category === 'PERSONAL') {
      setVisibilityScope('PRIVATE');
    } else if (['COMPANY_EVENT', 'ANNOUNCEMENT', 'HOLIDAY'].includes(category) && visibilityScope === 'PRIVATE') {
      setVisibilityScope('ORGANIZATION');
    } else if (category === 'DEPARTMENT_MEETING' && visibilityScope === 'PRIVATE') {
      setVisibilityScope('DEPARTMENT');
    } else if (visibilityScope === 'PRIVATE') {
      setVisibilityScope('INVITED');
    }
  }, [category]);

  const handleToggleAllDay = (checked: boolean) => {
    setAllDay(checked);
    if (checked) {
      setStartInput(startInput ? startInput.slice(0, 10) : defaults.startDateOnly);
      setEndInput(endInput ? endInput.slice(0, 10) : defaults.endDateOnly);
    } else {
      const sDate = (startInput || defaults.startDateOnly).slice(0, 10);
      const eDate = (endInput || sDate).slice(0, 10);
      setStartInput(`${sDate}T10:00`);
      setEndInput(`${eDate}T11:00`);
    }
  };

  const toggleAttendee = (uid: number) => {
    setAttendeeIds(prev => prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]);
  };

  const toggleReminder = (mins: number) => {
    setReminderOffsets(prev => prev.includes(mins) ? prev.filter(m => m !== mins) : [...prev, mins]);
  };

  const toggleWeekday = (wd: number) => {
    setDaysOfWeek(prev => prev.includes(wd) ? prev.filter(d => d !== wd) : [...prev, wd].sort());
  };

  const handleCheckAvailability = async () => {
    const ids = Array.from(new Set([currentUser.id, ...attendeeIds]));
    if (ids.length === 0) return;
    setCheckingAvail(true);
    try {
      const baseDay = (startInput || toLocalDateInputValue(new Date().toISOString())).slice(0, 10);
      const dayStart = new Date(`${baseDay}T00:00:00`).toISOString();
      const dayEnd = new Date(`${baseDay}T23:59:59`).toISOString();
      const res = await calendarClient.getCalendarAvailability({
        userIds: ids,
        start: dayStart,
        end: dayEnd
      });
      setAvailabilityMap(res.schedules || {});
    } catch (err: any) {
      toast.error(err.message || 'Could not inspect team availability', 'Availability Error');
    } finally {
      setCheckingAvail(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.warning('Event title is required.', 'Validation');
      return;
    }

    const startDate = allDay ? new Date(`${startInput.slice(0, 10)}T00:00:00.000Z`) : new Date(startInput);
    const endDate = allDay ? new Date(`${(endInput || startInput).slice(0, 10)}T23:59:59.000Z`) : new Date(endInput);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      toast.warning('Please enter valid start and end dates/times.', 'Invalid Dates');
      return;
    }
    if (endDate.getTime() < startDate.getTime()) {
      toast.warning('End time must be after start time.', 'Invalid Time Range');
      return;
    }

    const payload: any = {
      title: title.trim(),
      description: description.trim(),
      agenda: agenda.trim(),
      category,
      priority,
      visibilityScope: category === 'PERSONAL' ? 'PRIVATE' : visibilityScope,
      allDay,
      startAt: startDate.toISOString(),
      endAt: endDate.toISOString(),
      timezone,
      location: location.trim(),
      meetingUrl: meetingUrl.trim(),
      department: category === 'PERSONAL' ? '' : department.trim(),
      projectId: category === 'PERSONAL' || !projectId ? null : Number(projectId),
      attendeeIds: category === 'PERSONAL' ? [] : attendeeIds,
      reminders: reminderOffsets.map(offsetMinutes => ({ offsetMinutes })),
      recurrence: {
        enabled: recurrenceFreq !== 'NONE',
        frequency: recurrenceFreq,
        interval: Math.max(1, Number(recurrenceInterval) || 1),
        daysOfWeek,
        customUnit,
        endType: recurrenceFreq === 'NONE' ? 'NEVER' : endType,
        endDate: endType === 'ON_DATE' ? recurrenceEndDate : null,
        count: endType === 'AFTER_COUNT' ? recurrenceCount : null
      }
    };

    if (isEditing && editingEvent) {
      if (isRecurringEdit) {
        payload.editScope = editScope;
        payload.occurrenceDate = editingEvent.occurrenceDate || editingEvent.startAt.slice(0, 10);
      }
    }

    setSaving(true);
    try {
      if (isEditing && editingEvent) {
        const targetId = editingEvent.masterEventId || editingEvent.id;
        await calendarClient.updateCalendarEvent(targetId, payload);
        toast.success('Calendar event updated and synchronized.', 'Event Updated');
      } else {
        await calendarClient.createCalendarEvent(payload);
        toast.success('Event scheduled and invitations dispatched.', 'Event Created');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save calendar event', 'Calendar Error');
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = meta.users.filter(u =>
    Number(u.id) !== Number(currentUser.id) &&
    (`${u.fullName} ${u.department} ${u.email}`.toLowerCase().includes(attendeeSearch.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-xs">
      <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${themeAccent === 'red' ? 'bg-red-100 text-red-700' : 'bg-indigo-100 text-indigo-700'}`}>
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                {isEditing ? 'Edit / Reschedule Event' : 'Schedule New Event or Meeting'}
              </h2>
              <p className="text-xs text-gray-500">
                {isEditing ? 'Modify event schedule, invitations, reminders, or recurrence' : 'Create team meetings, reviews, announcements, or personal time blocks'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-200 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Recurring Edit Scope Notice */}
          {isEditing && isRecurringEdit && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                <Repeat className="w-4 h-4" />
                <span>Editing Recurring Event Series</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {([
                  { key: 'THIS_ONLY', label: 'Only this occurrence' },
                  { key: 'THIS_AND_FOLLOWING', label: 'This & following events' },
                  { key: 'ALL_SERIES', label: 'Entire recurring series' }
                ] as const).map(opt => (
                  <label
                    key={opt.key}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      editScope === opt.key ? 'bg-white border-amber-500 text-amber-900 shadow-2xs' : 'bg-amber-50/40 border-amber-200 text-amber-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="editScope"
                      checked={editScope === opt.key}
                      onChange={() => setEditScope(opt.key)}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g., Weekly Engineering Sprint Sync"
                className={`w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm text-gray-900 outline-none focus:ring-2 ${accentRing}`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Category *</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as CalendarCategory)}
                className={`w-full px-3 py-2 border border-gray-300 rounded-xl text-sm text-gray-900 bg-white outline-none focus:ring-2 ${accentRing}`}
              >
                {availableCategories.map(c => (
                  <option key={c.key} value={c.key}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Date, Time, All-Day & Timezone */}
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-gray-500" />
                Date &amp; Time Configuration
              </span>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={e => handleToggleAllDay(e.target.checked)}
                  className="rounded border-gray-300"
                />
                <span>All-day event</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">Start</label>
                <input
                  type={allDay ? 'date' : 'datetime-local'}
                  required
                  value={startInput}
                  onChange={e => setStartInput(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs text-gray-900 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">End</label>
                <input
                  type={allDay ? 'date' : 'datetime-local'}
                  required
                  value={endInput}
                  onChange={e => setEndInput(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs text-gray-900 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">Timezone</label>
                <select
                  value={timezone}
                  onChange={e => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs text-gray-900 bg-white"
                >
                  {COMMON_TIMEZONES.map(tz => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Priority, Visibility Scope, Department & Project */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white text-gray-900"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Visibility</label>
              <select
                value={category === 'PERSONAL' ? 'PRIVATE' : visibilityScope}
                disabled={category === 'PERSONAL'}
                onChange={e => setVisibilityScope(e.target.value as CalendarVisibility)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white text-gray-900 disabled:bg-gray-100"
              >
                {category === 'PERSONAL' ? (
                  <option value="PRIVATE">Private (Only Me)</option>
                ) : (
                  <>
                    <option value="INVITED">Organizer &amp; Invited Only</option>
                    {meta.capabilities.canCreateDeptEvent && <option value="DEPARTMENT">Department Shared</option>}
                    <option value="PROJECT">Project Team</option>
                    {meta.capabilities.canCreateOrgEvent && <option value="ORGANIZATION">Organization-Wide</option>}
                  </>
                )}
              </select>
            </div>
            {category !== 'PERSONAL' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Department</label>
                  <select
                    value={department}
                    onChange={e => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white text-gray-900"
                  >
                    <option value="">All / General</option>
                    {meta.departments.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Linked Project</label>
                  <select
                    value={projectId}
                    onChange={e => setProjectId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs bg-white text-gray-900"
                  >
                    <option value="">None</option>
                    {meta.projects.map(p => (
                      <option key={p.id} value={String(p.id)}>{p.code} – {p.name}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          {/* Location & Online Meeting URL */}
          {category !== 'PERSONAL' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-500" />
                  Location / Room
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  placeholder="Conference Room A / Lab"
                  className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-xs text-gray-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Video className="w-3.5 h-3.5 text-gray-500" />
                  Online Meeting URL
                </label>
                <input
                  type="url"
                  value={meetingUrl}
                  onChange={e => setMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/... or Jitsi / Teams link"
                  className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-xs text-gray-900"
                />
              </div>
            </div>
          )}

          {/* Description & Agenda */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Context and objectives..."
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-xs text-gray-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Agenda</label>
              <textarea
                rows={3}
                value={agenda}
                onChange={e => setAgenda(e.target.value)}
                placeholder="1. Status update&#10;2. Review items&#10;3. Action plan"
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-xs text-gray-900"
              />
            </div>
          </div>

          {/* Invite Employees & Team Availability */}
          {category !== 'PERSONAL' && (
            <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-gray-600" />
                  Invite Employees ({attendeeIds.length} selected)
                </span>
                <button
                  type="button"
                  onClick={handleCheckAvailability}
                  disabled={checkingAvail}
                  className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 hover:bg-gray-100 text-[11px] font-semibold text-gray-700 flex items-center gap-1 shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  {checkingAvail ? 'Checking...' : 'Check Availability'}
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={attendeeSearch}
                  onChange={e => setAttendeeSearch(e.target.value)}
                  placeholder="Search team members by name, department, or email..."
                  className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white text-gray-900"
                />
              </div>

              <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filteredUsers.map(u => {
                  const selected = attendeeIds.includes(Number(u.id));
                  return (
                    <button
                      type="button"
                      key={u.id}
                      onClick={() => toggleAttendee(Number(u.id))}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left text-xs transition-colors ${
                        selected
                          ? accentChip
                          : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{u.fullName}</div>
                        <div className={`text-[10px] truncate ${selected ? 'text-white/80' : 'text-gray-500'}`}>
                          {u.role} • {u.department || 'General'}
                        </div>
                      </div>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0 ml-1" />}
                    </button>
                  );
                })}
              </div>

              {availabilityMap && (
                <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-2">
                  <div className="text-[11px] font-bold text-gray-700">
                    Schedule Availability on {(startInput || '').slice(0, 10)} (Private titles masked)
                  </div>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {Object.values(availabilityMap).map(uAvail => (
                      <div key={uAvail.userId} className="text-[11px] flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-gray-800">{uAvail.fullName}:</span>
                        {uAvail.busySlots.length === 0 ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">Free all day</span>
                        ) : (
                          uAvail.busySlots.map((slot, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                              {new Date(slot.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}–{new Date(slot.endAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({slot.title})
                            </span>
                          ))
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* In-App Reminders */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-gray-500" />
              In-App &amp; Real-Time Reminders
            </label>
            <div className="flex flex-wrap gap-2">
              {REMINDER_PRESETS.map(r => {
                const active = reminderOffsets.includes(r.offsetMinutes);
                return (
                  <button
                    type="button"
                    key={r.offsetMinutes}
                    onClick={() => toggleReminder(r.offsetMinutes)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      active ? accentChip : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recurring Schedule Builder */}
          <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                <Repeat className="w-4 h-4 text-gray-600" />
                Recurrence Schedule
              </span>
              <select
                value={recurrenceFreq}
                onChange={e => setRecurrenceFreq(e.target.value as RecurrenceFrequency)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white text-gray-900 font-semibold"
              >
                <option value="NONE">Does not repeat</option>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
                <option value="CUSTOM">Custom Recurrence</option>
              </select>
            </div>

            {recurrenceFreq !== 'NONE' && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Repeat Every (Interval)</label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={recurrenceInterval}
                      onChange={e => setRecurrenceInterval(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                    />
                  </div>
                  {recurrenceFreq === 'CUSTOM' && (
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">Custom Unit</label>
                      <select
                        value={customUnit}
                        onChange={e => setCustomUnit(e.target.value as any)}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                      >
                        <option value="DAILY">Days</option>
                        <option value="WEEKLY">Weeks</option>
                        <option value="MONTHLY">Months</option>
                        <option value="YEARLY">Years</option>
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Ends</label>
                    <select
                      value={endType}
                      onChange={e => setEndType(e.target.value as any)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                    >
                      <option value="AFTER_COUNT">After N occurrences</option>
                      <option value="ON_DATE">On specific date</option>
                      <option value="NEVER">Never</option>
                    </select>
                  </div>
                  {endType === 'AFTER_COUNT' && (
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">Occurrences</label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={recurrenceCount}
                        onChange={e => setRecurrenceCount(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                      />
                    </div>
                  )}
                  {endType === 'ON_DATE' && (
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">End Date</label>
                      <input
                        type="date"
                        value={recurrenceEndDate}
                        onChange={e => setRecurrenceEndDate(e.target.value)}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                      />
                    </div>
                  )}
                </div>

                {(recurrenceFreq === 'WEEKLY' || (recurrenceFreq === 'CUSTOM' && customUnit === 'WEEKLY')) && (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Repeat On Days</label>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAY_LABELS.map(w => {
                        const active = daysOfWeek.includes(w.day);
                        return (
                          <button
                            type="button"
                            key={w.day}
                            onClick={() => toggleWeekday(w.day)}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                              active ? accentChip : 'bg-white border-gray-300 text-gray-700'
                            }`}
                          >
                            {w.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {!meta.capabilities.canScheduleMeetings && category === 'PERSONAL' && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0" />
              <span>Team meeting scheduling is currently restricted by organization scheduling settings. Personal events remain private to you.</span>
            </div>
          )}
        </form>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-xs font-bold text-gray-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className={`px-5 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors disabled:opacity-60 ${accentBtn}`}
          >
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Schedule Event'}
          </button>
        </div>
      </div>
    </div>
  );
};
