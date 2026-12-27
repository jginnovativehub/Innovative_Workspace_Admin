export type UserRole = 'ADMIN' | 'CEO' | 'COO' | 'EMPLOYEE';

export interface Badge {
  id: number;
  code: string;
  title: string;
  description: string;
  icon: string;
  xpBonus: number;
  awardedAt?: string;
  reason?: string;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  department: string;
  active: boolean;
  xp: number;
  level: number;
  streakCount: number;
  avatarTitle: string;
  badges?: Badge[];
  createdAt: string;
  lastLogin?: string;
}

export interface LeaderboardUser {
  id: number;
  fullName: string;
  role: string;
  department: string;
  xp: number;
  level: number;
  streakCount: number;
  avatarTitle: string;
  completedTasksCount: number;
  badgesCount: number;
  rank: number;
}

export interface Milestone {
  id: number;
  projectId: number;
  title: string;
  description?: string;
  sequence: number;
  ownerId?: number;
  ownerName?: string;
  reviewerId?: number;
  reviewerName?: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'AT_RISK' | 'BLOCKED' | 'SUBMITTED_FOR_REVIEW' | 'CHANGES_REQUESTED' | 'APPROVED_COMPLETED' | 'CANCELLED';
  startDate: string;
  dueDate: string;
  acceptanceCriteria: string;
  acceptedAt?: string;
  evidenceNotes?: string;
  evidenceUrl?: string;
  xpReward: number;
  projectName?: string;
  predecessorIds?: number[];
  tasks?: any[];
}

export interface Project {
  id: number;
  _id?: string;
  code: string;
  name: string;
  title?: string;
  objective: string;
  description?: string;
  scope?: string;
  deliverables?: string;
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED' | 'DRAFT';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  startDate: string;
  targetDate?: string;
  targetEndDate?: string;
  ownerId?: number;
  ownerName?: string;
  leadId?: number;
  leadName?: string;
  members?: any[];
  milestones?: any[];
  milestonesCount?: number;
  tasksCount?: number;
  completedMilestones?: number;
  completedTasks?: number;
  progressPercentage?: number;
  progressPercent?: number;
  isArchived?: boolean;
}

export interface SystemConfig {
  id: number;
  reportingWeekStart: string;
  reportingDeadlineDay: string;
  reportingDeadlineTime: string;
  companyTimezone: string;
  maxFileSizeMb: number;
  retentionDays: number;
}

export interface AuditEvent {
  id: number;
  actorId: number | null;
  actorName?: string;
  action: string;
  entityType: string;
  entityId: number;
  beforeSummary: string | null;
  afterSummary: string | null;
  reason: string | null;
  timestamp: string;
}

export interface MongoStatus {
  connected: boolean;
  dbName: string | null;
  message: string;
  hasConfiguredUri: boolean;
}

export interface NotificationItem {
  id: number | string;
  _id?: string;
  recipientId?: number;
  recipientRole?: string;
  type: string;
  title: string;
  body: string;
  targetType?: string;
  targetId?: number;
  readAt?: string;
  createdAt: string;
}

export interface PersonalTask {
  id: string | number;
  title: string;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  dueDate?: string;
}

export interface PersonalMilestone {
  id: string | number;
  title: string;
  dueDate?: string;
  completed: boolean;
}

export interface PersonalProject {
  id: number;
  userId: number;
  title: string;
  description?: string;
  category?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'PLANNING' | 'IN_PROGRESS' | 'ON_HOLD' | 'COMPLETED';
  startDate?: string;
  targetDate?: string;
  milestones: PersonalMilestone[];
  tasks: PersonalTask[];
  notes?: string;
  completedMilestones?: number;
  completedTasks?: number;
  totalMilestones?: number;
  totalTasks?: number;
  progressPercentage?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AttendanceRecord {
  id: number | string;
  _id?: string;
  userId: number;
  userName?: string;
  userEmail?: string;
  department?: string;
  role?: string;
  date: string; // YYYY-MM-DD
  status: 'PRESENT' | 'HALF_DAY' | 'ON_LEAVE' | 'ABSENT';
  comment?: string;
  markedAt: string;
  markedBy?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AttendanceSummary {
  month: string;
  today: string;
  isMarkedToday: boolean;
  todayRecord: AttendanceRecord | null;
  stats: {
    totalMarked: number;
    present: number;
    halfDay: number;
    leave: number;
    absent: number;
  };
  companyOverview?: {
    totalEmployees: number;
    presentToday: number;
    onLeaveToday: number;
    notMarkedToday: number;
    attendanceRateToday: number;
  };
}

export interface HolidayRecord {
  id: number | string;
  _id?: string;
  date: string; // YYYY-MM-DD
  title: string;
  description?: string;
  type?: 'PUBLIC_HOLIDAY' | 'COMPANY_HOLIDAY' | 'FESTIVAL' | 'OPTIONAL_HOLIDAY';
  createdBy?: number;
  createdAt?: string;
}

export interface WeekendPolicy {
  id?: number;
  saturdayHoliday: boolean;
  sundayHoliday: boolean;
  saturdayType?: 'ALL_OFF' | 'ALTERNATE_OFF' | 'WORKING';
  updatedBy?: number;
  updatedAt?: string;
}

export type CalendarCategory =
  | 'TEAM_MEETING'
  | 'DEPARTMENT_MEETING'
  | 'COMPANY_EVENT'
  | 'TRAINING'
  | 'WORKSHOP'
  | 'HOLIDAY'
  | 'PERSONAL'
  | 'PROJECT_REVIEW'
  | 'ANNOUNCEMENT'
  | 'PROJECT_MILESTONE';

export type CalendarVisibility = 'ORGANIZATION' | 'DEPARTMENT' | 'PROJECT' | 'PRIVATE' | 'INVITED';
export type RecurrenceFrequency = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'CUSTOM';
export type RsvpStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'TENTATIVE';
export type RecurrenceEditScope = 'THIS_ONLY' | 'THIS_AND_FOLLOWING' | 'ALL_SERIES';

export interface CalendarRecurrenceConfig {
  enabled: boolean;
  frequency: RecurrenceFrequency;
  interval: number;
  daysOfWeek?: number[];
  dayOfMonth?: number | null;
  customUnit?: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  endType: 'NEVER' | 'ON_DATE' | 'AFTER_COUNT';
  endDate?: string | null;
  count?: number | null;
}

export interface CalendarAttendee {
  id?: number | string;
  eventId?: number;
  userId: number;
  status: RsvpStatus;
  role: 'ORGANIZER' | 'ATTENDEE';
  respondedAt?: string | null;
  responseNote?: string;
  fullName: string;
  email?: string;
  department?: string;
  userRole?: UserRole;
}

export interface CalendarReminderConfig {
  offsetMinutes: number;
}

export interface CalendarEventItem {
  id: number | string;
  occurrenceId: string;
  masterEventId?: number | null;
  occurrenceDate?: string;
  isRecurringInstance?: boolean;
  isOverrideInstance?: boolean;
  sourceType: 'CALENDAR_EVENT' | 'PROJECT_MILESTONE' | 'HOLIDAY_SYNC';
  readOnlyInCalendar?: boolean;
  title: string;
  description?: string;
  agenda?: string;
  category: CalendarCategory;
  categoryLabel?: string;
  color?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED' | 'OVERDUE';
  visibilityScope: CalendarVisibility;
  allDay: boolean;
  startAt: string;
  endAt: string;
  timezone: string;
  location?: string;
  meetingUrl?: string;
  organizerId?: number | null;
  organizerName?: string;
  organizerEmail?: string | null;
  department?: string;
  projectId?: number | null;
  projectName?: string | null;
  projectCode?: string | null;
  milestoneId?: number | null;
  milestoneTitle?: string;
  milestoneSequence?: number;
  milestoneStatus?: string;
  acceptedAt?: string | null;
  isCompleted?: boolean;
  isOverdue?: boolean;
  reviewerName?: string | null;
  attendees: CalendarAttendee[];
  attendeeCount?: number;
  myRsvpStatus?: RsvpStatus | null;
  reminders: CalendarReminderConfig[];
  recurrence: CalendarRecurrenceConfig;
  externalSync?: {
    provider: string | null;
    externalEventId: string | null;
    syncStatus: string;
    lastSyncedAt: string | null;
  };
  cancellationReason?: string;
  permissions?: {
    canEdit: boolean;
    canDelete: boolean;
    canRsvp: boolean;
  };
}

export interface CalendarSettings {
  id?: number;
  allowEmployeeMeetingScheduling: boolean;
  allowEmployeeDepartmentMeetings: boolean;
  allowDepartmentHeadOrgEvents: boolean;
  defaultReminderMinutes: number[];
  milestoneReminderDaysBefore: number[];
  enableOverdueMilestoneAlerts: boolean;
  defaultTimezone: string;
  departmentHeads: Record<string, number>;
  externalSyncProviders?: {
    google?: { configured: boolean; enabled: boolean };
    microsoft?: { configured: boolean; enabled: boolean };
  };
}

export interface CalendarNotificationItem {
  id: number | string;
  _id?: string;
  recipientId: number;
  linkedNotificationId?: number | string | null;
  type: string;
  category?: CalendarCategory;
  priority?: string;
  title: string;
  body: string;
  eventId?: number | null;
  occurrenceDate?: string | null;
  milestoneId?: number | null;
  projectId?: number | null;
  readAt?: string | null;
  createdAt: string;
}

export interface CalendarMetaResponse {
  categories: Record<string, { key: string; label: string; color: string; bg: string; border: string }>;
  priorities: string[];
  rsvpStatuses: RsvpStatus[];
  visibilityScopes: CalendarVisibility[];
  settings: CalendarSettings;
  capabilities: {
    isLeadership: boolean;
    isDepartmentHead: boolean;
    managedDepartments: string[];
    canCreateOrgEvent: boolean;
    canCreateDeptEvent: boolean;
    canScheduleMeetings: boolean;
    canManageHolidays: boolean;
    canManageSettings: boolean;
  };
  departments: string[];
  projects: Array<{ id: number; code: string; name: string; status: string; ownerId: number }>;
  users: Array<{ id: number; fullName: string; email: string; role: UserRole; department: string; isDepartmentHead?: boolean }>;
}

export interface CalendarAvailabilityUser {
  userId: number;
  fullName: string;
  department: string;
  busySlots: Array<{
    startAt: string;
    endAt: string;
    allDay: boolean;
    title: string;
    busyOnly: boolean;
    category: string;
  }>;
}





