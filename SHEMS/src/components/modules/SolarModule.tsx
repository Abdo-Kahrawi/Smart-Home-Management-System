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
            description={`${selectedHome.name} has no sample renewable generation, inverter, or battery storage records. Switch to Maple Ridge House in the top bar to inspect sample DER telemetry.`}
          />
        </Panel>
      </div>
    );
  }

  const latestTelemetry = telemetry[telemetry.length - 1];
  const chartData = telemetry.map((t) => ({
    label: t.hourLabel,
    value: t.solarKw,
    secondaryValue: t.gridExportKw,
    tooltip: `Load ${t.loadKw} kW · Battery ${t.batterySocPct}%`,
  }));

  return (
    <div>
      <PageHeader
        title="Solar & Storage"
        subtitle="Distributed Energy Resources (DER) demo telemetry. Real inverter telemetry requires hardware/API integration."
      />

      {/* Sources + Inverter + Storage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {sources.map((src) => (
          <Panel key={src.id} title={src.name} subtitle={`Schema: EnergySource · ${src.sourceType}`}>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Status</dt>
                <dd><StatusText status={src.status} /></dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Nameplate Capacity</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">{src.capacityKw.toFixed(1)} kW</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Current Output (Demo)</dt>
                <dd className="font-mono tabular-nums font-semibold text-teal-700">{src.currentOutputKw.toFixed(2)} kW</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Today&apos;s Generation</dt>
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
          <Panel key={inv.id} title={inv.model} subtitle="Schema: Inverter">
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
                <dt className="text-slate-500">Internal Temperature</dt>
                <dd className="font-mono tabular-nums text-slate-700">{inv.temperatureC.toFixed(1)} °C</dd>
              </div>
            </dl>
          </Panel>
        ))}

        {storageUnits.map((bat) => (
          <Panel key={bat.id} title={bat.name} subtitle={`Schema: StorageUnit · ${bat.cycles} cycles`}>
            <BatteryGauge
              socPct={bat.stateOfChargePct}
              healthPct={bat.healthPct}
              capacityKwh={bat.capacityKwh}
              mode={`${bat.mode} (${bat.powerKw.toFixed(2)} kW)`}
            />
          </Panel>
        ))}
      </div>

      {/* DER Chart */}
      <Panel
        className="mb-6"
        title="Solar Generation & Grid Feed-In (Sample Day)"
        subtitle={latestTelemetry ? `Latest sample: ${latestTelemetry.solarKw} kW solar · ${latestTelemetry.gridExportKw} kW export · ${latestTelemetry.gridImportKw} kW import` : 'Fictional DER telemetry profile'}
      >
        <SimpleBarChart
          title="Hourly Solar Output vs Grid Export (Demo)"
          unit="kW"
          data={chartData}
          primaryLabel="Solar Generation"
          secondaryLabel="Grid Feed-in"
          height={240}
        />
      </Panel>

      {/* DER Telemetry Table */}
      <Panel title="DER Telemetry Log" subtitle="Schema: DerTelemetry (demo sample points)" noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Timestamp</th>
                <th className="text-right font-medium px-4 py-2.5">Solar (kW)</th>
                <th className="text-right font-medium px-4 py-2.5">Home Load (kW)</th>
                <th className="text-right font-medium px-4 py-2.5">Battery SoC</th>
                <th className="text-right font-medium px-4 py-2.5">Grid Import (kW)</th>
                <th className="text-right font-medium px-5 py-2.5">Grid Feed-in (kW)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
              {telemetry.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-2.5 text-slate-600">{t.timestamp}</td>
                  <td className="px-4 py-2.5 text-right text-teal-700 font-medium">{t.solarKw.toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-800">{t.loadKw.toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-800">{t.batterySocPct}%</td>
                  <td className="px-4 py-2.5 text-right text-slate-700">{t.gridImportKw.toFixed(2)}</td>
                  <td className="px-5 py-2.5 text-right text-emerald-700">{t.gridExportKw.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
