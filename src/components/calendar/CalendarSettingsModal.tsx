import React, { useState, useEffect } from 'react';
import { X, Settings, Shield, Globe, Bell, Link2 } from 'lucide-react';
import { CalendarMetaResponse, CalendarSettings } from '../../types';
import { COMMON_TIMEZONES, REMINDER_PRESETS } from './calendarHelpers';
import { toast } from '../../context/ToastContext';

interface CalendarSettingsModalProps {
  meta: CalendarMetaResponse;
  calendarClient: any;
  themeAccent?: 'indigo' | 'red';
  onClose: () => void;
  onSaved: () => void;
}

export const CalendarSettingsModal: React.FC<CalendarSettingsModalProps> = ({
  meta,
  calendarClient,
  themeAccent = 'indigo',
  onClose,
  onSaved
}) => {
  const [settings, setSettings] = useState<CalendarSettings>({
    ...meta.settings,
    departmentHeads: { ...(meta.settings?.departmentHeads || {}) }
  });
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    calendarClient.getCalendarIntegrations?.()
      .then((res: any) => setIntegrations(res.providers || []))
      .catch(() => {});
  }, []);

  const toggleDefaultReminder = (offset: number) => {
    const cur = settings.defaultReminderMinutes || [];
    const next = cur.includes(offset) ? cur.filter(m => m !== offset) : [...cur, offset];
    setSettings({ ...settings, defaultReminderMinutes: next });
  };

  const toggleMilestoneDay = (day: number) => {
    const cur = settings.milestoneReminderDaysBefore || [];
    const next = cur.includes(day) ? cur.filter(d => d !== day) : [...cur, day];
    setSettings({ ...settings, milestoneReminderDaysBefore: next });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await calendarClient.updateCalendarSettings(settings);
      toast.success('Calendar governance & scheduling permissions updated.', 'Settings Saved');
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update calendar settings', 'Save Error');
    } finally {
      setSaving(false);
    }
  };

  const accentBtn = themeAccent === 'red'
    ? 'bg-red-600 hover:bg-red-700 text-white'
    : 'bg-indigo-600 hover:bg-indigo-700 text-white';
  const activeChip = themeAccent === 'red'
    ? 'bg-red-600 text-white border-red-600'
    : 'bg-indigo-600 text-white border-indigo-600';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-xs">
      <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Settings className={`w-5 h-5 ${themeAccent === 'red' ? 'text-red-600' : 'text-indigo-600'}`} />
            <div>
              <h2 className="text-base font-bold text-gray-900">Calendar Governance &amp; Permissions</h2>
              <p className="text-xs text-gray-500">Configure role scheduling rights, department heads, and persistent reminder defaults</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Role Permissions */}
          <div className="space-y-2.5">
            <div className="font-bold text-gray-800 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-gray-600" />
              Role-Based Scheduling Permissions
            </div>

            <label className="flex items-start justify-between gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50/70 cursor-pointer">
              <div>
                <div className="font-bold text-gray-900">Allow Employees to Schedule Team Meetings</div>
                <div className="text-gray-600 text-[11px]">When enabled, contributors can schedule Team Meetings, Training, Workshops, and Project Reviews and invite teammates.</div>
              </div>
              <input
                type="checkbox"
                checked={settings.allowEmployeeMeetingScheduling}
                onChange={e => setSettings({ ...settings, allowEmployeeMeetingScheduling: e.target.checked })}
                className="mt-1 rounded"
              />
            </label>

            <label className="flex items-start justify-between gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50/70 cursor-pointer">
              <div>
                <div className="font-bold text-gray-900">Allow Employees to Create Department Meetings</div>
                <div className="text-gray-600 text-[11px]">If unchecked, only Department Heads, Admin, CEO, or COO can publish Department Meetings.</div>
              </div>
              <input
                type="checkbox"
                checked={settings.allowEmployeeDepartmentMeetings}
                onChange={e => setSettings({ ...settings, allowEmployeeDepartmentMeetings: e.target.checked })}
                className="mt-1 rounded"
              />
            </label>

            <label className="flex items-start justify-between gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50/70 cursor-pointer">
              <div>
                <div className="font-bold text-gray-900">Allow Department Heads to Publish Org-Wide Events</div>
                <div className="text-gray-600 text-[11px]">Grants designated Department Heads permission to publish Company Events &amp; Announcements.</div>
              </div>
              <input
                type="checkbox"
                checked={settings.allowDepartmentHeadOrgEvents}
                onChange={e => setSettings({ ...settings, allowDepartmentHeadOrgEvents: e.target.checked })}
                className="mt-1 rounded"
              />
            </label>

            <label className="flex items-start justify-between gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50/70 cursor-pointer">
              <div>
                <div className="font-bold text-gray-900">Overdue Milestone Alerts</div>
                <div className="text-gray-600 text-[11px]">Automatically dispatch daily real-time alerts for overdue unapproved project milestones.</div>
              </div>
              <input
                type="checkbox"
                checked={settings.enableOverdueMilestoneAlerts}
                onChange={e => setSettings({ ...settings, enableOverdueMilestoneAlerts: e.target.checked })}
                className="mt-1 rounded"
              />
            </label>
          </div>

          {/* Department Heads Mapping */}
          {meta.departments.length > 0 && (
            <div className="space-y-2.5">
              <div className="font-bold text-gray-800">Designated Department Heads</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {meta.departments.map(dept => (
                  <div key={dept} className="p-2.5 rounded-xl border border-gray-200 bg-white">
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">{dept}</label>
                    <select
                      value={settings.departmentHeads?.[dept] || ''}
                      onChange={e => {
                        const val = e.target.value ? Number(e.target.value) : 0;
                        const nextMap = { ...(settings.departmentHeads || {}) };
                        if (val) nextMap[dept] = val;
                        else delete nextMap[dept];
                        setSettings({ ...settings, departmentHeads: nextMap });
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                    >
                      <option value="">Unassigned</option>
                      {meta.users.map(u => (
                        <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Timezone & Reminder Defaults */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-gray-800 flex items-center gap-1.5 mb-1.5">
                <Globe className="w-4 h-4 text-gray-500" /> Default Company Timezone
              </label>
              <select
                value={settings.defaultTimezone}
                onChange={e => setSettings({ ...settings, defaultTimezone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-xs"
              >
                {COMMON_TIMEZONES.map(tz => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-gray-800 flex items-center gap-1.5 mb-1.5">
                <Bell className="w-4 h-4 text-gray-500" /> Milestone Deadline Alerts
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[0, 1, 2, 3, 7].map(d => {
                  const active = (settings.milestoneReminderDaysBefore || []).includes(d);
                  return (
                    <button
                      type="button"
                      key={d}
                      onClick={() => toggleMilestoneDay(d)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                        active ? activeChip : 'bg-white border-gray-300 text-gray-700'
                      }`}
                    >
                      {d === 0 ? 'Due day' : `${d}d before`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label className="font-bold text-gray-800 block mb-1.5">Default Meeting Reminder Offsets</label>
            <div className="flex flex-wrap gap-1.5">
              {REMINDER_PRESETS.map(r => {
                const active = (settings.defaultReminderMinutes || []).includes(r.offsetMinutes);
                return (
                  <button
                    type="button"
                    key={r.offsetMinutes}
                    onClick={() => toggleDefaultReminder(r.offsetMinutes)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                      active ? activeChip : 'bg-white border-gray-300 text-gray-700'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* External OAuth 2.0 Calendar Sync Readiness (Google / Microsoft) */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="font-bold text-gray-800 flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-slate-600" /> External Calendar Sync Readiness (OAuth 2.0)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {integrations.map(p => (
                <div key={p.provider} className="p-2.5 rounded-lg bg-white border border-gray-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-gray-900">{p.label}</div>
                    <div className="text-[10px] text-gray-500">
                      {p.oauthConfiguredOnServer ? 'Server OAuth Credentials Ready' : 'Ready for Server OAuth 2.0 Setup'}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                    {p.connection?.status || 'Standby'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-xs font-bold text-gray-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className={`px-5 py-2 rounded-xl text-xs font-bold shadow-xs ${accentBtn}`}
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};
