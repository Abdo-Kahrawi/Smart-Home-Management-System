import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { exportToCsv, formatCurrency, formatKwh, formatPower } from '../../lib/format';
import { getPermissions } from '../../lib/permissions';
import { HorizontalShareList, SimpleBarChart } from '../ui/Charts';
import { Button, EmptyState, PageHeader, Panel, SegmentedTabs, StatusText } from '../ui/Primitives';

type TimeRange = 'today' | 'week' | 'month';
type BreakdownView = 'time' | 'room' | 'device';

export function EnergyModule() {
  const { db, selectedHome, activeRole, notify } = useShems();
  const showCost = getPermissions(activeRole).canViewBilling;
  const [range, setRange] = useState<TimeRange>('today');
  const [view, setView] = useState<BreakdownView>('time');
  const [roomFilter, setRoomFilter] = useState('all');

  const rooms = useMemo(() => db.rooms.filter((r) => r.homeId === selectedHome.id), [db.rooms, selectedHome.id]);
  const devices = useMemo(() => db.devices.filter((d) => d.homeId === selectedHome.id), [db.devices, selectedHome.id]);
  const meters = useMemo(() => db.energyMeters.filter((m) => m.homeId === selectedHome.id), [db.energyMeters, selectedHome.id]);

  const readings = useMemo(() => {
    return db.energyReadings.filter((r) => {
      if (r.homeId !== selectedHome.id) return false;
      if (r.bucket !== range) return false;
      if (roomFilter !== 'all' && r.roomId !== roomFilter) return false;
      return true;
    });
  }, [db.energyReadings, selectedHome.id, range, roomFilter]);

  const totalKwh = readings.reduce((s, r) => s + r.energyKwh, 0);
  const totalCost = readings.reduce((s, r) => s + r.costUsd, 0);
  const avgPower = readings.length > 0 ? readings.reduce((s, r) => s + r.avgPowerWatts, 0) / readings.length : 0;

  const byRoom = useMemo(() => {
    const map = new Map<string, { kwh: number; cost: number }>();
    for (const r of readings) {
      const key = r.roomId ?? 'unassigned';
      const cur = map.get(key) ?? { kwh: 0, cost: 0 };
      map.set(key, { kwh: cur.kwh + r.energyKwh, cost: cur.cost + r.costUsd });
    }
    return Array.from(map.entries())
      .map(([roomId, val]) => ({
        label: rooms.find((rm) => rm.id === roomId)?.name ?? 'Unassigned',
        value: val.kwh,
        secondaryText: showCost ? formatCurrency(val.cost) : undefined,
      }))
      .sort((a, b) => b.value - a.value);
  }, [readings, rooms, showCost]);

  const byDevice = useMemo(() => {
    const map = new Map<string, { kwh: number; cost: number }>();
    for (const r of readings) {
      const cur = map.get(r.deviceId) ?? { kwh: 0, cost: 0 };
      map.set(r.deviceId, { kwh: cur.kwh + r.energyKwh, cost: cur.cost + r.costUsd });
    }
    return Array.from(map.entries())
      .map(([deviceId, val]) => {
        const dev = devices.find((d) => d.id === deviceId);
        return {
          label: dev?.name ?? deviceId,
          sublabel: dev?.type,
          value: val.kwh,
          secondaryText: showCost ? formatCurrency(val.cost) : undefined,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [readings, devices, showCost]);

  const chartSeries = useMemo(() => {
    if (view === 'room') {
      return byRoom.map((r) => ({ label: r.label, value: r.value, tooltip: r.secondaryText }));
    }
    if (view === 'device') {
      return byDevice.slice(0, 8).map((d) => ({ label: d.label, value: d.value, tooltip: d.secondaryText }));
    }
    const totals = new Map<string, number>();
    for (const r of readings) {
      const label = range === 'today' ? r.timestamp.slice(11, 16) : r.timestamp.slice(5, 10);
      totals.set(label, (totals.get(label) ?? 0) + r.energyKwh);
    }
    return Array.from(totals, ([label, value]) => ({ label, value, tooltip: undefined }));
  }, [view, byRoom, byDevice, readings, devices, range]);

  const handleExportCsv = () => {
    if (readings.length === 0) {
      notify('No readings to export for the current filters.', 'warning');
      return;
    }
    const headers = ['Timestamp', 'Period', 'Room', 'Device', 'Energy (kWh)', 'Power (W)', ...(showCost ? ['Estimated cost (EGP)'] : [])];
    const rows = readings.map((r) => [
      r.timestamp,
      r.bucket,
      rooms.find((rm) => rm.id === r.roomId)?.name ?? 'Unassigned',
      devices.find((d) => d.id === r.deviceId)?.name ?? r.deviceId,
      r.energyKwh.toFixed(4),
      r.avgPowerWatts,
      ...(showCost ? [r.costUsd.toFixed(2)] : []),
    ]);
    exportToCsv(`shems-energy-${selectedHome.id}-${range}.csv`, headers, rows);
    notify(`Exported ${readings.length} readings to CSV.`);
  };

  return (
    <div>
      <PageHeader
        title="Energy Monitoring & Reports"
        subtitle={`Meters and device readings for ${selectedHome.name}.`}
        actions={
          <Button variant="primary" onClick={handleExportCsv}>
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        }
      />

      {meters.length > 0 && <div className="bg-white border border-slate-200 rounded-lg mb-6">
        <div className="px-5 py-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Energy meters</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          {meters.map((m) => (
            <div key={m.id} className="p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">{m.meterType}</span>
                <StatusText status={m.status} />
              </div>
              <p className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
                {m.latestReadingKwh.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kWh
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 font-mono">
                {m.serialNumber}, read {m.lastReadAt}
              </p>
            </div>
          ))}
        </div>
      </div>}

      {/* Filters & Chart */}
      <Panel
        className="mb-6"
        title="Consumption Analysis"
        subtitle={`${formatKwh(totalKwh)} total${showCost ? ` · ${formatCurrency(totalCost)} estimated` : ''} · ${formatPower(avgPower)} average device load`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter energy report by room"
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
              className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-700"
            >
              <option value="all">All Rooms</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <SegmentedTabs
              ariaLabel="Energy report period"
              value={range}
              onChange={setRange}
              options={[
                { value: 'today', label: 'Latest day' },
                { value: 'week', label: '7 days' },
                { value: 'month', label: '30 days' },
              ]}
            />
            <SegmentedTabs
              ariaLabel="Breakdown dimension"
              value={view}
              onChange={setView}
              options={[
                { value: 'time', label: 'By Time' },
                { value: 'room', label: 'By Room' },
                { value: 'device', label: 'By Device' },
              ]}
            />
          </div>
        }
      >
        {chartSeries.length === 0 ? (
          <EmptyState title="No readings for filter" description="Select another room or time range to see energy use." />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2">
              <SimpleBarChart
                title={`Energy use ${view === 'time' ? (range === 'today' ? 'by time' : 'by day') : view === 'room' ? 'by room' : 'by device'}`}
                unit="kWh"
                data={chartSeries}
                primaryLabel="Energy"
                height={240}
              />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-slate-800 mb-3">
                {view === 'device' ? 'Device Share' : 'Room Share'}
              </h3>
              <HorizontalShareList
                items={view === 'device' ? byDevice : byRoom}
                unit="kWh"
                formatValue={(v) => formatKwh(v)}
              />
            </div>
          </div>
        )}
      </Panel>

      {/* Readings Table */}
      <Panel title="Readings" noPadding>
        {readings.length === 0 ? (
          <EmptyState title="No readings found" description="Try choosing All Rooms or another period." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Timestamp</th>
                  <th className="text-left font-medium px-4 py-2.5">Device</th>
                  <th className="text-left font-medium px-4 py-2.5">Room</th>
                  <th className="text-right font-medium px-4 py-2.5">Avg Power</th>
                  <th className="text-right font-medium px-4 py-2.5">Energy</th>
                  {showCost && <th className="text-right font-medium px-5 py-2.5">Est. cost</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {readings.map((r) => {
                  const dev = devices.find((d) => d.id === r.deviceId);
                  const room = rooms.find((rm) => rm.id === r.roomId);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-2.5 font-mono tabular-nums text-xs text-slate-600">{r.timestamp}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{dev?.name ?? r.deviceId}</td>
                      <td className="px-4 py-2.5 text-slate-600 text-xs">{room?.name ?? 'Unassigned'}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-xs text-slate-700">{formatPower(r.avgPowerWatts)}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-xs text-slate-900 font-medium">{formatKwh(r.energyKwh)}</td>
                      {showCost && <td className="px-5 py-2.5 text-right font-mono tabular-nums text-xs text-slate-900">{formatCurrency(r.costUsd)}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
