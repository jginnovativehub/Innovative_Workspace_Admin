import React, { useState, useEffect, useRef, useCallback } from 'react';
import FullCalendar, { CalendarRef } from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import timeGridPlugin from '@fullcalendar/react/timegrid';
import listPlugin from '@fullcalendar/react/list';
import interactionPlugin from '@fullcalendar/react/interaction';
import classicTheme from '@fullcalendar/react/themes/classic';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';
import {
  Calendar as CalendarIcon, Plus, ChevronLeft, ChevronRight, Search,
  Filter, Bell, Check, Clock, AlertTriangle, FolderKanban, Settings,
  RefreshCw, Users, CheckCircle2, XCircle, HelpCircle, Sparkles, Lock,
  SlidersHorizontal
} from 'lucide-react';
import {
  CalendarAvailabilityUser,
  CalendarCategory,
  CalendarEventItem,
  CalendarMetaResponse,
  CalendarNotificationItem,
  RsvpStatus,
  User
} from '../../types';
import { CATEGORY_OPTIONS } from './calendarHelpers';
import { EventFormModal } from './EventFormModal';
import { EventDetailsModal } from './EventDetailsModal';
import { CalendarSettingsModal } from './CalendarSettingsModal';
import { toast } from '../../context/ToastContext';

interface CalendarDashboardProps {
  currentUser: User;
  calendarClient: any;
  themeAccent?: 'indigo' | 'red';
  onNavigateToMilestone?: (projectId: number, milestoneId: number) => void;
  onBackToDashboard?: () => void;
}

type FullCalendarViewType = 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay' | 'listWeek';
type RightPanelTab = 'UPCOMING' | 'INVITES' | 'NOTIFICATIONS' | 'AVAILABILITY';

export const CalendarDashboard: React.FC<CalendarDashboardProps> = ({
  currentUser,
  calendarClient,
  themeAccent = 'indigo',
  onNavigateToMilestone
}) => {
  const calendarRef = useRef<CalendarRef | null>(null);

  const [meta, setMeta] = useState<CalendarMetaResponse | null>(null);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [upcoming, setUpcoming] = useState<CalendarEventItem[]>([]);
  const [pendingInvites, setPendingInvites] = useState<CalendarEventItem[]>([]);
  const [overdueMilestones, setOverdueMilestones] = useState<CalendarEventItem[]>([]);
  const [calNotifications, setCalNotifications] = useState<CalendarNotificationItem[]>([]);
  const [calUnreadCount, setCalUnreadCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Navigation & View State
  const [currentView, setCurrentView] = useState<FullCalendarViewType>('dayGridMonth');
  const [calendarTitle, setCalendarTitle] = useState<string>('Calendar & Schedule');
  const [visibleRange, setVisibleRange] = useState<{ start: string; end: string }>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 2, 0);
    return { start: start.toISOString(), end: end.toISOString() };
  });

  // Search & Filters State
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewScope, setViewScope] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('');
  const [projectFilter, setProjectFilter] = useState<string>('');
  const [organizerFilter, setOrganizerFilter] = useState<string>('');
  const [includeMilestones, setIncludeMilestones] = useState(true);
  const [includeHolidays, setIncludeHolidays] = useState(true);

  // Side Panel State
  const [rightTab, setRightTab] = useState<RightPanelTab>('UPCOMING');
  const [selectedAvailUsers, setSelectedAvailUsers] = useState<number[]>([]);
  const [availabilitySchedules, setAvailabilitySchedules] = useState<Record<string, CalendarAvailabilityUser>>({});
  const [loadingAvail, setLoadingAvail] = useState(false);

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formInitialDate, setFormInitialDate] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEventItem | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventItem | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const isRed = themeAccent === 'red';
  const primaryBtn = isRed
    ? 'bg-red-600 hover:bg-red-700 text-white'
    : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const activePill = isRed
    ? 'bg-red-600 text-white border-red-600 shadow-2xs'
    : 'bg-indigo-600 text-white border-indigo-600 shadow-2xs';
  const focusRing = isRed
    ? 'focus:border-red-500 focus:ring-red-500'
    : 'focus:border-indigo-500 focus:ring-indigo-500';

  const loadMeta = useCallback(async () => {
    try {
      const m = await calendarClient.getCalendarMeta();
      setMeta(m);
    } catch (err: any) {
      console.error('Calendar meta error:', err);
    }
  }, [calendarClient]);

  const loadCalendarData = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshing(true);
    setErrorMsg(null);
    try {
      const [evRes, upRes, notifRes] = await Promise.all([
        calendarClient.getCalendarEvents({
          start: visibleRange.start,
          end: visibleRange.end,
          category: categoryFilter || undefined,
          department: departmentFilter || undefined,
          projectId: projectFilter || undefined,
          organizerId: organizerFilter || undefined,
          search: searchQuery || undefined,
          viewScope,
          includeMilestones,
          includeHolidays
        }),
        calendarClient.getUpcomingCalendarEvents(14, 25),
        calendarClient.getCalendarNotifications()
      ]);
      setEvents(evRes.events || []);
      setUpcoming(upRes.upcoming || []);
      setPendingInvites(upRes.pendingInvitations || []);
      setOverdueMilestones(upRes.overdueMilestones || []);
      setCalNotifications(notifRes.notifications || []);
      setCalUnreadCount(notifRes.unreadCount || 0);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load calendar data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    calendarClient,
    visibleRange,
    categoryFilter,
    departmentFilter,
    projectFilter,
    organizerFilter,
    searchQuery,
    viewScope,
    includeMilestones,
    includeHolidays
  ]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadCalendarData();
  }, [loadCalendarData]);

  // Listen to SSE real-time sync updates from notifications/calendar stream
  useEffect(() => {
    const handler = () => {
      loadCalendarData(true);
    };
    window.addEventListener('jg-calendar-sync', handler);
    return () => window.removeEventListener('jg-calendar-sync', handler);
  }, [loadCalendarData]);

  // Fetch team availability when Availability tab or selection changes
  const fetchAvailability = useCallback(async (userIds: number[]) => {
    if (userIds.length === 0) {
      setAvailabilitySchedules({});
      return;
    }
    setLoadingAvail(true);
    try {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0).toISOString();
      const end = new Date(now.getTime() + 7 * 86400000).toISOString();
      const res = await calendarClient.getCalendarAvailability({ userIds, start, end });
      setAvailabilitySchedules(res.schedules || {});
    } catch {
      // silent
    } finally {
      setLoadingAvail(false);
    }
  }, [calendarClient]);

  useEffect(() => {
    if (rightTab === 'AVAILABILITY') {
      const targetIds = selectedAvailUsers.length > 0 ? selectedAvailUsers : [currentUser.id];
      fetchAvailability(targetIds);
    }
  }, [rightTab, selectedAvailUsers, currentUser.id, fetchAvailability]);

  // FullCalendar Navigation Controllers
  const handleChangeView = (view: FullCalendarViewType) => {
    setCurrentView(view);
    const calApi = calendarRef.current?.getApi();
    if (calApi) calApi.changeView(view);
  };

  const handleNav = (action: 'today' | 'prev' | 'next') => {
    const calApi = calendarRef.current?.getApi();
    if (!calApi) return;
    if (action === 'today') calApi.today();
    else if (action === 'prev') calApi.prev();
    else calApi.next();
  };

  const handleQuickRsvp = async (eventId: number | string, status: RsvpStatus) => {
    try {
      await calendarClient.rsvpCalendarEvent(eventId, status);
      toast.success(`Invitation marked ${status}.`, 'RSVP Updated');
      loadCalendarData(true);
    } catch (err: any) {
      toast.error(err.message || 'RSVP failed', 'Error');
    }
  };

  const handleMarkNotifRead = async (id: number | string) => {
    try {
      await calendarClient.markCalendarNotificationRead(id);
      setCalNotifications(prev => prev.map(n => String(n.id) === String(id) ? { ...n, readAt: new Date().toISOString() } : n));
      setCalUnreadCount(c => Math.max(0, c - 1));
    } catch {
      // silent
    }
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      await calendarClient.markAllCalendarNotificationsRead();
      const nowIso = new Date().toISOString();
      setCalNotifications(prev => prev.map(n => ({ ...n, readAt: n.readAt || nowIso })));
      setCalUnreadCount(0);
    } catch {
      // silent
    }
  };

  const openCreateModal = (dateStr: string | null = null) => {
    setEditingEvent(null);
    setFormInitialDate(dateStr);
    setIsFormModalOpen(true);
  };

  const handleEventDropOrResize = async (info: any) => {
    const ev: CalendarEventItem = info.event.extendedProps?.rawEvent;
    if (!ev || ev.readOnlyInCalendar || !ev.permissions?.canEdit) {
      info.revert();
      return;
    }

    if (ev.recurrence?.enabled) {
      // Open Edit modal with updated timestamps so user chooses occurrence scope explicitly
      info.revert();
      setEditingEvent({
        ...ev,
        startAt: info.event.start ? info.event.start.toISOString() : ev.startAt,
        endAt: info.event.end ? info.event.end.toISOString() : ev.endAt
      });
      setIsFormModalOpen(true);
      toast.info('Choose whether to move only this occurrence or the recurring series.', 'Recurring Event Move');
      return;
    }

    try {
      const newStart = info.event.start ? info.event.start.toISOString() : ev.startAt;
      const newEnd = info.event.end
        ? info.event.end.toISOString()
        : new Date((info.event.start?.getTime() || Date.now()) + 3600000).toISOString();
      await calendarClient.updateCalendarEvent(ev.masterEventId || ev.id, {
        startAt: newStart,
        endAt: newEnd
      });
      toast.success(`Rescheduled "${ev.title}".`, 'Calendar Updated');
      loadCalendarData(true);
    } catch (err: any) {
      info.revert();
      toast.error(err.message || 'Could not reschedule event', 'Permission / Validation Error');
    }
  };

  const fcEvents = events.map(ev => ({
    id: ev.occurrenceId || String(ev.id),
    title: ev.status === 'CANCELLED' ? `[Cancelled] ${ev.title}` : ev.title,
    start: ev.startAt,
    end: ev.endAt,
    allDay: Boolean(ev.allDay),
    backgroundColor: ev.status === 'CANCELLED' ? '#94a3b8' : (ev.color || '#4f46e5'),
    borderColor: ev.status === 'CANCELLED' ? '#64748b' : (ev.color || '#4f46e5'),
    textColor: '#ffffff',
    editable: Boolean(ev.permissions?.canEdit && !ev.readOnlyInCalendar && ev.status !== 'CANCELLED'),
    extendedProps: {
      rawEvent: ev
    }
  }));

  const clearAllFilters = () => {
    setSearchQuery('');
    setViewScope('ALL');
    setCategoryFilter('');
    setDepartmentFilter('');
    setProjectFilter('');
    setOrganizerFilter('');
    setIncludeMilestones(true);
    setIncludeHolidays(true);
  };

  const hasActiveFilters = Boolean(
    searchQuery || viewScope !== 'ALL' || categoryFilter || departmentFilter || projectFilter || organizerFilter || !includeMilestones || !includeHolidays
  );

  return (
    <div className="space-y-5">
      {/* Top Calendar Header & Action Bar */}
      <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              isRed ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-indigo-50 text-indigo-600 border border-indigo-200'
            }`}>
              <CalendarIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight">
                  Calendar &amp; Schedule
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-700 border border-gray-200">
                  {calendarTitle}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Unified team meetings, shared schedules, company holidays, and live project milestone deadlines
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Notification Indicator Pill */}
            <button
              type="button"
              onClick={() => setRightTab('NOTIFICATIONS')}
              className="relative px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-700 flex items-center gap-1.5 transition-colors"
              title="View Calendar Reminders & Notification History"
            >
              <Bell className={`w-4 h-4 ${calUnreadCount > 0 ? 'text-amber-600 animate-pulse' : 'text-gray-500'}`} />
              <span className="hidden sm:inline">Reminders</span>
              {calUnreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[10px] font-bold">
                  {calUnreadCount}
                </span>
              )}
            </button>

            {/* Governance Settings for Admin/CEO/COO */}
            {meta?.capabilities.canManageSettings && (
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-700 flex items-center gap-1.5 transition-colors"
                title="Scheduling Permissions & Reminder Governance"
              >
                <Settings className="w-4 h-4 text-gray-600" />
                <span className="hidden md:inline">Permissions</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => loadCalendarData()}
              disabled={refreshing}
              className="p-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 transition-colors"
              title="Refresh Calendar"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => openCreateModal(null)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors ${primaryBtn}`}
            >
              <Plus className="w-4 h-4" />
              <span>Create Event</span>
            </button>
          </div>
        </div>

        {/* Navigation Controls + View Switcher + Search */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-3 border-t border-gray-100">
          {/* Today, Prev, Next & Current Period Title */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleNav('today')}
              className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-800 shadow-2xs"
            >
              Today
            </button>
            <div className="inline-flex rounded-lg border border-gray-300 bg-white overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={() => handleNav('prev')}
                className="p-1.5 hover:bg-gray-100 text-gray-700 border-r border-gray-200"
                title="Previous"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNav('next')}
                className="p-1.5 hover:bg-gray-100 text-gray-700"
                title="Next"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-gray-900 ml-1">{calendarTitle}</h2>
          </div>

          {/* Search & Filter Toggle & Month/Week/Day/Agenda Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search events, milestones..."
                className={`w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-xl text-xs bg-white text-gray-900 outline-none focus:ring-2 ${focusRing}`}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                showFilters || hasActiveFilters
                  ? activePill
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>

            <div className="inline-flex rounded-xl border border-gray-200 bg-gray-100 p-0.5">
              {([
                { key: 'dayGridMonth', label: 'Month' },
                { key: 'timeGridWeek', label: 'Week' },
                { key: 'timeGridDay', label: 'Day' },
                { key: 'listWeek', label: 'Agenda' }
              ] as const).map(v => (
                <button
                  type="button"
                  key={v.key}
                  onClick={() => handleChangeView(v.key)}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    currentView === v.key
                      ? 'bg-white text-gray-900 shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quick View Scope Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {([
            { key: 'ALL', label: 'All Shared & Team' },
            { key: 'MY_EVENTS', label: 'My Schedule' },
            { key: 'MY_INVITES', label: `Invited (${pendingInvites.length})` },
            { key: 'ORGANIZATION', label: 'Organization' },
            { key: 'DEPARTMENT', label: 'My Department' },
            { key: 'PERSONAL', label: 'Personal Private' }
          ]).map(sc => (
            <button
              type="button"
              key={sc.key}
              onClick={() => setViewScope(sc.key)}
              className={`px-3 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap transition-colors ${
                viewScope === sc.key
                  ? activePill
                  : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        {/* Collapsible Detailed Filter Panel */}
        {showFilters && (
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">Category</label>
                <select
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="">All Categories</option>
                  {CATEGORY_OPTIONS.map(c => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">Department</label>
                <select
                  value={departmentFilter}
                  onChange={e => setDepartmentFilter(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="">All Departments</option>
                  {(meta?.departments || []).map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">Project</label>
                <select
                  value={projectFilter}
                  onChange={e => setProjectFilter(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="">All Projects</option>
                  {(meta?.projects || []).map(p => (
                    <option key={p.id} value={String(p.id)}>{p.code} – {p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">Organizer / Owner</label>
                <select
                  value={organizerFilter}
                  onChange={e => setOrganizerFilter(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="">Anyone</option>
                  {(meta?.users || []).map(u => (
                    <option key={u.id} value={String(u.id)}>{u.fullName}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 font-semibold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeMilestones}
                    onChange={e => setIncludeMilestones(e.target.checked)}
                    className="rounded"
                  />
                  <span>Show Synced Project Milestones</span>
                </label>
                <label className="inline-flex items-center gap-2 font-semibold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeHolidays}
                    onChange={e => setIncludeHolidays(e.target.checked)}
                    className="rounded"
                  />
                  <span>Show Company Holidays</span>
                </label>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-bold text-red-600 hover:underline"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => loadCalendarData()} className="font-bold underline">
            Retry
          </button>
        </div>
      )}

      {/* Main Split Grid: Calendar Canvas + Right Sidebar Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left/Main FullCalendar Grid */}
        <div className="xl:col-span-8 2xl:col-span-9 bg-white border border-gray-200 rounded-2xl p-3 sm:p-4 shadow-xs space-y-3">
          {/* Category Color Legend */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-gray-600 pb-2 border-b border-gray-100">
            {CATEGORY_OPTIONS.filter(c => !categoryFilter || c.key === categoryFilter).map(c => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategoryFilter(categoryFilter === c.key ? '' : c.key)}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md transition-colors ${
                  categoryFilter === c.key ? 'bg-gray-100 font-bold text-gray-900' : 'hover:bg-gray-50'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                <span>{c.label}</span>
              </button>
            ))}
          </div>

          {loading ? (
            <div className="h-[520px] flex flex-col items-center justify-center text-gray-400 space-y-2">
              <div className={`w-8 h-8 border-2 border-t-transparent rounded-full animate-spin ${isRed ? 'border-red-600' : 'border-indigo-600'}`} />
              <span className="text-xs font-semibold">Synchronizing organization calendar &amp; milestones...</span>
            </div>
          ) : (
            <div className="jg-calendar-wrapper">
              <FullCalendar
                ref={calendarRef}
                plugins={[classicTheme, dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
                initialView={currentView}
                headerToolbar={false}
                events={fcEvents}
                height="auto"
                contentHeight="auto"
                dayMaxEvents={3}
                nowIndicator={true}
                editable={true}
                selectable={true}
                eventDisplay="block"
                datesSet={(arg) => {
                  setCalendarTitle(arg.view.title);
                  const startIso = arg.start.toISOString();
                  const endIso = arg.end.toISOString();
                  setVisibleRange(prev =>
                    prev.start === startIso && prev.end === endIso ? prev : { start: startIso, end: endIso }
                  );
                }}
                dateClick={(arg) => {
                  openCreateModal(arg.dateStr);
                }}
                eventClick={(arg) => {
                  const raw = arg.event.extendedProps?.rawEvent as CalendarEventItem | undefined;
                  if (raw) setSelectedEvent(raw);
                }}
                eventDrop={handleEventDropOrResize}
                eventResize={handleEventDropOrResize}
              />
            </div>
          )}
        </div>

        {/* Right Sidebar Panel: Overdue Alerts, Upcoming, Pending Invites, Reminders, Availability */}
        <div className="xl:col-span-4 2xl:col-span-3 space-y-4">
          {/* Overdue Milestones Escalation Card */}
          {overdueMilestones.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-red-900">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                  <span>Overdue Milestones ({overdueMilestones.length})</span>
                </div>
              </div>
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {overdueMilestones.slice(0, 5).map(ms => (
                  <button
                    key={ms.occurrenceId}
                    type="button"
                    onClick={() => setSelectedEvent(ms)}
                    className="w-full text-left p-2.5 rounded-xl bg-white border border-red-200 hover:border-red-400 transition-colors"
                  >
                    <div className="text-xs font-bold text-gray-900 truncate">{ms.title}</div>
                    <div className="text-[11px] text-red-700 font-medium">
                      Due: {ms.startAt.slice(0, 10)} • {ms.milestoneStatus}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tabbed Right-Side Hub */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="grid grid-cols-4 border-b border-gray-200 bg-gray-50 text-[11px] font-bold">
              {([
                { key: 'UPCOMING', label: 'Upcoming' },
                { key: 'INVITES', label: `Invites${pendingInvites.length > 0 ? ` (${pendingInvites.length})` : ''}` },
                { key: 'NOTIFICATIONS', label: `Alerts${calUnreadCount > 0 ? ` (${calUnreadCount})` : ''}` },
                { key: 'AVAILABILITY', label: 'Free/Busy' }
              ] as const).map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRightTab(tab.key)}
                  className={`py-2.5 px-1 text-center transition-colors border-b-2 truncate ${
                    rightTab === tab.key
                      ? (isRed ? 'border-red-600 text-red-700 bg-white' : 'border-indigo-600 text-indigo-700 bg-white')
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-4 max-h-[540px] overflow-y-auto space-y-2.5">
              {/* TAB 1: UPCOMING EVENTS & MILESTONES */}
              {rightTab === 'UPCOMING' && (
                <>
                  {upcoming.length === 0 ? (
                    <div className="py-10 text-center space-y-2 text-gray-400">
                      <CalendarIcon className="w-7 h-7 mx-auto opacity-50" />
                      <p className="text-xs font-medium">No upcoming events or milestones in the next 14 days.</p>
                    </div>
                  ) : (
                    upcoming.map(ev => (
                      <button
                        key={ev.occurrenceId}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className="w-full text-left p-3 rounded-xl border border-gray-200 hover:border-gray-300 bg-gray-50/50 hover:bg-gray-50 transition-all space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase text-gray-600">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ev.color || '#4f46e5' }} />
                            {ev.categoryLabel || ev.category}
                          </span>
                          <span className="text-[10px] font-semibold text-gray-500">
                            {new Date(ev.startAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-gray-900 line-clamp-1">{ev.title}</div>
                        <div className="flex items-center justify-between text-[11px] text-gray-500">
                          <span className="flex items-center gap-1 truncate">
                            <Clock className="w-3 h-3 shrink-0" />
                            {ev.allDay
                              ? 'All Day'
                              : new Date(ev.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {ev.sourceType === 'PROJECT_MILESTONE' && (
                            <span className="text-[10px] font-bold text-blue-600 flex items-center gap-0.5">
                              <FolderKanban className="w-3 h-3" /> Milestone
                            </span>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </>
              )}

              {/* TAB 2: PENDING MEETING INVITATIONS (RSVP) */}
              {rightTab === 'INVITES' && (
                <>
                  {pendingInvites.length === 0 ? (
                    <div className="py-10 text-center space-y-2 text-gray-400">
                      <CheckCircle2 className="w-7 h-7 mx-auto opacity-50" />
                      <p className="text-xs font-medium">You have responded to all meeting invitations.</p>
                    </div>
                  ) : (
                    pendingInvites.map(inv => (
                      <div key={inv.occurrenceId} className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-2">
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(inv)}
                          className="w-full text-left"
                        >
                          <div className="text-xs font-bold text-gray-900">{inv.title}</div>
                          <div className="text-[11px] text-gray-600">
                            By {inv.organizerName} • {new Date(inv.startAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleQuickRsvp(inv.masterEventId || inv.id, 'ACCEPTED')}
                            className="flex-1 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickRsvp(inv.masterEventId || inv.id, 'TENTATIVE')}
                            className="flex-1 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <HelpCircle className="w-3 h-3" /> Maybe
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickRsvp(inv.masterEventId || inv.id, 'DECLINED')}
                            className="flex-1 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <XCircle className="w-3 h-3" /> Decline
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}

              {/* TAB 3: REMINDER & NOTIFICATION HISTORY */}
              {rightTab === 'NOTIFICATIONS' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between pb-1 border-b border-gray-100">
                    <span className="text-[11px] font-bold text-gray-600">In-App Reminders &amp; Updates</span>
                    {calUnreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllNotifsRead}
                        className="text-[11px] font-bold text-indigo-600 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {calNotifications.length === 0 ? (
                    <div className="py-10 text-center space-y-2 text-gray-400">
                      <Bell className="w-7 h-7 mx-auto opacity-50" />
                      <p className="text-xs font-medium">No calendar notifications yet.</p>
                    </div>
                  ) : (
                    calNotifications.map(n => (
                      <div
                        key={String(n.id)}
                        className={`p-3 rounded-xl border text-xs transition-colors ${
                          n.readAt ? 'bg-white border-gray-200 opacity-75' : 'bg-amber-50/60 border-amber-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-gray-900">{n.title}</div>
                          {!n.readAt && (
                            <button
                              type="button"
                              onClick={() => handleMarkNotifRead(n.id)}
                              className="text-[10px] font-bold text-indigo-600 hover:underline shrink-0"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-600 mt-1">{n.body}</p>
                        <div className="flex items-center justify-between mt-1.5 text-[10px] text-gray-400">
                          <span>{new Date(n.createdAt).toLocaleString()}</span>
                          {n.milestoneId && n.projectId && onNavigateToMilestone && (
                            <button
                              type="button"
                              onClick={() => onNavigateToMilestone(Number(n.projectId), Number(n.milestoneId))}
                              className="font-bold text-blue-600 hover:underline"
                            >
                              View Milestone
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 4: SHARED TEAM AVAILABILITY */}
              {rightTab === 'AVAILABILITY' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Check Colleague Schedules (Next 7 Days)
                    </label>
                    <select
                      value=""
                      onChange={e => {
                        const uid = Number(e.target.value);
                        if (uid && !selectedAvailUsers.includes(uid)) {
                          setSelectedAvailUsers(prev => [...prev, uid]);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                    >
                      <option value="">+ Add employee to check availability...</option>
                      {(meta?.users || []).map(u => (
                        <option key={u.id} value={u.id}>{u.fullName} ({u.department || u.role})</option>
                      ))}
                    </select>
                  </div>

                  {selectedAvailUsers.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {selectedAvailUsers.map(uid => {
                        const u = meta?.users.find(x => Number(x.id) === uid);
                        return (
                          <button
                            key={uid}
                            type="button"
                            onClick={() => setSelectedAvailUsers(prev => prev.filter(id => id !== uid))}
                            className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-300 text-[10px] font-bold text-gray-700 hover:bg-gray-200"
                          >
                            {u?.fullName || uid} &times;
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {loadingAvail ? (
                    <div className="text-xs text-gray-400 py-4 text-center">Loading schedules...</div>
                  ) : (
                    <div className="space-y-2.5">
                      {Object.values(availabilitySchedules).map(sched => (
                        <div key={sched.userId} className="p-2.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-1.5">
                          <div className="text-xs font-bold text-gray-900 flex items-center justify-between">
                            <span>{sched.fullName}</span>
                            <span className="text-[10px] text-gray-500">{sched.department}</span>
                          </div>
                          {sched.busySlots.length === 0 ? (
                            <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                              Available — No conflicts
                            </span>
                          ) : (
                            <div className="space-y-1">
                              {sched.busySlots.slice(0, 6).map((slot, i) => (
                                <div key={i} className="text-[10px] px-2 py-1 rounded bg-white border border-gray-200 flex items-center justify-between gap-2">
                                  <span className="truncate font-semibold text-gray-800 flex items-center gap-1">
                                    {slot.busyOnly && <Lock className="w-2.5 h-2.5 text-gray-400 shrink-0" />}
                                    {slot.title}
                                  </span>
                                  <span className="text-gray-500 shrink-0">
                                    {new Date(slot.startAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
                                    {slot.allDay ? 'All day' : new Date(slot.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      {isFormModalOpen && meta && (
        <EventFormModal
          currentUser={currentUser}
          meta={meta}
          calendarClient={calendarClient}
          initialDate={formInitialDate}
          editingEvent={editingEvent}
          themeAccent={themeAccent}
          onClose={() => {
            setIsFormModalOpen(false);
            setEditingEvent(null);
          }}
          onSaved={() => {
            loadCalendarData();
          }}
        />
      )}

      {/* Event / Milestone Details Modal */}
      {selectedEvent && (
        <EventDetailsModal
          event={selectedEvent}
          currentUser={currentUser}
          calendarClient={calendarClient}
          themeAccent={themeAccent}
          onClose={() => setSelectedEvent(null)}
          onEdit={(ev) => {
            setEditingEvent(ev);
            setFormInitialDate(null);
            setIsFormModalOpen(true);
          }}
          onMutated={() => {
            loadCalendarData();
          }}
          onNavigateToMilestone={onNavigateToMilestone}
        />
      )}

      {/* Calendar Governance & Scheduling Permissions Modal */}
      {isSettingsOpen && meta && (
        <CalendarSettingsModal
          meta={meta}
          calendarClient={calendarClient}
          themeAccent={themeAccent}
          onClose={() => setIsSettingsOpen(false)}
          onSaved={() => {
            loadMeta();
            loadCalendarData();
          }}
        />
      )}
    </div>
  );
};
