import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { formatKwh, formatPower, today } from '../../lib/format';
import { canControlDevice, getPermissions } from '../../lib/permissions';
import { api, messageOf } from '../../lib/api';
import { ConnectionStatus, Device, DeviceType } from '../../types/shems';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
  Modal,
  PageHeader,
  Panel,
  SegmentedTabs,
  StatusText,
  ToggleSwitch,
} from '../ui/Primitives';

const DEVICE_TYPES: DeviceType[] = ['Light', 'AC', 'Refrigerator', 'TV', 'Plug', 'Inverter', 'Battery', 'EV Charger', 'Hub'];

interface DeviceModel {
  manufacturer: string;
  model: string;
  power_rating: string;
}
const modelKey = (m: { manufacturer: string; model: string }) => JSON.stringify([m.manufacturer, m.model]);

export function DevicesModule() {
  const { db, selectedHome, activeRole, saveRecords, applyDeviceControl, notify } = useShems();
  const perms = getPermissions(activeRole);

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [roomFilter, setRoomFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Device | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Device | null>(null);
  const [formError, setFormError] = useState('');
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [form, setForm] = useState({ name: '', serial: '', model: '', roomId: '', status: 'Online' as ConnectionStatus, firmwareVersion: '1.0' });

  useEffect(() => {
    if (!modalOpen || models.length) return;
    api<{ rows: DeviceModel[] }>('/records/device_model').then(({ rows }) => {
      setModels(rows);
      setForm((f) => ({ ...f, model: f.model || (rows[0] ? modelKey(rows[0]) : '') }));
    }).catch((error) => notify(messageOf(error), 'error'));
  }, [modalOpen, models.length, notify]);

  const rooms = useMemo(() => db.rooms.filter((r) => r.homeId === selectedHome.id), [db.rooms, selectedHome.id]);
  const homeDevices = useMemo(() => db.devices.filter((d) => d.homeId === selectedHome.id), [db.devices, selectedHome.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return homeDevices.filter((d) => {
      if (roomFilter !== 'all' && (roomFilter === 'unassigned' ? d.roomId !== null : d.roomId !== roomFilter)) return false;
      if (typeFilter !== 'all' && d.type !== typeFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (q) {
        const roomName = rooms.find((r) => r.id === d.roomId)?.name ?? '';
        const match =
          d.name.toLowerCase().includes(q) ||
          d.type.toLowerCase().includes(q) ||
          d.manufacturer.toLowerCase().includes(q) ||
          roomName.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [homeDevices, roomFilter, typeFilter, statusFilter, search, rooms]);

  const selectedDevice = useMemo(
    () => homeDevices.find((d) => d.id === selectedDeviceId) ?? null,
    [homeDevices, selectedDeviceId]
  );

  const openCreateModal = () => {
    setEditing(null);
    setFormError('');
    setForm({ name: '', serial: '', model: models[0] ? modelKey(models[0]) : '', roomId: rooms[0]?.id ?? '', status: 'Online', firmwareVersion: '1.0' });
    setModalOpen(true);
  };

  const openEditModal = (device: Device) => {
    setEditing(device);
    setFormError('');
    setForm({ name: device.name, serial: device.serialNumber, model: modelKey(device), roomId: device.roomId ?? '', status: device.status, firmwareVersion: device.firmwareVersion });
    setModalOpen(true);
  };

  const saveDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.serial.trim() || !form.model) {
      setFormError('Name, serial number and model are required.');
      return;
    }
    const [manufacturer, model] = JSON.parse(form.model) as [string, string];
    const values = { device_name: form.name.trim(), serial_number: form.serial.trim(), manufacturer, model, room_id: form.roomId || null, status: form.status, firmware_version: form.firmwareVersion.trim() };
    const saved = editing
      ? await saveRecords('Device updated', [{ type: 'update', table: 'device', key: { device_id: editing.id }, values }], `Updated ${values.device_name}.`)
      : await saveRecords('Device registered', [{ type: 'insert', table: 'device', values: { ...values, installation_date: today(), home_id: selectedHome.id } }], `Registered ${values.device_name}.`);
    if (saved) setModalOpen(false);
  };

  const confirmRemoveDevice = async () => {
    if (!deleteTarget) return;
    if (await saveRecords('Device removed', [{ type: 'delete', table: 'device', key: { device_id: deleteTarget.id } }], `Removed ${deleteTarget.name}.`)) setSelectedDeviceId(null);
    setDeleteTarget(null);
  };

  const stateSummary = (d: Device) => {
    if (!d.state.powerOn) return 'Off';
    if (d.state.brightness !== undefined) return `On · ${d.state.brightness}%`;
    if (d.state.targetTempC !== undefined) return `On · ${d.state.targetTempC}°C`;
    return 'On';
  };

  const detailReadings = selectedDevice
    ? db.energyReadings.filter((r) => r.deviceId === selectedDevice.id && r.bucket === 'month').reverse()
    : [];
  const detailHistory = selectedDevice
    ? db.deviceStateHistory.filter((h) => h.deviceId === selectedDevice.id).slice(0, 6)
    : [];

  return (
    <div>
      <PageHeader
        title="Devices"
        subtitle={`${homeDevices.length} devices in ${selectedHome.name}. Commands are recorded in the database; no physical hardware is connected.`}
        actions={
          <Button
            variant="primary"
            disabled={!perms.canManageDevices}
            title={perms.canManageDevices ? 'Register a device' : `Restricted for ${activeRole} role`}
            onClick={openCreateModal}
          >
            <Plus className="w-3.5 h-3.5" />
            Register Device
          </Button>
        }
      />

      {/* Filter Bar */}
      <Panel className="mb-5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search devices"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, type, manufacturer, or room..."
              className={`${inputClass} pl-9`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by room"
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
              className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-2 text-slate-700"
            >
              <option value="all">All Rooms</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
              <option value="unassigned">Unassigned</option>
            </select>

            <select
              aria-label="Filter by device type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-2 text-slate-700"
            >
              <option value="all">All Types</option>
              {DEVICE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>

            <select
              aria-label="Filter by connection status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-2 text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="Online">Online</option>
              <option value="Faulty">Faulty</option>
              <option value="Offline">Offline</option>
            </select>

            <SegmentedTabs
              ariaLabel="Device layout view"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'table', label: 'Table' },
                { value: 'cards', label: 'Cards' },
              ]}
            />
          </div>
        </div>
      </Panel>

      <div className={`grid gap-6 ${selectedDevice ? 'grid-cols-1 xl:grid-cols-3' : 'grid-cols-1'}`}>
        <div className={selectedDevice ? 'xl:col-span-2 min-w-0' : 'min-w-0'}>
          {filtered.length === 0 ? (
            <Panel>
              <EmptyState
                title="No devices match your filters"
                description="Try clearing the search query or switching room, type, or status filters."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch('');
                      setRoomFilter('all');
                      setTypeFilter('all');
                      setStatusFilter('all');
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </Panel>
          ) : viewMode === 'table' ? (
            <Panel noPadding>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="text-left font-medium px-5 py-2.5">Device</th>
                      <th className="text-left font-medium px-4 py-2.5">Room</th>
                      <th className="text-left font-medium px-4 py-2.5">Status</th>
                      <th className="text-left font-medium px-4 py-2.5">State</th>
                      <th className="text-right font-medium px-4 py-2.5">Power</th>
                      <th className="text-right font-medium px-5 py-2.5">Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((d) => {
                      const room = rooms.find((r) => r.id === d.roomId);
                      const allowed = canControlDevice(activeRole, d) && d.status === 'Online';
                      const isSelected = selectedDeviceId === d.id;
                      return (
                        <tr
                          key={d.id}
                          onClick={() => setSelectedDeviceId(d.id)}
                          className={`cursor-pointer transition-colors ${isSelected ? 'bg-teal-50/50' : 'hover:bg-slate-50/80'}`}
                        >
                          <td className="px-5 py-3">
                            <p className="font-medium text-slate-900">{d.name}</p>
                            <p className="text-xs text-slate-500">
                              {d.type} · {d.manufacturer} {d.model}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-slate-600 text-xs">{room?.name ?? 'Unassigned'}</td>
                          <td className="px-4 py-3 text-xs">
                            <StatusText status={d.status} />
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700 font-mono tabular-nums">{stateSummary(d)}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-slate-700">
                            {formatPower(d.state.powerWatts)}
                            <div className="text-[11px] text-slate-400">rated {formatPower(d.ratedPowerWatts)}</div>
                          </td>
                          <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <ToggleSwitch checked={d.state.powerOn} disabled={!allowed} label={`Power for ${d.name}`} onChange={(next) => applyDeviceControl(d.id, { powerOn: next })} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((d) => {
                const room = rooms.find((r) => r.id === d.roomId);
                const allowed = canControlDevice(activeRole, d) && d.status === 'Online';
                return (
                  <Panel
                    key={d.id}
                    className={selectedDeviceId === d.id ? 'border-teal-600' : ''}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setSelectedDeviceId(d.id)}
                          className="text-sm font-semibold text-slate-900 hover:text-teal-700 text-left truncate block max-w-full"
                        >
                          {d.name}
                        </button>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {d.type} · {room?.name ?? 'Unassigned'}
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={d.state.powerOn}
                        disabled={!allowed}
                        label={`Power for ${d.name}`}
                        onChange={(next) => applyDeviceControl(d.id, { powerOn: next })}
                      />
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <StatusText status={d.status} />
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-600 font-mono tabular-nums">{stateSummary(d)}</span>
                      </div>
                      <span className="font-mono tabular-nums font-medium text-slate-800">{formatPower(d.state.powerWatts)}</span>
                    </div>
                  </Panel>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail & Interactive Control Panel */}
        {selectedDevice && (
          <Panel
            title={selectedDevice.name}
            subtitle={`${selectedDevice.type} · ${selectedDevice.manufacturer} ${selectedDevice.model}`}
            actions={
              <button
                type="button"
                onClick={() => setSelectedDeviceId(null)}
                aria-label="Close device details"
                className="p-1 rounded-md text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            }
          >
            <div className="space-y-5">
              <dl className="grid grid-cols-2 gap-3 text-xs pb-4 border-b border-slate-100">
                <div>
                  <dt className="text-slate-500">Status</dt>
                  <dd className="mt-0.5"><StatusText status={selectedDevice.status} /></dd>
                </div>
                <div>
                  <dt className="text-slate-500">Network</dt>
                  <dd className="mt-0.5 text-slate-800 font-medium">{selectedDevice.connection}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Current load</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900 font-semibold">
                    {formatPower(selectedDevice.state.powerWatts)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Firmware</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-700">{selectedDevice.firmwareVersion || 'Unknown'}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Last Updated</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-700">{selectedDevice.lastUpdated}</dd>
                </div>
              </dl>

              {/* Controls */}
              <div className="space-y-4">
                <p className="text-xs font-semibold text-slate-900">Controls</p>
                {!canControlDevice(activeRole, selectedDevice) && (
                  <p className="text-xs text-amber-700">
                    {selectedDevice.capabilities.length ? `Your role (${activeRole}) can view this device but not control it.` : 'This device type cannot be controlled.'}
                  </p>
                )}
                {selectedDevice.status !== 'Online' && (
                  <p className="text-xs text-rose-700">
                    This device is {selectedDevice.status.toLowerCase()}, so it cannot receive commands.
                  </p>
                )}

                {selectedDevice.capabilities.includes('on_off') && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">Power Switch</span>
                    <ToggleSwitch
                      checked={selectedDevice.state.powerOn}
                      disabled={!canControlDevice(activeRole, selectedDevice) || selectedDevice.status !== 'Online'}
                      label="Device power switch"
                      onChange={(next) =>
                        applyDeviceControl(selectedDevice.id, { powerOn: next })
                      }
                    />
                  </div>
                )}

                {selectedDevice.capabilities.includes('brightness') && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">Brightness</span>
                      <span className="font-mono tabular-nums text-slate-700">{selectedDevice.state.brightness ?? 0}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      aria-label="Brightness slider"
                      disabled={!canControlDevice(activeRole, selectedDevice) || selectedDevice.status !== 'Online'}
                      value={selectedDevice.state.brightness ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        applyDeviceControl(selectedDevice.id, { powerOn: val > 0, brightness: val });
                      }}
                      className="w-full accent-teal-700"
                    />
                  </div>
                )}

                {selectedDevice.capabilities.includes('thermostat') && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">Target Temperature</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {selectedDevice.state.targetTempC ?? 24}°C 
                      </span>
                    </div>
                    <input
                      type="range"
                      min={16}
                      max={30}
                      step={1}
                      aria-label="Thermostat target temperature"
                      disabled={!canControlDevice(activeRole, selectedDevice) || selectedDevice.status !== 'Online'}
                      value={selectedDevice.state.targetTempC ?? 24}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        applyDeviceControl(selectedDevice.id, { powerOn: true, targetTempC: val });
                      }}
                      className="w-full accent-teal-700"
                    />
                  </div>
                )}

              </div>

              {/* Recent State History */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-900 mb-2">Recent State History</p>
                {detailHistory.length === 0 ? (
                  <p className="text-xs text-slate-500">No recorded state changes yet.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {detailHistory.map((h) => (
                      <li key={h.id} className="flex items-start justify-between gap-2">
                        <span className="text-slate-700">{h.summary}</span>
                        <span className="font-mono tabular-nums text-slate-400 shrink-0">{h.timestamp.slice(5)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Energy Readings Summary */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-900 mb-2">Latest energy readings</p>
                {detailReadings.length === 0 ? (
                  <p className="text-xs text-slate-500">No energy readings logged for this device.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs font-mono tabular-nums">
                    {detailReadings.slice(0, 4).map((r) => (
                      <li key={r.id} className="flex justify-between">
                        <span className="text-slate-500">{r.timestamp.slice(5)}</span>
                        <span className="text-slate-800">{formatKwh(r.energyKwh)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {perms.canManageDevices && (
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                  <Button size="sm" variant="secondary" onClick={() => openEditModal(selectedDevice)}>
                    Edit Device
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => setDeleteTarget(selectedDevice)}>
                    Remove
                  </Button>
                </div>
              )}
            </div>
          </Panel>
        )}
      </div>

      {/* Register / Edit Device Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Device' : 'Register Device'}
      >
        <form onSubmit={saveDevice} className="space-y-4">
          <Field label="Device Name">
            <input
              type="text"
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Patio String Lights"
            />
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Model">
              <select className={inputClass} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })}>
                {models.map((m) => <option key={modelKey(m)} value={modelKey(m)}>{m.manufacturer} {m.model} ({Number(m.power_rating)} W)</option>)}
              </select>
            </Field>
            <Field label="Serial number"><input className={inputClass} maxLength={100} value={form.serial} onChange={(e) => setForm({ ...form, serial: e.target.value })} /></Field>
            <Field label="Room">
              <select className={inputClass} value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })}>
                <option value="">No room</option>
                {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ConnectionStatus })}><option>Online</option><option>Offline</option><option>Faulty</option></select>
            </Field>
            <Field label="Firmware version"><input className={inputClass} maxLength={80} value={form.firmwareVersion} onChange={(e) => setForm({ ...form, firmwareVersion: e.target.value })} /></Field>
          </div>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">{editing ? 'Save Changes' : 'Register Device'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove device?"
        message={`Remove "${deleteTarget?.name}" ? Devices with readings or command history cannot be removed.`}
        confirmLabel="Remove"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemoveDevice}
      />
    </div>
  );
}
