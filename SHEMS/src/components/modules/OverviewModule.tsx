import React, { useMemo, useState } from 'react';
import { useShems } from '../../context/ShemsContext';
import { formatCurrency, formatKwh, formatPower } from '../../lib/format';
import { canActivateScene, getPermissions } from '../../lib/permissions';
import { Device, ModuleId } from '../../types/shems';
import { HorizontalShareList, SimpleBarChart } from '../ui/Charts';
import { Button, PageHeader, Panel, SegmentedTabs, StatusText } from '../ui/Primitives';

type TimeRange = 'today' | 'week' | 'month';

const isLit = (d: Device) => d.status === 'Online' && d.state.powerOn;

export function OverviewModule() {
  const { db, selectedHome, activeRole, setActiveModule, activateSceneById } = useShems();
  const perms = getPermissions(activeRole);
  const [range, setRange] = useState<TimeRange>('today');

  const mine = <T extends { homeId: string }>(rows: T[]) => rows.filter((r) => r.homeId === selectedHome.id);
  const devices = mine(db.devices);
  const rooms = mine(db.rooms);
  const floors = mine(db.floors).sort((a, b) => b.level - a.level);
  const alerts = mine(db.alerts);
  const scenes = mine(db.scenes).filter((s) => s.enabled);
  const sources = mine(db.energySources);
  const commands = mine(db.deviceCommands).slice(0, 6);
  const readings = useMemo(() => db.energyReadings.filter((r) => r.homeId === selectedHome.id), [db.energyReadings, selectedHome.id]);

  const powerNow = devices.filter((d) => d.status === 'Online').reduce((sum, d) => sum + d.state.powerWatts, 0);
  const notOnline = devices.filter((d) => d.status !== 'Online').length;
  const unread = alerts.filter((a) => !a.read).length;
  const latest = readings.filter((r) => r.bucket === 'today');
  const latestDay = latest[0]?.timestamp.slice(0, 10);

  const inRange = readings.filter((r) => r.bucket === range);
  const byTime = new Map<string, number>();
  const byRoom = new Map<string, { kwh: number; cost: number }>();
  for (const r of [...inRange].sort((a, b) => a.timestamp.localeCompare(b.timestamp))) {
    const label = range === 'today' ? r.timestamp.slice(11, 16) : r.timestamp.slice(5, 10);
    byTime.set(label, (byTime.get(label) ?? 0) + r.energyKwh);
    const room = rooms.find((x) => x.id === r.roomId)?.name ?? 'No room';
    const sum = byRoom.get(room) ?? { kwh: 0, cost: 0 };
    byRoom.set(room, { kwh: sum.kwh + r.energyKwh, cost: sum.cost + r.costUsd });
  }

  const figures: [string, string, string][] = [
    ['Power now', formatPower(powerNow), 'Estimated from device state'],
    ['Energy, latest day', formatKwh(latest.reduce((sum, r) => sum + r.energyKwh, 0)), latestDay ?? 'No readings yet'],
    ...(perms.canViewBilling ? [['Cost, latest day', formatCurrency(latest.reduce((sum, r) => sum + r.costUsd, 0)), 'At the current tariff'] as [string, string, string]] : []),
    ['Devices online', `${devices.length - notOnline} of ${devices.length}`, notOnline ? `${notOnline} need attention` : 'All online'],
    ...(sources.length ? [['Solar, latest day', formatKwh(sources.reduce((sum, s) => sum + s.todayGenerationKwh, 0)), sources[0].name] as [string, string, string]] : []),
  ];

  const link = (label: string, module: ModuleId) => (
    <button type="button" onClick={() => setActiveModule(module)} className="text-sm font-medium text-teal-700 hover:underline whitespace-nowrap">{label}</button>
  );

  const roomCell = (id: string | null, name: string) => {
    const inside = devices.filter((d) => d.roomId === id);
    const on = inside.filter(isLit);
    return (
      <button
        key={id ?? 'none'}
        type="button"
        onClick={() => setActiveModule('devices')}
        className={`flex-1 min-w-36 min-h-24 p-3 text-left flex flex-col justify-between transition-colors ${on.length ? 'bg-lit text-lit-ink' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
      >
        <span className="text-sm font-semibold">{name}</span>
        <span className="text-xs">
          {inside.length === 0 ? 'No devices' : on.length ? `${on.map((d) => d.name).slice(0, 2).join(', ')}${on.length > 2 ? ` and ${on.length - 2} more` : ''} on` : 'All off'}
        </span>
      </button>
    );
  };

  return (
    <div>
      <PageHeader title={selectedHome.name} subtitle={selectedHome.address} />

      <section aria-label="Rooms" className="mb-6 rounded-xl border-2 border-slate-300 bg-slate-300 overflow-hidden flex flex-col gap-0.5">
        {floors.map((floor) => {
          const here = rooms.filter((r) => r.floorId === floor.id);
          return (
            <div key={floor.id} className="flex flex-col sm:flex-row gap-0.5">
              <div className="sm:w-32 shrink-0 bg-slate-100 px-3 py-2 sm:py-3 text-sm font-medium text-slate-700">{floor.name}</div>
              <div className="flex-1 flex flex-wrap gap-0.5">
                {here.length ? here.map((r) => roomCell(r.id, r.name)) : <p className="flex-1 bg-white p-3 text-sm text-slate-500">No rooms on this floor</p>}
              </div>
            </div>
          );
        })}
        {devices.some((d) => !d.roomId) && roomCell(null, 'Not in a room')}
        {floors.length === 0 && devices.length === 0 && <p className="bg-white p-5 text-sm text-slate-600">{selectedHome.limitedAccess ? 'No rooms are shared with you at the moment.' : 'Add a floor and a room in Homes & Spaces to see them here.'}</p>}
      </section>

      <dl className="flex flex-wrap gap-x-10 gap-y-5 mb-8">
        {figures.map(([label, value, note]) => (
          <div key={label}>
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="mt-0.5 font-display text-2xl font-bold tabular-nums text-slate-900">{value}</dd>
            <dd className="text-xs text-slate-500">{note}</dd>
          </div>
        ))}
      </dl>

      {canActivateScene(activeRole) && scenes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <h2 className="text-sm font-medium text-slate-700 mr-1">Scenes</h2>
          {scenes.map((s) => <Button key={s.id} size="sm" onClick={() => activateSceneById(s.id)}>{s.name}</Button>)}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <Panel
          className="xl:col-span-2"
          title="Energy use"
          actions={<SegmentedTabs ariaLabel="Time range" value={range} onChange={setRange} options={[{ value: 'today', label: 'Latest day' }, { value: 'week', label: '7 days' }, { value: 'month', label: '30 days' }]} />}
        >
          {byTime.size ? <SimpleBarChart title={range === 'today' ? 'By time' : 'By day'} unit="kWh" data={Array.from(byTime, ([label, value]) => ({ label, value }))} primaryLabel="Consumption" height={235} />
            : <p className="text-sm text-slate-500">No readings in this period.</p>}
        </Panel>
        <Panel title="Use by room" actions={link('Full report', 'energy')}>
          {byRoom.size ? <HorizontalShareList items={Array.from(byRoom, ([label, v]) => ({ label, value: v.kwh, secondaryText: perms.canViewBilling ? formatCurrency(v.cost) : undefined })).sort((a, b) => b.value - a.value)} unit="kWh" formatValue={formatKwh} />
            : <p className="text-sm text-slate-500">No readings in this period.</p>}
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel title="Recent commands" noPadding actions={link('All devices', 'devices')}>
          <ul className="divide-y divide-slate-100">
            {commands.length === 0 && <li className="p-5 text-sm text-slate-500">No commands yet.</li>}
            {commands.map((c) => (
              <li key={c.id} className="px-5 py-3 flex items-start justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{db.devices.find((d) => d.id === c.deviceId)?.name ?? 'Device'}</p>
                  <p className="text-xs text-slate-600">{c.command.replace(/_/g, ' ')}{c.command.endsWith(c.value) ? '' : ` ${c.value}`} by {c.actor}</p>
                </div>
                <div className="text-right shrink-0 text-xs"><StatusText status={c.status} /><p className="text-slate-500 tabular-nums">{c.timestamp}</p></div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={unread ? `Alerts, ${unread} unread` : 'Alerts'} noPadding actions={link('All alerts', 'alerts')}>
          <ul className="divide-y divide-slate-100">
            {alerts.length === 0 && <li className="p-5 text-sm text-slate-500">No alerts.</li>}
            {alerts.slice(0, 5).map((a) => (
              <li key={a.id} className="px-5 py-3 flex items-start justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <p className={`truncate text-slate-900 ${a.read ? '' : 'font-semibold'}`}>{a.title}</p>
                  <p className="text-xs text-slate-600 line-clamp-1">{a.message}</p>
                </div>
                <div className="text-right shrink-0 text-xs"><StatusText status={a.severity} /><p className="text-slate-500 tabular-nums">{a.timestamp}</p></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
