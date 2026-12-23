import React, { useMemo } from 'react';
import { useShems } from '../../context/ShemsContext';
import { BatteryGauge, SimpleBarChart } from '../ui/Charts';
import { EmptyState, PageHeader, Panel, StatusText } from '../ui/Primitives';

export function SolarModule() {
  const { db, selectedHome } = useShems();

  const sources = useMemo(() => db.energySources.filter((s) => s.homeId === selectedHome.id), [db.energySources, selectedHome.id]);
  const inverters = useMemo(() => db.inverters.filter((i) => i.homeId === selectedHome.id), [db.inverters, selectedHome.id]);
  const storageUnits = useMemo(() => db.storageUnits.filter((b) => b.homeId === selectedHome.id), [db.storageUnits, selectedHome.id]);
  const telemetry = useMemo(() => db.derTelemetry.filter((t) => t.homeId === selectedHome.id), [db.derTelemetry, selectedHome.id]);

  if (sources.length === 0 && storageUnits.length === 0) {
    return (
      <div>
        <PageHeader
          title="Solar & Storage"
          subtitle={`Distributed Energy Resources (DER) for ${selectedHome.name}.`}
        />
        <Panel>
          <EmptyState
            title="No solar or storage assets installed"
            description={`${selectedHome.name} has no energy sources or batteries you can see.`}
          />
        </Panel>
      </div>
    );
  }

  const chartData = telemetry.map((t) => ({ label: t.timestamp.slice(5, 16).replace(' ', ', '), value: t.generatedKwh, secondaryValue: t.feedInKwh, tooltip: `${t.storedKwh} kWh stored` }));

  return (
    <div>
      <PageHeader
        title="Solar & Storage"
        subtitle="Generation, battery and energy sent to the grid."
      />

      {/* Sources + Inverter + Storage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {sources.map((src) => (
          <Panel key={src.id} title={src.name} subtitle={src.sourceType}>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Status</dt>
                <dd><StatusText status={src.status} /></dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Peak capacity</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">{src.capacityKw.toFixed(1)} kW</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Generated, latest day</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">{src.todayGenerationKwh.toFixed(1)} kWh</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Installed Date</dt>
                <dd className="font-mono text-slate-700">{src.installedAt}</dd>
              </div>
            </dl>
          </Panel>
        ))}

        {inverters.map((inv) => (
          <Panel key={inv.id} title={inv.model} subtitle="Inverter">
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Status</dt>
                <dd><StatusText status={inv.status} /></dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Operating Mode</dt>
                <dd className="font-medium text-slate-900">{inv.mode}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Rated Capacity</dt>
                <dd className="font-mono tabular-nums text-slate-900">{inv.ratedKw.toFixed(1)} kW</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Conversion Efficiency</dt>
                <dd className="font-mono tabular-nums text-emerald-700 font-medium">{inv.efficiencyPct.toFixed(1)}%</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Grid connection</dt>
                <dd className="font-mono tabular-nums text-slate-700">{inv.gridStatus}</dd>
              </div>
            </dl>
          </Panel>
        ))}

        {storageUnits.map((bat) => (
          <Panel key={bat.id} title={bat.name} subtitle="Battery">
            <BatteryGauge
              socPct={bat.stateOfChargePct}
              health={bat.health}
              capacityKwh={bat.capacityKwh}
              mode={bat.mode}
            />
          </Panel>
        ))}
      </div>

      {/* DER Chart */}
      <Panel
        className="mb-6"
        title="Generation and energy sent to the grid"
      >
        <SimpleBarChart
          title="Per reading"
          unit="kWh"
          data={chartData}
          primaryLabel="Generated"
          secondaryLabel="Sent to grid"
          height={240}
        />
      </Panel>

      {/* DER Telemetry Table */}
      <Panel title="Telemetry" noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Timestamp</th>
                <th className="text-right font-medium px-4 py-2.5">Generated (kWh)</th>
                <th className="text-right font-medium px-4 py-2.5">Stored (kWh)</th>
                <th className="text-right font-medium px-4 py-2.5">From battery (kWh)</th>
                <th className="text-right font-medium px-5 py-2.5">Sent to grid (kWh)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
              {telemetry.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-2.5 text-slate-600">{t.timestamp}</td>
                  <td className="px-4 py-2.5 text-right text-teal-700 font-medium">{t.generatedKwh.toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-800">{t.storedKwh.toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-800">{t.dischargedKwh.toFixed(2)}</td>
                  <td className="px-5 py-2.5 text-right text-emerald-700">{t.feedInKwh.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
