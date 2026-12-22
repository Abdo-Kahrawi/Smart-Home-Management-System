import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { createId, formatCurrency, nowTimestamp } from '../../lib/format';
import { getPermissions } from '../../lib/permissions';
import { DeviceMaintenance, FirmwareUpdate, MaintenanceStatus } from '../../types/shems';
import {
  Button,
  EmptyState,
  Field,
  inputClass,
  Modal,
  PageHeader,
  Panel,
  SegmentedTabs,
  StatusText,
} from '../ui/Primitives';

export function MaintenanceModule() {
  const { db, selectedHome, activeRole, updateDb, addAuditLog, notify } = useShems();
  const perms = getPermissions(activeRole);
  const [tab, setTab] = useState<'maintenance' | 'firmware'>('maintenance');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DeviceMaintenance | null>(null);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    deviceId: '',
    maintenanceType: 'Inspection' as DeviceMaintenance['maintenanceType'],
    description: '',
    scheduledDate: '2027-01-10',
    costUsd: '95',
    technician: 'Ravi Nair',
    status: 'Scheduled' as MaintenanceStatus,
  });

  const devices = useMemo(() => db.devices.filter((d) => d.homeId === selectedHome.id), [db.devices, selectedHome.id]);
  const jobs = useMemo(() => db.maintenanceJobs.filter((m) => m.homeId === selectedHome.id), [db.maintenanceJobs, selectedHome.id]);
  const firmware = useMemo(() => db.firmwareUpdates.filter((f) => f.homeId === selectedHome.id), [db.firmwareUpdates, selectedHome.id]);

  const openCreate = () => {
    setEditing(null);
    setFormError('');
    setForm({
      deviceId: devices[0]?.id ?? '',
      maintenanceType: 'Inspection',
      description: '',
      scheduledDate: '2027-01-10',
      costUsd: '95',
      technician: 'Ravi Nair',
      status: 'Scheduled',
    });
    setModalOpen(true);
  };

  const openEdit = (job: DeviceMaintenance) => {
    setEditing(job);
    setFormError('');
    setForm({
      deviceId: job.deviceId,
      maintenanceType: job.maintenanceType,
      description: job.description,
      scheduledDate: job.scheduledDate,
      costUsd: String(job.costUsd),
      technician: job.technician,
      status: job.status,
    });
    setModalOpen(true);
  };

  const saveJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.deviceId || !form.description.trim()) {
      setFormError('Device and job description are required.');
      return;
    }
    const costUsd = Math.max(0, Number(form.costUsd) || 0);
    const completedDate = form.status === 'Completed' ? new Date().toISOString().slice(0, 10) : null;
    if (editing) {
      updateDb((prev) => ({
        ...prev,
        maintenanceJobs: prev.maintenanceJobs.map((j) =>
          j.id === editing.id
            ? { ...j, ...form, costUsd, description: form.description.trim(), completedDate: completedDate ?? j.completedDate }
            : j
        ),
      }));
      addAuditLog({ actionType: 'Maintenance Updated', entity: form.maintenanceType, details: `Status set to ${form.status}`, status: 'Success' });
      notify('Maintenance record updated.');
    } else {
      const job: DeviceMaintenance = {
        id: createId('mnt'),
        homeId: selectedHome.id,
        deviceId: form.deviceId,
        maintenanceType: form.maintenanceType,
        description: form.description.trim(),
        scheduledDate: form.scheduledDate,
        completedDate,
        costUsd,
        technician: form.technician.trim() || 'Assigned Installer',
        status: form.status,
      };
      updateDb((prev) => ({ ...prev, maintenanceJobs: [job, ...prev.maintenanceJobs] }));
      addAuditLog({ actionType: 'Maintenance Scheduled', entity: job.maintenanceType, details: job.description, status: 'Success' });
      notify('Added demo maintenance job.');
    }
    setModalOpen(false);
  };

  const simulateFirmwareUpdate = (fw: FirmwareUpdate) => {
    const ts = nowTimestamp();
    const dev = devices.find((d) => d.id === fw.deviceId);
    if (dev?.status === 'Offline') {
      updateDb((prev) => ({
        ...prev,
        firmwareUpdates: prev.firmwareUpdates.map((f) =>
          f.id === fw.id ? { ...f, status: 'Failed', lastAttemptAt: ts, resultNote: 'Device unreachable (offline in demo data).' } : f
        ),
      }));
      notify(`Firmware update simulated failure: ${dev.name} is offline.`, 'warning');
      return;
    }

    updateDb((prev) => ({
      ...prev,
      firmwareUpdates: prev.firmwareUpdates.map((f) =>
        f.id === fw.id
          ? { ...f, currentVersion: f.targetVersion, status: 'Up to Date', lastAttemptAt: ts, resultNote: 'Simulated install completed successfully.' }
          : f
      ),
      devices: prev.devices.map((d) =>
        d.id === fw.deviceId ? { ...d, firmwareVersion: fw.targetVersion, lastUpdated: ts } : d
      ),
    }));
    addAuditLog({
      actionType: 'Firmware Update (Demo)',
      entity: dev?.name ?? fw.deviceId,
      details: `Simulated update ${fw.currentVersion} → ${fw.targetVersion}`,
      status: 'Demo Note',
    });
    notify(`Simulated firmware update to v${fw.targetVersion} for ${dev?.name ?? fw.deviceId}.`, 'success');
  };

  return (
    <div>
      <PageHeader
        title="Maintenance & Firmware"
        subtitle={`Track device servicing records and simulated firmware rollout status for ${selectedHome.name}.`}
        actions={
          tab === 'maintenance' ? (
            <Button
              variant="primary"
              disabled={!perms.canManageMaintenance || devices.length === 0}
              title={perms.canManageMaintenance ? 'Schedule maintenance job' : `Restricted for ${activeRole} role`}
              onClick={openCreate}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Maintenance Job
            </Button>
          ) : undefined
        }
      />

      <div className="mb-5">
        <SegmentedTabs
          ariaLabel="Maintenance and firmware tabs"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'maintenance', label: 'Maintenance Jobs', count: jobs.length },
            { value: 'firmware', label: 'Firmware Updates', count: firmware.length },
          ]}
        />
      </div>

      {tab === 'maintenance' ? (
        <Panel title="Device Maintenance Records" subtitle="Schema: DeviceMaintenance" noPadding>
          {jobs.length === 0 ? (
            <EmptyState title="No maintenance records" description="Add a demo inspection, calibration, filter replacement, or repair job." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="text-left font-medium px-5 py-2.5">Device / Job</th>
                    <th className="text-left font-medium px-4 py-2.5">Type</th>
                    <th className="text-left font-medium px-4 py-2.5">Scheduled</th>
                    <th className="text-left font-medium px-4 py-2.5">Completed</th>
                    <th className="text-right font-medium px-4 py-2.5">Cost (USD)</th>
                    <th className="text-left font-medium px-4 py-2.5">Status</th>
                    {perms.canManageMaintenance && <th className="text-right font-medium px-5 py-2.5">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.map((job) => {
                    const dev = devices.find((d) => d.id === job.deviceId);
                    return (
                      <tr key={job.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <p className="font-medium text-slate-900">{dev?.name ?? job.deviceId}</p>
                          <p className="text-xs text-slate-500">{job.description} · {job.technician}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">{job.maintenanceType}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-600">{job.scheduledDate}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-600">{job.completedDate ?? '—'}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-slate-900">{formatCurrency(job.costUsd)}</td>
                        <td className="px-4 py-3 text-xs"><StatusText status={job.status} /></td>
                        {perms.canManageMaintenance && (
                          <td className="px-5 py-3 text-right">
                            <button type="button" onClick={() => openEdit(job)} className="text-xs font-medium text-teal-700 hover:underline">
                              Edit
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : (
        <Panel title="Firmware Version & Update History" subtitle="Schema: FirmwareUpdate (simulated rollout only)" noPadding>
          {firmware.length === 0 ? (
            <EmptyState title="No firmware entries" description="No firmware update records exist for this home." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="text-left font-medium px-5 py-2.5">Device</th>
                    <th className="text-left font-medium px-4 py-2.5">Version</th>
                    <th className="text-left font-medium px-4 py-2.5">Status</th>
                    <th className="text-left font-medium px-4 py-2.5">Last Attempt / Note</th>
                    <th className="text-right font-medium px-5 py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {firmware.map((fw) => {
                    const dev = devices.find((d) => d.id === fw.deviceId);
                    const needsUpdate = fw.currentVersion !== fw.targetVersion;
                    return (
                      <tr key={fw.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <p className="font-medium text-slate-900">{dev?.name ?? fw.deviceId}</p>
                          <p className="text-xs text-slate-500">{fw.releaseNotes}</p>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                          v{fw.currentVersion}
                          {needsUpdate && <span className="text-teal-700"> → v{fw.targetVersion}</span>}
                        </td>
                        <td className="px-4 py-3 text-xs"><StatusText status={fw.status} /></td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <span className="font-mono text-slate-400">{fw.lastAttemptAt ?? 'Never'}</span>
                          <p className="mt-0.5">{fw.resultNote}</p>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          {needsUpdate ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={!perms.canManageFirmware}
                              onClick={() => simulateFirmwareUpdate(fw)}
                            >
                              Simulate Update
                            </Button>
                          ) : (
                            <span className="text-xs text-slate-400">Current</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Maintenance Job' : 'Schedule Maintenance Job'}>
        <form onSubmit={saveJob} className="space-y-4">
          <Field label="Device">
            <select className={inputClass} value={form.deviceId} onChange={(e) => setForm({ ...form, deviceId: e.target.value })}>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Maintenance Type">
              <select
                className={inputClass}
                value={form.maintenanceType}
                onChange={(e) => setForm({ ...form, maintenanceType: e.target.value as DeviceMaintenance['maintenanceType'] })}
              >
                {['Inspection', 'Calibration', 'Filter Replacement', 'Repair', 'Cleaning'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MaintenanceStatus })}>
                {['Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea rows={2} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe servicing work" />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Scheduled Date">
              <input type="date" className={inputClass} value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} />
            </Field>
            <Field label="Cost (USD)">
              <input type="number" min={0} step="0.01" className={inputClass} value={form.costUsd} onChange={(e) => setForm({ ...form, costUsd: e.target.value })} />
            </Field>
            <Field label="Technician">
              <input type="text" className={inputClass} value={form.technician} onChange={(e) => setForm({ ...form, technician: e.target.value })} />
            </Field>
          </div>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Job</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
