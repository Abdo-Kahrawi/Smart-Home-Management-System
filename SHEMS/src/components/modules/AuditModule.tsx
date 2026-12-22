import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { exportToCsv } from '../../lib/format';
import { getPermissions } from '../../lib/permissions';
import { Button, EmptyState, inputClass, PageHeader, Panel, SegmentedTabs, StatusText } from '../ui/Primitives';

export function AuditModule() {
  const { db, selectedHome, activeRole, notify } = useShems();
  const perms = getPermissions(activeRole);

  const [tab, setTab] = useState<'audit' | 'events'>('audit');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const auditLogs = useMemo(
    () => db.auditLogs.filter((l) => l.homeId === selectedHome.id),
    [db.auditLogs, selectedHome.id]
  );
  const systemEvents = useMemo(
    () => db.systemEvents.filter((e) => e.homeId === selectedHome.id),
    [db.systemEvents, selectedHome.id]
  );

  const auditTypes = useMemo(() => Array.from(new Set(auditLogs.map((l) => l.actionType))), [auditLogs]);
  const eventTypes = useMemo(() => Array.from(new Set(systemEvents.map((e) => e.eventType))), [systemEvents]);

  const filteredAudit = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (typeFilter !== 'all' && l.actionType !== typeFilter) return false;
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      const day = l.timestamp.slice(0, 10);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;
      if (q) {
        return (
          l.actor.toLowerCase().includes(q) ||
          l.entity.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q) ||
          l.actionType.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, search, typeFilter, statusFilter, dateFrom, dateTo]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return systemEvents.filter((e) => {
      if (typeFilter !== 'all' && e.eventType !== typeFilter) return false;
      if (statusFilter !== 'all' && e.severity !== statusFilter) return false;
      const day = e.timestamp.slice(0, 10);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;
      if (q) {
        return (
          e.source.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.eventType.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [systemEvents, search, typeFilter, statusFilter, dateFrom, dateTo]);

  if (!perms.canViewAuditLog) {
    return (
      <div>
        <PageHeader title="System Events & Audit Log" subtitle="Restricted for the currently simulated role." />
        <Panel>
          <EmptyState
            title={`Log access restricted for ${activeRole}`}
            description="Switch the demo role selector in the top bar to Owner, Resident, or Installer to inspect audit logs and system events."
          />
        </Panel>
      </div>
    );
  }

  const handleExport = () => {
    if (tab === 'audit') {
      exportToCsv(
        `shems-audit-${selectedHome.id}.csv`,
        ['Timestamp', 'Actor', 'Role', 'Action Type', 'Entity', 'Details', 'Status'],
        filteredAudit.map((l) => [l.timestamp, l.actor, l.actorRole, l.actionType, l.entity, l.details, l.status])
      );
      notify(`Exported ${filteredAudit.length} audit log entries to CSV.`);
    } else {
      exportToCsv(
        `shems-events-${selectedHome.id}.csv`,
        ['Timestamp', 'Event Type', 'Severity', 'Source', 'Description', 'Status'],
        filteredEvents.map((e) => [e.timestamp, e.eventType, e.severity, e.source, e.description, e.status])
      );
      notify(`Exported ${filteredEvents.length} system events to CSV.`);
    }
  };

  return (
    <div>
      <PageHeader
        title="System Events & Audit Log"
        subtitle={`Trace demo actions, access denials, and system telemetry events for ${selectedHome.name}.`}
        actions={
          <Button variant="secondary" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        }
      />

      <div className="mb-4">
        <SegmentedTabs
          ariaLabel="Log view selector"
          value={tab}
          onChange={(val) => {
            setTab(val);
            setTypeFilter('all');
            setStatusFilter('all');
          }}
          options={[
            { value: 'audit', label: 'Audit Log', count: auditLogs.length },
            { value: 'events', label: 'System Events', count: systemEvents.length },
          ]}
        />
      </div>

      {/* Filters */}
      <Panel className="mb-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search logs"
              className={`${inputClass} pl-9`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor, device, action, or details..."
            />
          </div>
          <select
            aria-label="Filter by type"
            className={inputClass}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All Types</option>
            {(tab === 'audit' ? auditTypes : eventTypes).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            aria-label="Filter by status or severity"
            className={inputClass}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">{tab === 'audit' ? 'All Statuses' : 'All Severities'}</option>
            {tab === 'audit' ? (
              <>
                <option value="Success">Success</option>
                <option value="Denied">Denied</option>
                <option value="Demo Note">Demo Note</option>
              </>
            ) : (
              <>
                <option value="Critical">Critical</option>
                <option value="Warning">Warning</option>
                <option value="Info">Info</option>
              </>
            )}
          </select>
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Start date"
              className={inputClass}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <input
              type="date"
              aria-label="End date"
              className={inputClass}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>
      </Panel>

      {tab === 'audit' ? (
        <Panel noPadding title="Audit Log" subtitle="Schema: AuditLog">
          {filteredAudit.length === 0 ? (
            <EmptyState title="No audit log entries match filters" description="Clear filters to inspect recorded demo actions." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="text-left font-medium px-5 py-2.5">Timestamp</th>
                    <th className="text-left font-medium px-4 py-2.5">Actor</th>
                    <th className="text-left font-medium px-4 py-2.5">Action Type</th>
                    <th className="text-left font-medium px-4 py-2.5">Target</th>
                    <th className="text-left font-medium px-4 py-2.5">Details</th>
                    <th className="text-left font-medium px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredAudit.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-2.5 font-mono tabular-nums text-slate-500 whitespace-nowrap">{l.timestamp}</td>
                      <td className="px-4 py-2.5 text-slate-900 font-medium whitespace-nowrap">
                        {l.actor} <span className="font-normal text-slate-400">· {l.actorRole}</span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">{l.actionType}</td>
                      <td className="px-4 py-2.5 text-slate-800">{l.entity}</td>
                      <td className="px-4 py-2.5 text-slate-600">{l.details}</td>
                      <td className="px-5 py-2.5"><StatusText status={l.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : (
        <Panel noPadding title="System Events" subtitle="Schema: SystemEvent">
          {filteredEvents.length === 0 ? (
            <EmptyState title="No system events match filters" description="Clear filters to inspect hub and grid notices." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="text-left font-medium px-5 py-2.5">Timestamp</th>
                    <th className="text-left font-medium px-4 py-2.5">Event Type</th>
                    <th className="text-left font-medium px-4 py-2.5">Severity</th>
                    <th className="text-left font-medium px-4 py-2.5">Source</th>
                    <th className="text-left font-medium px-4 py-2.5">Description</th>
                    <th className="text-left font-medium px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredEvents.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-2.5 font-mono tabular-nums text-slate-500 whitespace-nowrap">{e.timestamp}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">{e.eventType}</td>
                      <td className="px-4 py-2.5"><StatusText status={e.severity} /></td>
                      <td className="px-4 py-2.5 text-slate-700">{e.source}</td>
                      <td className="px-4 py-2.5 text-slate-600">{e.description}</td>
                      <td className="px-5 py-2.5"><StatusText status={e.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
