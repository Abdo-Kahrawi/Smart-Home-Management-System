import React, { useMemo, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { getPermissions } from '../../lib/permissions';
import { AlertSeverity } from '../../types/shems';
import { Button, EmptyState, PageHeader, Panel, SegmentedTabs, StatusText } from '../ui/Primitives';

export function AlertsModule() {
  const { db, selectedHome, activeRole, saveRecords } = useShems();
  const perms = getPermissions(activeRole);

  const [severityFilter, setSeverityFilter] = useState<'All' | AlertSeverity>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Unread' | 'Read'>('All');

  const homeAlerts = useMemo(
    () => db.alerts.filter((a) => a.homeId === selectedHome.id),
    [db.alerts, selectedHome.id]
  );

  const unreadCount = homeAlerts.filter((a) => !a.read).length;

  const filtered = useMemo(() => {
    return homeAlerts.filter((a) => {
      if (severityFilter !== 'All' && a.severity !== severityFilter) return false;
      if (statusFilter === 'Unread' && a.read) return false;
      if (statusFilter === 'Read' && !a.read) return false;
      return true;
    });
  }, [homeAlerts, severityFilter, statusFilter]);

  const setStatus = (id: string, status: 'New' | 'Read' | 'Resolved') =>
    saveRecords('Alert status', [{ type: 'update', table: 'alert', key: { alert_id: id }, values: { status } }], `Alert marked as ${status.toLowerCase()}.`);

  const markAllRead = () =>
    saveRecords(
      'Alerts read',
      homeAlerts.filter((a) => !a.read).slice(0, 60).map((a) => ({ type: 'update' as const, table: 'alert', key: { alert_id: a.id }, values: { status: 'Read' } })),
      'Alerts marked as read.'
    );

  return (
    <div>
      <PageHeader
        title="Alerts & Notifications"
        subtitle={`${unreadCount} unread alerts for ${selectedHome.name}.`}
        actions={
          <Button
            variant="secondary"
            disabled={!perms.canAcknowledgeAlerts || unreadCount === 0}
            onClick={markAllRead}
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark All Read
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <SegmentedTabs
          ariaLabel="Filter alerts by severity"
          value={severityFilter}
          onChange={setSeverityFilter}
          options={[
            { value: 'All', label: 'All Severities', count: homeAlerts.length },
            { value: 'Critical', label: 'Critical', count: homeAlerts.filter((a) => a.severity === 'Critical').length },
            { value: 'Warning', label: 'Warning', count: homeAlerts.filter((a) => a.severity === 'Warning').length },
            { value: 'Info', label: 'Info', count: homeAlerts.filter((a) => a.severity === 'Info').length },
          ]}
        />
        <SegmentedTabs
          ariaLabel="Filter alerts by read status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'All', label: 'All' },
            { value: 'Unread', label: 'Unread', count: unreadCount },
            { value: 'Read', label: 'Read', count: homeAlerts.length - unreadCount },
          ]}
        />
      </div>

      <Panel noPadding title="Notification Feed" subtitle="High consumption and device failures">
        {filtered.length === 0 ? (
          <EmptyState
            title="No notifications match your filters"
            description="Adjust the severity or read-status filter to review other alerts."
          />
        ) : (
          <ul className="divide-y divide-slate-200">
            {filtered.map((alert) => (
              <li
                key={alert.id}
                className={`px-5 py-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 ${
                  alert.read ? 'bg-white' : 'bg-slate-50/80'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <StatusText status={alert.severity} />
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-500">{alert.category}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-500">{alert.source}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-400">{alert.timestamp}</span>
                  </div>
                  <h3 className={`mt-1 text-sm ${alert.read ? 'font-medium text-slate-800' : 'font-semibold text-slate-900'}`}>
                    {alert.title}
                    {!alert.read && <span className="ml-2 text-xs font-normal text-teal-700">Unread</span>}
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-600">{alert.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {alert.resolved ? <StatusText status="Resolved" className="text-xs" /> : <><Button size="sm" variant="ghost" disabled={!perms.canAcknowledgeAlerts} onClick={() => setStatus(alert.id, 'Resolved')}>Resolve</Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!perms.canAcknowledgeAlerts}
                    onClick={() => setStatus(alert.id, alert.read ? 'New' : 'Read')}
                  >
                    {alert.read ? 'Mark Unread' : 'Mark Read'}
                  </Button></>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
