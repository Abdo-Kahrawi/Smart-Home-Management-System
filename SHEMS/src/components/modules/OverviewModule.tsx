import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { formatCurrency, formatKwh, formatPower } from '../../lib/format';
import { canActivateScene } from '../../lib/permissions';
import { HorizontalShareList, SimpleBarChart } from '../ui/Charts';
import { Button, PageHeader, Panel, SegmentedTabs, StatusText } from '../ui/Primitives';

type TimeRange = 'today' | 'week' | 'month';

export function OverviewModule() {
  const { db, selectedHome, activeRole, setActiveModule, activateSceneById } = useShems();
  const [range, setRange] = useState<TimeRange>('today');

  const homeDevices = useMemo(
    () => db.devices.filter((d) => d.homeId === selectedHome.id),
    [db.devices, selectedHome.id]
  );
  const homeRooms = useMemo(
    () => db.rooms.filter((r) => r.homeId === selectedHome.id),
    [db.rooms, selectedHome.id]
  );
  const homeAlerts = useMemo(
    () => db.alerts.filter((a) => a.homeId === selectedHome.id),
    [db.alerts, selectedHome.id]
  );
  const homeScenes = useMemo(
    () => db.scenes.filter((s) => s.homeId === selectedHome.id),
    [db.scenes, selectedHome.id]
  );
  const homeSources = useMemo(
    () => db.energySources.filter((s) => s.homeId === selectedHome.id),
    [db.energySources, selectedHome.id]
  );
  const homeTelemetry = useMemo(
    () => db.derTelemetry.filter((t) => t.homeId === selectedHome.id),
    [db.derTelemetry, selectedHome.id]
  );
  const homeReadings = useMemo(
    () => db.energyReadings.filter((r) => r.homeId === selectedHome.id),
    [db.energyReadings, selectedHome.id]
  );
  const homeCommands = useMemo(
    () => db.deviceCommands.filter((c) => c.homeId === selectedHome.id).slice(0, 6),
    [db.deviceCommands, selectedHome.id]
  );

  const currentPowerW = homeDevices.reduce((sum, d) => sum + (d.status === 'Offline' ? 0 : d.state.powerWatts), 0);
  const onlineCount = homeDevices.filter((d) => d.status === 'Online').length;
  const offlineCount = homeDevices.filter((d) => d.status !== 'Online').length;
  const unreadAlerts = homeAlerts.filter((a) => !a.read).length;

  const todayReadings = homeReadings.filter((r) => r.bucket === 'today');
  const todayKwh = todayReadings.reduce((sum, r) => sum + r.energyKwh, 0);
  const todayCost = todayReadings.reduce((sum, r) => sum + r.costUsd, 0);
  const solarOutputKw = homeSources.reduce((sum, s) => sum + s.currentOutputKw, 0);
  const hasSolar = homeSources.length > 0;

  const chartData = useMemo(() => {
    const scale = selectedHome.id === 'home-maple' ? 1 : 0.42;
    if (range === 'today') {
      if (homeTelemetry.length > 0) {
        return homeTelemetry.map((t) => ({
          label: t.hourLabel,
          value: t.loadKw,
          secondaryValue: hasSolar ? t.solarKw : undefined,
          tooltip: hasSolar ? `Battery ${t.batterySocPct}%` : undefined,
        }));
      }
      return [
        { label: '06:00', value: 0.9 * scale },
        { label: '09:00', value: 1.4 * scale },
        { label: '12:00', value: 1.1 * scale },
        { label: '15:00', value: 1.3 * scale },
        { label: '18:00', value: 2.1 * scale },
        { label: '21:00', value: 1.6 * scale },
      ];
    }
    if (range === 'week') {
      return [
        { label: 'Mon', value: 24.8 * scale, secondaryValue: hasSolar ? 12.1 : undefined },
        { label: 'Tue', value: 22.4 * scale, secondaryValue: hasSolar ? 14.4 : undefined },
        { label: 'Wed', value: 26.1 * scale, secondaryValue: hasSolar ? 9.8 : undefined },
        { label: 'Thu', value: 21.9 * scale, secondaryValue: hasSolar ? 15.6 : undefined },
        { label: 'Fri', value: 25.0 * scale, secondaryValue: hasSolar ? 13.2 : undefined },
        { label: 'Sat', value: 28.3 * scale, secondaryValue: hasSolar ? 16.0 : undefined },
        { label: 'Sun', value: 25.1 * scale, secondaryValue: hasSolar ? 14.8 : undefined },
      ];
    }
    return [
      { label: 'Wk 1', value: 158 * scale, secondaryValue: hasSolar ? 82 : undefined },
      { label: 'Wk 2', value: 164 * scale, secondaryValue: hasSolar ? 76 : undefined },
      { label: 'Wk 3', value: 152 * scale, secondaryValue: hasSolar ? 94 : undefined },
      { label: 'Wk 4', value: 172 * scale, secondaryValue: hasSolar ? 88 : undefined },
    ];
  }, [range, selectedHome.id, homeTelemetry, hasSolar]);

  const roomBreakdown = useMemo(() => {
    const bucketReadings = homeReadings.filter((r) => r.bucket === range);
    const map = new Map<string, { kwh: number; cost: number }>();
    for (const r of bucketReadings) {
      const key = r.roomId ?? 'unassigned';
      const cur = map.get(key) ?? { kwh: 0, cost: 0 };
      map.set(key, { kwh: cur.kwh + r.energyKwh, cost: cur.cost + r.costUsd });
    }
    return Array.from(map.entries())
      .map(([roomId, vals]) => {
        const room = homeRooms.find((rm) => rm.id === roomId);
        return {
          label: room?.name ?? 'Unassigned',
          value: vals.kwh,
          secondaryText: formatCurrency(vals.cost),
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [homeReadings, homeRooms, range]);

  const plan = db.billPlans.find((p) => p.homeId === selectedHome.id);

  return (
    <div>
      <PageHeader
        title={selectedHome.name}
        subtitle={`${selectedHome.address} · Demo/sample data · Active role: ${activeRole} · Currency: ${selectedHome.currency}`}
        actions={
          <Button variant="primary" onClick={() => setActiveModule('devices')}>
            Manage Devices
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        }
      />

      {/* Summary KPI Grid — single flat elevation with hairline dividers */}
      <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 lg:grid-cols-6 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 mb-6">
        <div className="p-4 border-r lg:border-r-0 border-slate-200">
          <p className="text-xs text-slate-500">Current Power</p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatPower(currentPowerW)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Sample live load</p>
        </div>

        <div className="p-4">
          <p className="text-xs text-slate-500">Today&apos;s Use</p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatKwh(todayKwh)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">{plan?.rateType ?? 'Tariff'} demo meter</p>
        </div>

        <div className="p-4 border-r lg:border-r-0 border-slate-200">
          <p className="text-xs text-slate-500">Estimated Cost</p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatCurrency(todayCost)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Today (sample USD)</p>
        </div>

        <div className="p-4">
          <p className="text-xs text-slate-500">Devices</p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {onlineCount} <span className="text-sm font-normal text-slate-400">/ {homeDevices.length}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {offlineCount > 0 ? `${offlineCount} offline / degraded` : 'All online'}
          </p>
        </div>

        <div className="p-4 border-r lg:border-r-0 border-slate-200">
          <p className="text-xs text-slate-500">Solar Output</p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {hasSolar ? `${solarOutputKw.toFixed(2)} kW` : 'N/A'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {hasSolar ? `${homeSources[0].todayGenerationKwh.toFixed(1)} kWh today` : 'No PV installed'}
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-slate-500">Active Alerts</p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {unreadAlerts}
          </p>
          <button
            type="button"
            onClick={() => setActiveModule('alerts')}
            className="mt-0.5 text-[11px] font-medium text-teal-700 hover:underline"
          >
            {unreadAlerts > 0 ? 'Review unread' : 'View alert log'}
          </button>
        </div>
      </div>

      {/* Main Chart + Room Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <Panel
          className="xl:col-span-2"
          title="Energy Consumption Trend"
          subtitle="All values shown are fictional demonstration readings."
          actions={
            <SegmentedTabs
              ariaLabel="Select consumption time range"
              value={range}
              onChange={setRange}
              options={[
                { value: 'today', label: 'Today' },
                { value: 'week', label: 'Week' },
                { value: 'month', label: 'Month' },
              ]}
            />
          }
        >
          <SimpleBarChart
            title={range === 'today' ? 'Power Load Profile (Demo)' : `Total Energy (${range === 'week' ? '7 Days' : '4 Weeks'}, Demo)`}
            unit={range === 'today' ? 'kW' : 'kWh'}
            data={chartData}
            primaryLabel="Consumption"
            secondaryLabel={hasSolar ? 'Solar PV' : undefined}
            height={235}
          />
        </Panel>

        <Panel
          title="Usage by Room"
          subtitle={`Breakdown for ${range} (demo kWh & cost)`}
          actions={
            <button
              type="button"
              onClick={() => setActiveModule('energy')}
              className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap"
            >
              Full report
            </button>
          }
        >
          <HorizontalShareList
            items={roomBreakdown}
            unit="kWh"
            formatValue={(v) => formatKwh(v)}
          />
        </Panel>
      </div>

      {/* Quick Scenes */}
      <div className="mb-6">
        <Panel
          title="Quick Scene Activation"
          subtitle="Activates local demo device states for this home."
          actions={
            <button
              type="button"
              onClick={() => setActiveModule('schedules')}
              className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap"
            >
              Schedules & Scenes
            </button>
          }
        >
          <div className="flex flex-wrap gap-2">
            {homeScenes.map((scene) => {
              const allowed = canActivateScene(activeRole, scene.presetKey);
              return (
                <Button
                  key={scene.id}
                  variant="secondary"
                  size="sm"
                  disabled={!allowed}
                  title={allowed ? `Activate ${scene.name} (demo)` : `Restricted for ${activeRole} role`}
                  onClick={() => activateSceneById(scene.id)}
                >
                  {scene.name}
                </Button>
              );
            })}
          </div>
        </Panel>
      </div>

      {/* Recent Device Activity & Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel
          title="Recent Device Activity"
          subtitle="Simulated commands recorded locally"
          noPadding
          actions={
            <button
              type="button"
              onClick={() => setActiveModule('devices')}
              className="text-xs font-medium text-teal-700 hover:underline"
            >
              All devices
            </button>
          }
        >
          {homeCommands.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No recent device activity for this home.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {homeCommands.map((cmd) => {
                const dev = db.devices.find((d) => d.id === cmd.deviceId);
                return (
                  <li key={cmd.id} className="px-5 py-3 flex items-start justify-between gap-4 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {dev?.name ?? cmd.deviceId}
                      </p>
                      <p className="text-slate-600 mt-0.5">
                        {cmd.command.replace(/_/g, ' ')} · {cmd.value} · {cmd.actor}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <StatusText status={cmd.status} />
                      <p className="text-slate-400 font-mono tabular-nums mt-0.5">{cmd.timestamp}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel
          title="Recent Alerts"
          subtitle="Sample system, tariff, and device alerts"
          noPadding
          actions={
            <button
              type="button"
              onClick={() => setActiveModule('alerts')}
              className="text-xs font-medium text-teal-700 hover:underline"
            >
              Open alerts
            </button>
          }
        >
          {homeAlerts.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No alerts recorded for this home.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {homeAlerts.slice(0, 5).map((alert) => (
                <li key={alert.id} className="px-5 py-3 flex items-start justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusText status={alert.severity} />
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-medium text-slate-900 truncate">{alert.title}</span>
                    </div>
                    <p className="text-slate-600 mt-0.5 line-clamp-1">{alert.message}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-slate-500">{alert.read ? 'Read' : 'Unread'}</span>
                    <p className="text-slate-400 font-mono tabular-nums mt-0.5">{alert.timestamp}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
