import { 
  User, Project, SystemConfig, AuditEvent, MongoStatus, NotificationItem,
  PersonalProject, PersonalMilestone, PersonalTask,
  Badge, LeaderboardUser, AttendanceRecord, AttendanceSummary, HolidayRecord, WeekendPolicy,
  CalendarMetaResponse, CalendarEventItem, CalendarNotificationItem,
  CalendarSettings, CalendarAvailabilityUser, RecurrenceEditScope, RsvpStatus
} from './types';

const rawApiUrl = (import.meta.env.VITE_API_URL ? String(import.meta.env.VITE_API_URL).trim() : '');
const cleanOrigin = rawApiUrl.replace(/\/+$/, '').replace(/\/api\/v1\/?$/, '');
const BASE_URL = cleanOrigin ? `${cleanOrigin}/api/v1` : '/api/v1';

function getHeaders() {
  const token = localStorage.getItem('jg_admin_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `API Error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export const adminApi = {
  // Authentication
  login: async (email: string, password: string): Promise<{ token: string; user: User }> => {
    const res = await request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (!['ADMIN', 'CEO', 'COO'].includes(res.user.role)) {
      throw new Error('Access denied: Executive management or administrator authority required.');
    }
    localStorage.setItem('jg_admin_token', res.token);
    return res;
  },

  getCurrentUser: async (): Promise<User> => {
    const user = await request<User>('/auth/me');
    if (!['ADMIN', 'CEO', 'COO'].includes(user.role)) {
      throw new Error('Unauthorized role');
    }
    return user;
  },

  logout: () => {
    localStorage.removeItem('jg_admin_token');
  },

  // User Lifecycle Management
  getUsers: async (): Promise<User[]> => {
    return request<User[]>('/users');
  },

  createUser: async (userData: any): Promise<User> => {
    return request<User>('/users', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  updateUser: async (id: number, data: any): Promise<User> => {
    return request<User>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  deleteUser: async (id: number): Promise<{ message: string; deletedId: number }> => {
    return request<{ message: string; deletedId: number }>(`/users/${id}`, {
      method: 'DELETE'
    });
  },

  // Project Governance
  getProjects: async (): Promise<Project[]> => {
    return request<Project[]>('/projects');
  },

  createProject: async (data: any): Promise<Project> => {
    return request<Project>('/projects', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateProject: async (id: number | string, data: any): Promise<Project> => {
    return request<Project>(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  archiveProject: async (id: number | string): Promise<Project> => {
    return request<Project>(`/projects/${id}/archive`, {
      method: 'POST'
    });
  },

  restoreProject: async (id: number | string): Promise<Project> => {
    return request<Project>(`/projects/${id}/restore`, {
      method: 'POST'
    });
  },

  deleteProject: async (id: number | string, reason: string): Promise<{ message: string }> => {
    return request<{ message: string }>(`/projects/${id}?reason=${encodeURIComponent(reason)}`, {
      method: 'DELETE',
      body: JSON.stringify({ reason })
    });
  },

  createMilestone: async (projectId: number | string, data: any): Promise<any> => {
    return request<any>(`/projects/${projectId}/milestones`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  submitMilestoneForReview: async (id: number | string, evidenceNotes: string, evidenceUrl?: string): Promise<any> => {
    return request<any>(`/milestones/${id}/submit-review`, {
      method: 'POST',
      body: JSON.stringify({ evidenceNotes, evidenceUrl })
    });
  },

  reviewMilestone: async (id: number | string, decision: 'APPROVED' | 'CHANGES_REQUESTED', comments: string): Promise<any> => {
    return request<any>(`/milestones/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, comments })
    });
  },

  // System Configuration
  getConfig: async (): Promise<SystemConfig> => {
    return request<SystemConfig>('/config');
  },

  updateConfig: async (data: Partial<SystemConfig>): Promise<SystemConfig> => {
    return request<SystemConfig>('/config', {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  // Audit Logs
  getAuditEvents: async (): Promise<AuditEvent[]> => {
    return request<AuditEvent[]>('/audit');
  },

  deleteAuditEvent: async (id: number | string): Promise<{ status: string; message: string; deletedId: number | string }> => {
    return request<{ status: string; message: string; deletedId: number | string }>(`/audit/${id}`, {
      method: 'DELETE'
    });
  },

  bulkDeleteAuditEvents: async (ids: (number | string)[]): Promise<{ status: string; deletedCount: number; message: string }> => {
    return request<{ status: string; deletedCount: number; message: string }>('/audit/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids })
    });
  },

  // MongoDB Atlas Engine
  getMongoStatus: async (): Promise<MongoStatus> => {
    return request<MongoStatus>('/system/mongodb-status');
  },

  saveMongoUri: async (uri: string): Promise<MongoStatus> => {
    return request<MongoStatus>('/system/mongodb-uri', {
      method: 'POST',
      body: JSON.stringify({ uri })
    });
  },

  // Notifications
  getNotifications: async (all = true): Promise<NotificationItem[]> => {
    return request<NotificationItem[]>(all ? '/notifications?all=true' : '/notifications');
  },

  markNotificationRead: async (id: number | string): Promise<void> => {
    await request(`/notifications/${id}/read`, { method: 'POST' });
  },

  markAllNotificationsRead: async (): Promise<void> => {
    await request('/notifications/read-all', { method: 'POST' });
  },

  deleteNotification: async (id: number | string): Promise<void> => {
    await request(`/notifications/${id}`, { method: 'DELETE' });
  },

  createNotificationStream: (onNotification: (notif: NotificationItem) => void) => {
    const token = localStorage.getItem('jg_admin_token');
    if (!token) return () => {};

    const url = `${BASE_URL}/notifications/stream?token=${encodeURIComponent(token)}`;
    const eventSource = new EventSource(url);

    eventSource.addEventListener('notification', (e: MessageEvent) => {
      try {
        const notif = JSON.parse(e.data);
        onNotification(notif);
        window.dispatchEvent(new CustomEvent('jg-calendar-sync', { detail: notif }));
      } catch (err) {
        console.error('[Admin SSE] Error parsing notification:', err);
      }
    });

    eventSource.addEventListener('calendar_updated', (e: MessageEvent) => {
      try {
        const payload = JSON.parse(e.data);
        window.dispatchEvent(new CustomEvent('jg-calendar-sync', { detail: payload }));
      } catch {
        window.dispatchEvent(new CustomEvent('jg-calendar-sync'));
      }
    });

    eventSource.addEventListener('calendar_notification', (e: MessageEvent) => {
      try {
        const payload = JSON.parse(e.data);
        window.dispatchEvent(new CustomEvent('jg-calendar-sync', { detail: payload }));
      } catch {
        window.dispatchEvent(new CustomEvent('jg-calendar-sync'));
      }
    });

    eventSource.onerror = (err) => {
      console.warn('[Admin SSE] Connection warning, browser will auto-reconnect:', err);
    };

    return () => {
      eventSource.close();
    };
  },

  // Personal Projects (Private to Admin)
  getPersonalProjects: async (): Promise<PersonalProject[]> => {
    return request<PersonalProject[]>('/personal-projects');
  },

  createPersonalProject: async (data: Partial<PersonalProject>): Promise<PersonalProject> => {
    return request<PersonalProject>('/personal-projects', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updatePersonalProject: async (id: number | string, data: Partial<PersonalProject>): Promise<PersonalProject> => {
    return request<PersonalProject>(`/personal-projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  deletePersonalProject: async (id: number | string): Promise<{ success: boolean; message: string }> => {
    return request<{ success: boolean; message: string }>(`/personal-projects/${id}`, {
      method: 'DELETE'
    });
  },

  addPersonalMilestone: async (projectId: number | string, data: Partial<PersonalMilestone>): Promise<PersonalProject> => {
    return request<PersonalProject>(`/personal-projects/${projectId}/milestones`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updatePersonalMilestone: async (projectId: number | string, milestoneId: string | number, data: Partial<PersonalMilestone>): Promise<PersonalProject> => {
    return request<PersonalProject>(`/personal-projects/${projectId}/milestones/${milestoneId}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  deletePersonalMilestone: async (projectId: number | string, milestoneId: string | number): Promise<PersonalProject> => {
    return request<PersonalProject>(`/personal-projects/${projectId}/milestones/${milestoneId}`, {
      method: 'DELETE'
    });
  },

  addPersonalTask: async (projectId: number | string, data: Partial<PersonalTask>): Promise<PersonalProject> => {
    return request<PersonalProject>(`/personal-projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updatePersonalTask: async (projectId: number | string, taskId: string | number, data: Partial<PersonalTask>): Promise<PersonalProject> => {
    return request<PersonalProject>(`/personal-projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  deletePersonalTask: async (projectId: number | string, taskId: string | number): Promise<PersonalProject> => {
    return request<PersonalProject>(`/personal-projects/${projectId}/tasks/${taskId}`, {
      method: 'DELETE'
    });
  },

  getLeaderboard: async (): Promise<LeaderboardUser[]> => {
    return request<LeaderboardUser[]>('/gamification/leaderboard');
  },

  getBadges: async (): Promise<Badge[]> => {
    return request<Badge[]>('/gamification/badges');
  },

  // Attendance & Workforce Roster
  getAttendance: async (params?: { userId?: number; month?: string; date?: string }): Promise<AttendanceRecord[]> => {
    const query = new URLSearchParams();
    if (params?.userId) query.append('userId', String(params.userId));
    if (params?.month) query.append('month', params.month);
    if (params?.date) query.append('date', params.date);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return request<AttendanceRecord[]>(`/attendance${qs}`);
  },

  getAttendanceSummary: async (params?: { userId?: number; month?: string }): Promise<AttendanceSummary> => {
    const query = new URLSearchParams();
    if (params?.userId) query.append('userId', String(params.userId));
    if (params?.month) query.append('month', params.month);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return request<AttendanceSummary>(`/attendance/summary${qs}`);
  },

  markAttendance: async (data: { date?: string; status?: string; comment?: string; userId?: number }): Promise<{ record: AttendanceRecord; message: string; xpAwarded?: number }> => {
    return request<{ record: AttendanceRecord; message: string; xpAwarded?: number }>('/attendance', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateAttendance: async (id: string | number, data: { status?: string; comment?: string }): Promise<AttendanceRecord> => {
    return request<AttendanceRecord>(`/attendance/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  deleteAttendance: async (id: string | number): Promise<{ message: string; deletedId: string | number }> => {
    return request<{ message: string; deletedId: string | number }>(`/attendance/${id}`, {
      method: 'DELETE'
    });
  },

  // Holidays & Weekend Policy (Admin, CEO, COO)
  getHolidays: async (): Promise<{ holidays: HolidayRecord[]; weekendPolicy: WeekendPolicy }> => {
    return request<{ holidays: HolidayRecord[]; weekendPolicy: WeekendPolicy }>('/holidays');
  },

  createHoliday: async (data: { date: string; title: string; description?: string; type?: string }): Promise<{ status: string; holiday: HolidayRecord; message?: string }> => {
    return request<{ status: string; holiday: HolidayRecord; message?: string }>('/holidays', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateHoliday: async (id: number | string, data: Partial<HolidayRecord>): Promise<{ status: string; holiday: HolidayRecord }> => {
    return request<{ status: string; holiday: HolidayRecord }>(`/holidays/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  deleteHoliday: async (id: number | string): Promise<{ status: string; message: string }> => {
    return request<{ status: string; message: string }>(`/holidays/${id}`, {
      method: 'DELETE'
    });
  },

  getWeekendPolicy: async (): Promise<{ status: string; weekendPolicy: WeekendPolicy }> => {
    return request<{ status: string; weekendPolicy: WeekendPolicy }>('/holidays/weekend-policy');
  },

  updateWeekendPolicy: async (data: Partial<WeekendPolicy>): Promise<{ status: string; weekendPolicy: WeekendPolicy; message?: string }> => {
    return request<{ status: string; weekendPolicy: WeekendPolicy; message?: string }>('/holidays/weekend-policy', {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  // ---------------------------------------------------------------------
  // Calendar & Scheduling Management System
  // ---------------------------------------------------------------------
  getCalendarMeta: async (): Promise<CalendarMetaResponse> => {
    return request<CalendarMetaResponse>('/calendar/meta');
  },

  getCalendarEvents: async (params: {
    start?: string;
    end?: string;
    category?: string;
    department?: string;
    projectId?: number | string;
    organizerId?: number | string;
    search?: string;
    viewScope?: string;
    includeMilestones?: boolean;
    includeHolidays?: boolean;
  } = {}): Promise<{ events: CalendarEventItem[]; summary: { totalCount: number; milestoneCount: number; holidayCount: number; overdueMilestones: number } }> => {
    const q = new URLSearchParams();
    if (params.start) q.set('start', params.start);
    if (params.end) q.set('end', params.end);
    if (params.category) q.set('category', params.category);
    if (params.department) q.set('department', params.department);
    if (params.projectId) q.set('projectId', String(params.projectId));
    if (params.organizerId) q.set('organizerId', String(params.organizerId));
    if (params.search) q.set('search', params.search);
    if (params.viewScope) q.set('viewScope', params.viewScope);
    if (params.includeMilestones !== undefined) q.set('includeMilestones', String(params.includeMilestones));
    if (params.includeHolidays !== undefined) q.set('includeHolidays', String(params.includeHolidays));
    const qs = q.toString() ? `?${q.toString()}` : '';
    return request(`/calendar/events${qs}`);
  },

  getCalendarEventById: async (id: number | string): Promise<CalendarEventItem> => {
    return request<CalendarEventItem>(`/calendar/events/${id}`);
  },

  createCalendarEvent: async (payload: any): Promise<CalendarEventItem> => {
    return request<CalendarEventItem>('/calendar/events', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  updateCalendarEvent: async (
    id: number | string,
    payload: any & { editScope?: RecurrenceEditScope; occurrenceDate?: string }
  ): Promise<CalendarEventItem> => {
    return request<CalendarEventItem>(`/calendar/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  cancelCalendarEvent: async (id: number | string, reason?: string): Promise<{ status: string; event: CalendarEventItem }> => {
    return request(`/calendar/events/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  },

  deleteCalendarEvent: async (
    id: number | string,
    params?: { scope?: RecurrenceEditScope; occurrenceDate?: string }
  ): Promise<any> => {
    const q = new URLSearchParams();
    if (params?.scope) q.set('scope', params.scope);
    if (params?.occurrenceDate) q.set('occurrenceDate', params.occurrenceDate);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return request(`/calendar/events/${id}${qs}`, { method: 'DELETE' });
  },

  inviteToCalendarEvent: async (id: number | string, userIds: number[]): Promise<{ status: string; addedCount: number }> => {
    return request(`/calendar/events/${id}/invite`, {
      method: 'POST',
      body: JSON.stringify({ userIds })
    });
  },

  rsvpCalendarEvent: async (id: number | string, status: RsvpStatus, responseNote?: string): Promise<any> => {
    return request(`/calendar/events/${id}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ status, responseNote })
    });
  },

  getUpcomingCalendarEvents: async (days = 14, limit = 20): Promise<{
    upcoming: CalendarEventItem[];
    pendingInvitations: CalendarEventItem[];
    overdueMilestones: CalendarEventItem[];
  }> => {
    return request(`/calendar/upcoming?days=${days}&limit=${limit}`);
  },

  getCalendarAvailability: async (params: { userIds: number[]; start: string; end: string }): Promise<{
    start: string;
    end: string;
    schedules: Record<string, CalendarAvailabilityUser>;
  }> => {
    const q = new URLSearchParams({
      userIds: params.userIds.join(','),
      start: params.start,
      end: params.end
    });
    return request(`/calendar/availability?${q.toString()}`);
  },

  getCalendarNotifications: async (): Promise<{ notifications: CalendarNotificationItem[]; unreadCount: number }> => {
    return request('/calendar/notifications');
  },

  markCalendarNotificationRead: async (id: number | string): Promise<void> => {
    await request(`/calendar/notifications/${id}/read`, { method: 'POST' });
  },

  markAllCalendarNotificationsRead: async (): Promise<void> => {
    await request('/calendar/notifications/read-all', { method: 'POST' });
  },

  getCalendarSettings: async (): Promise<CalendarSettings> => {
    return request<CalendarSettings>('/calendar/settings');
  },

  updateCalendarSettings: async (updates: Partial<CalendarSettings>): Promise<CalendarSettings> => {
    return request<CalendarSettings>('/calendar/settings', {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  },

  getCalendarIntegrations: async (): Promise<{ providers: Array<any> }> => {
    return request('/calendar/integrations');
  }
};

