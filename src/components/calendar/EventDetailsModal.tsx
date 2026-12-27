import React, { useState } from 'react';
import {
  X, Calendar, Clock, MapPin, Video, Users, Repeat, Bell,
  FolderKanban, ExternalLink, Edit3, Trash2, Ban, CheckCircle2,
  HelpCircle, XCircle, AlertTriangle, Lock
} from 'lucide-react';
import { CalendarEventItem, RecurrenceEditScope, RsvpStatus, User } from '../../types';
import {
  CATEGORY_OPTIONS,
  PRIORITY_BADGES,
  RSVP_BADGES,
  formatEventTimeRange
} from './calendarHelpers';
import { toast } from '../../context/ToastContext';

interface EventDetailsModalProps {
  event: CalendarEventItem;
  currentUser: User;
  calendarClient: any;
  themeAccent?: 'indigo' | 'red';
  onClose: () => void;
  onEdit: (event: CalendarEventItem) => void;
  onMutated: () => void;
  onNavigateToMilestone?: (projectId: number, milestoneId: number) => void;
}

export const EventDetailsModal: React.FC<EventDetailsModalProps> = ({
  event,
  currentUser,
  calendarClient,
  themeAccent = 'indigo',
  onClose,
  onEdit,
  onMutated,
  onNavigateToMilestone
}) => {
  const [rsvpNote, setRsvpNote] = useState('');
  const [submittingRsvp, setSubmittingRsvp] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteScope, setDeleteScope] = useState<RecurrenceEditScope>('THIS_ONLY');
  const [processingAction, setProcessingAction] = useState(false);

  const catInfo = CATEGORY_OPTIONS.find(c => c.key === event.category) || CATEGORY_OPTIONS[0];
  const isMilestone = event.sourceType === 'PROJECT_MILESTONE';
  const isHolidaySync = event.sourceType === 'HOLIDAY_SYNC';
  const isRecurring = Boolean(event.recurrence?.enabled || event.isRecurringInstance);

  const handleRsvp = async (status: RsvpStatus) => {
    setSubmittingRsvp(true);
    try {
      const targetId = event.masterEventId || event.id;
      await calendarClient.rsvpCalendarEvent(targetId, status, rsvpNote);
      toast.success(`Invitation status set to ${status}.`, 'RSVP Recorded');
      onMutated();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Could not update RSVP status', 'RSVP Error');
    } finally {
      setSubmittingRsvp(false);
    }
  };

  const handleCancelMeeting = async () => {
    setProcessingAction(true);
    try {
      const targetId = event.masterEventId || event.id;
      await calendarClient.cancelCalendarEvent(targetId, cancelReason || 'Cancelled by organizer');
      toast.info('Event marked as cancelled and attendees notified.', 'Event Cancelled');
      onMutated();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel event', 'Cancel Error');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleDeleteEvent = async () => {
    setProcessingAction(true);
    try {
      const targetId = event.masterEventId || event.id;
      await calendarClient.deleteCalendarEvent(targetId, {
        scope: isRecurring ? deleteScope : 'ALL_SERIES',
        occurrenceDate: event.occurrenceDate || event.startAt.slice(0, 10)
      });
      toast.success('Calendar event removed.', 'Deleted');
      onMutated();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete event', 'Delete Error');
    } finally {
      setProcessingAction(false);
    }
  };

  const acceptedCount = event.attendees.filter(a => a.status === 'ACCEPTED').length;
  const pendingCount = event.attendees.filter(a => a.status === 'PENDING').length;
  const declinedCount = event.attendees.filter(a => a.status === 'DECLINED').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-xs">
      <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Colored Top Strip Header */}
        <div
          className="px-5 py-4 border-b border-gray-200 flex items-start justify-between gap-3"
          style={{ borderTop: `5px solid ${event.color || catInfo.color}` }}
        >
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${catInfo.pillBg} ${catInfo.pillText} ${catInfo.border}`}>
                {event.categoryLabel || catInfo.label}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${PRIORITY_BADGES[event.priority] || PRIORITY_BADGES.MEDIUM}`}>
                {event.priority} Priority
              </span>
              {event.status === 'CANCELLED' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                  CANCELLED
                </span>
              )}
              {event.isOverdue && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white">
                  OVERDUE MILESTONE
                </span>
              )}
              {event.isCompleted && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                  COMPLETED
                </span>
              )}
              {isRecurring && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                  <Repeat className="w-3 h-3" /> Recurring
                </span>
              )}
              {event.visibilityScope === 'PRIVATE' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Private
                </span>
              )}
            </div>
            <h2 className="text-lg font-extrabold text-gray-900 break-words">{event.title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors shrink-0"
            aria-label="Close event details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Details Scroll Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Date, Location, Meeting Link */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-gray-500 mt-0.5 shrink-0" />
              <div>
                <div className="font-bold text-gray-700">Schedule</div>
                <div className="text-gray-900 font-medium">
                  {formatEventTimeRange(event.startAt, event.endAt, event.allDay, event.timezone)}
                </div>
              </div>
            </div>

            {event.organizerName && (
              <div className="flex items-start gap-2.5">
                <Users className="w-4 h-4 text-gray-500 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-gray-700">Organizer / Owner</div>
                  <div className="text-gray-900 font-medium">
                    {event.organizerName} {event.department ? `(${event.department})` : ''}
                  </div>
                </div>
              </div>
            )}

            {event.location && (
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gray-500 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-gray-700">Location</div>
                  <div className="text-gray-900">{event.location}</div>
                </div>
              </div>
            )}

            {event.meetingUrl && (
              <div className="flex items-start gap-2.5">
                <Video className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-gray-700">Online Meeting</div>
                  <a
                    href={event.meetingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-bold underline break-all"
                  >
                    <span>Join Online Meeting</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              </div>
            )}

            {event.projectName && (
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <FolderKanban className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-gray-700">Associated Project</div>
                  <div className="text-gray-900 font-semibold">
                    {event.projectCode ? `[${event.projectCode}] ` : ''}{event.projectName}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Synced Milestone Action Banner */}
          {isMilestone && (
            <div className={`p-4 rounded-xl border space-y-3 ${
              event.isOverdue
                ? 'bg-red-50 border-red-200'
                : event.isCompleted
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-blue-50 border-blue-200'
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold text-gray-900 flex items-center gap-1.5">
                    <FolderKanban className="w-4 h-4 text-blue-600" />
                    <span>Live Project Milestone Sync</span>
                  </div>
                  <p className="text-[11px] text-gray-700">
                    Stage {event.milestoneSequence} • Status: <strong>{event.milestoneStatus}</strong>
                    {event.reviewerName ? ` • Lead Reviewer: ${event.reviewerName}` : ''}
                  </p>
                </div>

                {onNavigateToMilestone && event.projectId && event.milestoneId && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateToMilestone(Number(event.projectId), Number(event.milestoneId));
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                  >
                    <span>Open Project &amp; Milestone</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-gray-600">
                This deadline automatically mirrors live Project &amp; Milestone records and updates immediately whenever deliverables or schedules change.
              </p>
            </div>
          )}

          {isHolidaySync && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              Official corporate holiday synced automatically from the Attendance &amp; Holiday Governance Policy.
            </div>
          )}

          {/* Description & Agenda */}
          {(event.description || event.agenda) && (
            <div className="space-y-3">
              {event.description && (
                <div>
                  <div className="text-xs font-bold text-gray-700 mb-1">Description</div>
                  <p className="text-xs text-gray-700 bg-white border border-gray-200 rounded-xl p-3 whitespace-pre-wrap">
                    {event.description}
                  </p>
                </div>
              )}
              {event.agenda && (
                <div>
                  <div className="text-xs font-bold text-gray-700 mb-1">Agenda</div>
                  <p className="text-xs text-gray-700 bg-white border border-gray-200 rounded-xl p-3 whitespace-pre-wrap">
                    {event.agenda}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Cancellation Notice */}
          {event.status === 'CANCELLED' && event.cancellationReason && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Cancellation Reason:</span>
                <span>{event.cancellationReason}</span>
              </div>
            </div>
          )}

          {/* Reminders Summary */}
          {event.reminders && event.reminders.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-gray-700 flex items-center gap-1">
                <Bell className="w-3.5 h-3.5 text-gray-500" /> Reminders:
              </span>
              {event.reminders.map((r, i) => (
                <span key={i} className="px-2 py-0.5 rounded-lg bg-gray-100 text-gray-700 border border-gray-200 font-medium">
                  {r.offsetMinutes >= 1440
                    ? `${Math.round(r.offsetMinutes / 1440)}d before`
                    : r.offsetMinutes >= 60
                      ? `${Math.round(r.offsetMinutes / 60)}h before`
                      : r.offsetMinutes === 0
                        ? 'At event time'
                        : `${r.offsetMinutes}m before`}
                </span>
              ))}
            </div>
          )}

          {/* Invitation RSVP Bar for Invited Employees */}
          {event.permissions?.canRsvp && event.attendees.some(a => Number(a.userId) === Number(currentUser.id)) && (
            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-950">Your Invitation Response (RSVP)</span>
                {event.myRsvpStatus && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${RSVP_BADGES[event.myRsvpStatus].classes}`}>
                    Current: {RSVP_BADGES[event.myRsvpStatus].label}
                  </span>
                )}
              </div>
              <input
                type="text"
                value={rsvpNote}
                onChange={e => setRsvpNote(e.target.value)}
                placeholder="Optional response note..."
                className="w-full px-3 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs text-gray-900"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={submittingRsvp}
                  onClick={() => handleRsvp('ACCEPTED')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                </button>
                <button
                  type="button"
                  disabled={submittingRsvp}
                  onClick={() => handleRsvp('TENTATIVE')}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Tentative
                </button>
                <button
                  type="button"
                  disabled={submittingRsvp}
                  onClick={() => handleRsvp('DECLINED')}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" /> Decline
                </button>
              </div>
            </div>
          )}

          {/* Attendees Roster */}
          {event.attendees && event.attendees.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-gray-800">
                  Invited Roster ({event.attendees.length})
                </span>
                <span className="text-[11px] text-gray-500">
                  {acceptedCount} accepted • {pendingCount} pending • {declinedCount} declined
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                {event.attendees.map(att => {
                  const badge = RSVP_BADGES[att.status] || RSVP_BADGES.PENDING;
                  return (
                    <div
                      key={`${att.userId}-${att.role}`}
                      className="flex items-center justify-between p-2 rounded-lg border border-gray-200 bg-gray-50 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-gray-900 truncate">
                          {att.fullName} {att.role === 'ORGANIZER' ? '(Organizer)' : ''}
                        </div>
                        <div className="text-[10px] text-gray-500 truncate">{att.department || att.userRole}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ml-2 ${badge.classes}`}>
                        {badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Inline Cancel Meeting Prompt */}
          {showCancelConfirm && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
              <div className="text-xs font-bold text-amber-900">Cancel Meeting &amp; Notify Attendees</div>
              <input
                type="text"
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                placeholder="Reason for cancellation..."
                className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(false)}
                  className="px-3 py-1 rounded-lg bg-white border border-gray-300 text-xs font-semibold text-gray-700"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={processingAction}
                  onClick={handleCancelMeeting}
                  className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                >
                  {processingAction ? 'Cancelling...' : 'Confirm Cancel Meeting'}
                </button>
              </div>
            </div>
          )}

          {/* Inline Delete Confirm + Recurrence Scope */}
          {showDeleteConfirm && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 space-y-2.5">
              <div className="text-xs font-bold text-red-900">
                {isRecurring ? 'Delete Recurring Event Scope' : 'Confirm Delete Event'}
              </div>
              {isRecurring && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {([
                    { key: 'THIS_ONLY', label: 'Only this occurrence' },
                    { key: 'THIS_AND_FOLLOWING', label: 'This & following' },
                    { key: 'ALL_SERIES', label: 'Entire series' }
                  ] as const).map(opt => (
                    <label key={opt.key} className="flex items-center gap-1.5 p-2 rounded-lg bg-white border border-red-200 text-xs font-medium cursor-pointer">
                      <input
                        type="radio"
                        name="deleteScope"
                        checked={deleteScope === opt.key}
                        onChange={() => setDeleteScope(opt.key)}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-3 py-1 rounded-lg bg-white border border-gray-300 text-xs font-semibold text-gray-700"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={processingAction}
                  onClick={handleDeleteEvent}
                  className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  {processingAction ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {event.permissions?.canEdit && !event.readOnlyInCalendar && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(event);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs ${
                    themeAccent === 'red' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit / Reschedule</span>
                </button>
                {event.status !== 'CANCELLED' && event.category !== 'PERSONAL' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setShowCancelConfirm(!showCancelConfirm);
                    }}
                    className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Cancel Meeting</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowCancelConfirm(false);
                    setShowDeleteConfirm(!showDeleteConfirm);
                  }}
                  className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-gray-300 hover:bg-gray-100 text-xs font-bold text-gray-700 ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
