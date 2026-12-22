import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { createId, formatKwh, formatPower, nowTimestamp } from '../../lib/format';
import { canControlDevice, getPermissions } from '../../lib/permissions';
import { ConnectionStatus, Device, DeviceCapability, DeviceType } from '../../types/shems';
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

const DEVICE_TYPES: DeviceType[] = [
  'Smart Light',
  'Dimmer Switch',
  'Thermostat',
  'Smart Plug',
  'EV Charger',
  'Heat Pump',
  'Smart Lock',
  'Appliance',
  'Smart Blind',
  'Solar Sensor',
];

function defaultCapabilitiesForType(type: DeviceType): DeviceCapability[] {
  if (type === 'Smart Light') return ['on_off', 'brightness'];
  if (type === 'Dimmer Switch' || type === 'Smart Blind') return ['on_off', 'dimmer'];
  if (type === 'Thermostat' || type === 'Heat Pump') return ['on_off', 'thermostat'];
  if (type === 'Smart Lock') return ['lock'];
  if (type === 'EV Charger') return ['on_off', 'ev_current'];
  return ['on_off'];
}

export function DevicesModule() {
  const { db, selectedHome, activeRole, updateDb, applyDeviceControl, addAuditLog, notify } = useShems();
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
  const [form, setForm] = useState({
    name: '',
    manufacturer: '',
    model: '',
    type: 'Smart Light' as DeviceType,
    roomId: '',
    hubId: '',
    status: 'Online' as ConnectionStatus,
    ratedPowerWatts: '60',
    firmwareVersion: '1.0.0',
  });

  const rooms = useMemo(() => db.rooms.filter((r) => r.homeId === selectedHome.id), [db.rooms, selectedHome.id]);
  const hubs = useMemo(() => db.hubs.filter((h) => h.homeId === selectedHome.id), [db.hubs, selectedHome.id]);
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
    setForm({
      name: '',
      manufacturer: 'Lumio',
      model: '',
      type: 'Smart Light',
      roomId: rooms[0]?.id ?? '',
      hubId: hubs[0]?.id ?? '',
      status: 'Online',
      ratedPowerWatts: '60',
      firmwareVersion: '1.0.0',
    });
    setModalOpen(true);
  };

  const openEditModal = (device: Device) => {
    setEditing(device);
    setFormError('');
    setForm({
      name: device.name,
      manufacturer: device.manufacturer,
      model: device.model,
      type: device.type,
      roomId: device.roomId ?? '',
      hubId: device.hubId,
      status: device.status,
      ratedPowerWatts: String(device.ratedPowerWatts),
      firmwareVersion: device.firmwareVersion,
    });
    setModalOpen(true);
  };

  const saveDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Device name is required.');
      return;
    }
    const watts = Math.max(1, Number(form.ratedPowerWatts) || 10);
    const ts = nowTimestamp();
    if (editing) {
      updateDb((prev) => ({
        ...prev,
        devices: prev.devices.map((d) =>
          d.id === editing.id
            ? {
                ...d,
                name: form.name.trim(),
                manufacturer: form.manufacturer.trim() || 'Generic',
                model: form.model.trim() || 'STD-1',
                type: form.type,
                roomId: form.roomId || null,
                hubId: form.hubId || d.hubId,
                status: form.status,
                ratedPowerWatts: watts,
                firmwareVersion: form.firmwareVersion.trim() || '1.0.0',
                capabilities: d.type === form.type ? d.capabilities : defaultCapabilitiesForType(form.type),
                lastUpdated: ts,
              }
            : d
        ),
      }));
      addAuditLog({ actionType: 'Device Updated', entity: form.name.trim(), details: `Updated metadata (${form.type})`, status: 'Success' });
      notify(`Updated "${form.name.trim()}" in demo registry.`);
    } else {
      const caps = defaultCapabilitiesForType(form.type);
      const newDev: Device = {
        id: createId('dev'),
        homeId: selectedHome.id,
        roomId: form.roomId || null,
        hubId: form.hubId || hubs[0]?.id || 'hub-m-1',
        name: form.name.trim(),
        manufacturer: form.manufacturer.trim() || 'Generic',
        model: form.model.trim() || 'DEMO-1',
        type: form.type,
        capabilities: caps,
        status: form.status,
        ratedPowerWatts: watts,
        firmwareVersion: form.firmwareVersion.trim() || '1.0.0',
        latestFirmwareVersion: form.firmwareVersion.trim() || '1.0.0',
        state: {
          powerOn: false,
          powerWatts: 0,
          ...(caps.includes('brightness') ? { brightness: 60 } : {}),
          ...(caps.includes('dimmer') ? { dimmerLevel: 50 } : {}),
          ...(caps.includes('thermostat') ? { targetTempC: 21, currentTempC: 20 } : {}),
          ...(caps.includes('lock') ? { locked: true, powerOn: true } : {}),
          ...(caps.includes('ev_current') ? { evCurrentAmps: 16 } : {}),
        },
        lastUpdated: ts,
      };
      updateDb((prev) => ({ ...prev, devices: [newDev, ...prev.devices] }));
      addAuditLog({ actionType: 'Device Registered', entity: newDev.name, details: `Added ${newDev.type} (${watts} W rated)`, status: 'Success' });
      notify(`Registered "${newDev.name}" (demo device only).`);
    }
    setModalOpen(false);
  };

  const confirmRemoveDevice = () => {
    if (!deleteTarget) return;
    updateDb((prev) => ({
      ...prev,
      devices: prev.devices.filter((d) => d.id !== deleteTarget.id),
    }));
    addAuditLog({ actionType: 'Device Removed', entity: deleteTarget.name, details: 'Removed from local demo inventory', status: 'Success' });
    if (selectedDeviceId === deleteTarget.id) setSelectedDeviceId(null);
    notify(`Removed "${deleteTarget.name}".`);
    setDeleteTarget(null);
  };

  const stateSummary = (d: Device) => {
    if (d.capabilities.includes('lock')) return d.state.locked ? 'Locked' : 'Unlocked';
    if (!d.state.powerOn) return 'Off';
    if (d.state.brightness !== undefined) return `On · ${d.state.brightness}%`;
    if (d.state.dimmerLevel !== undefined) return `On · ${d.state.dimmerLevel}%`;
    if (d.state.targetTempC !== undefined) return `On · Target ${d.state.targetTempC}°C`;
    if (d.state.evCurrentAmps !== undefined) return `Charging · ${d.state.evCurrentAmps} A`;
    return 'On';
  };

  const detailReadings = selectedDevice
    ? db.energyReadings.filter((r) => r.deviceId === selectedDevice.id)
    : [];
  const detailHistory = selectedDevice
    ? db.deviceStateHistory.filter((h) => h.deviceId === selectedDevice.id).slice(0, 6)
    : [];

  return (
    <div>
      <PageHeader
        title="Devices"
        subtitle={`Local demo control panel for ${selectedHome.name}. Controls update browser state only — no physical hardware is connected.`}
        actions={
          <Button
            variant="primary"
            disabled={!perms.canManageDevices}
            title={perms.canManageDevices ? 'Register a demo device' : `Restricted for ${activeRole} role`}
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
              <option value="Degraded">Degraded</option>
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
                      const allowed = canControlDevice(activeRole, d) && d.status !== 'Offline';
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
                            {d.capabilities.includes('lock') ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={!allowed}
                                onClick={() =>
                                  applyDeviceControl(
                                    d.id,
                                    { locked: !d.state.locked },
                                    !d.state.locked ? 'LOCK' : 'UNLOCK',
                                    !d.state.locked ? 'Locked' : 'Unlocked'
                                  )
                                }
                              >
                                {d.state.locked ? 'Unlock' : 'Lock'}
                              </Button>
                            ) : (
                              <ToggleSwitch
                                checked={d.state.powerOn}
                                disabled={!allowed}
                                label={`Toggle ${d.name}`}
                                onChange={(next) =>
                                  applyDeviceControl(d.id, { powerOn: next }, next ? 'POWER_ON' : 'POWER_OFF', next ? 'On' : 'Off')
                                }
                              />
                            )}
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
                const allowed = canControlDevice(activeRole, d) && d.status !== 'Offline';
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
                        checked={d.capabilities.includes('lock') ? Boolean(d.state.locked) : d.state.powerOn}
                        disabled={!allowed}
                        label={`Control ${d.name}`}
                        onChange={(next) => {
                          if (d.capabilities.includes('lock')) {
                            applyDeviceControl(d.id, { locked: next }, next ? 'LOCK' : 'UNLOCK', next ? 'Locked' : 'Unlocked');
                          } else {
                            applyDeviceControl(d.id, { powerOn: next }, next ? 'POWER_ON' : 'POWER_OFF', next ? 'On' : 'Off');
                          }
                        }}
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
                  <dt className="text-slate-500">Connection</dt>
                  <dd className="mt-0.5"><StatusText status={selectedDevice.status} /></dd>
                </div>
                <div>
                  <dt className="text-slate-500">Hub</dt>
                  <dd className="mt-0.5 text-slate-800 font-medium">
                    {hubs.find((h) => h.id === selectedDevice.hubId)?.name ?? 'Primary Hub'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Live Load (Demo)</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900 font-semibold">
                    {formatPower(selectedDevice.state.powerWatts)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Firmware</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-700">v{selectedDevice.firmwareVersion}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Last Updated</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-700">{selectedDevice.lastUpdated}</dd>
                </div>
              </dl>

              {/* Demo Capability Controls */}
              <div className="space-y-4">
                <p className="text-xs font-semibold text-slate-900">Demo Controls (local UI state only)</p>
                {!canControlDevice(activeRole, selectedDevice) && (
                  <p className="text-xs text-amber-700">
                    Controls are restricted for the simulated {activeRole} role.
                  </p>
                )}
                {selectedDevice.status === 'Offline' && (
                  <p className="text-xs text-rose-700">
                    Device is offline in sample data. Controls are disabled until reconnected.
                  </p>
                )}

                {selectedDevice.capabilities.includes('on_off') && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">Power Switch</span>
                    <ToggleSwitch
                      checked={selectedDevice.state.powerOn}
                      disabled={!canControlDevice(activeRole, selectedDevice) || selectedDevice.status === 'Offline'}
                      label="Device power switch"
                      onChange={(next) =>
                        applyDeviceControl(selectedDevice.id, { powerOn: next }, next ? 'POWER_ON' : 'POWER_OFF', next ? 'On' : 'Off')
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
                      disabled={!canControlDevice(activeRole, selectedDevice) || selectedDevice.status === 'Offline'}
                      value={selectedDevice.state.brightness ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        applyDeviceControl(selectedDevice.id, { powerOn: val > 0, brightness: val }, 'SET_BRIGHTNESS', `${val}%`);
                      }}
                      className="w-full accent-teal-700"
                    />
                  </div>
                )}

                {selectedDevice.capabilities.includes('dimmer') && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">Dimmer / Position Level</span>
                      <span className="font-mono tabular-nums text-slate-700">{selectedDevice.state.dimmerLevel ?? 0}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      aria-label="Dimmer level slider"
                      disabled={!canControlDevice(activeRole, selectedDevice) || selectedDevice.status === 'Offline'}
                      value={selectedDevice.state.dimmerLevel ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        applyDeviceControl(selectedDevice.id, { powerOn: val > 0, dimmerLevel: val }, 'SET_DIMMER', `${val}%`);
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
                        {selectedDevice.state.targetTempC ?? 21}°C (current {selectedDevice.state.currentTempC ?? 20}°C)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={28}
                      step={0.5}
                      aria-label="Thermostat target temperature"
                      disabled={!canControlDevice(activeRole, selectedDevice) || selectedDevice.status === 'Offline'}
                      value={selectedDevice.state.targetTempC ?? 21}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        applyDeviceControl(selectedDevice.id, { powerOn: true, targetTempC: val }, 'SET_TEMP', `${val}°C`);
                      }}
                      className="w-full accent-teal-700"
                    />
                  </div>
                )}

                {selectedDevice.capabilities.includes('ev_current') && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">Charging Current</span>
                      <span className="font-mono tabular-nums text-slate-700">{selectedDevice.state.evCurrentAmps ?? 16} A</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={32}
                      step={2}
                      aria-label="EV charging current slider"
                      disabled={!canControlDevice(activeRole, selectedDevice) || selectedDevice.status === 'Offline'}
                      value={selectedDevice.state.evCurrentAmps ?? 16}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        applyDeviceControl(selectedDevice.id, { evCurrentAmps: val }, 'SET_CURRENT', `${val} A`);
                      }}
                      className="w-full accent-teal-700"
                    />
                  </div>
                )}

                {selectedDevice.capabilities.includes('lock') && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">Deadbolt State</span>
                    <Button
                      size="sm"
                      variant={selectedDevice.state.locked ? 'secondary' : 'primary'}
                      disabled={!canControlDevice(activeRole, selectedDevice) || selectedDevice.status === 'Offline'}
                      onClick={() =>
                        applyDeviceControl(
                          selectedDevice.id,
                          { locked: !selectedDevice.state.locked },
                          !selectedDevice.state.locked ? 'LOCK' : 'UNLOCK',
                          !selectedDevice.state.locked ? 'Locked' : 'Unlocked'
                        )
                      }
                    >
                      {selectedDevice.state.locked ? 'Unlock Door (Demo)' : 'Lock Door (Demo)'}
                    </Button>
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
                <p className="text-xs font-semibold text-slate-900 mb-2">Sample Energy Readings</p>
                {detailReadings.length === 0 ? (
                  <p className="text-xs text-slate-500">No energy readings logged for this device.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs font-mono tabular-nums">
                    {detailReadings.slice(0, 4).map((r) => (
                      <li key={r.id} className="flex justify-between">
                        <span className="text-slate-500 font-sans capitalize">{r.bucket}</span>
                        <span className="text-slate-800">{formatKwh(r.energyKwh)} · ${r.costUsd.toFixed(2)}</span>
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
        title={editing ? 'Edit Device' : 'Register Demo Device'}
        subtitle="Changes are saved locally in browser storage."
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
          <div className="grid grid-cols-2 gap-4">
            <Field label="Manufacturer">
              <input
                type="text"
                className={inputClass}
                value={form.manufacturer}
                onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              />
            </Field>
            <Field label="Model">
              <input
                type="text"
                className={inputClass}
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Device Type">
              <select
                className={inputClass}
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as DeviceType })}
              >
                {DEVICE_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Connection Status">
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ConnectionStatus })}
              >
                <option value="Online">Online</option>
                <option value="Degraded">Degraded</option>
                <option value="Offline">Offline</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Assigned Room">
              <select
                className={inputClass}
                value={form.roomId}
                onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Connected Hub">
              <select
                className={inputClass}
                value={form.hubId}
                onChange={(e) => setForm({ ...form, hubId: e.target.value })}
              >
                {hubs.map((h) => (
                  <option key={h.id} value={h.id}>{h.name} ({h.protocol})</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Rated Power (W)">
              <input
                type="number"
                min={1}
                className={inputClass}
                value={form.ratedPowerWatts}
                onChange={(e) => setForm({ ...form, ratedPowerWatts: e.target.value })}
              />
            </Field>
            <Field label="Firmware Version">
              <input
                type="text"
                className={inputClass}
                value={form.firmwareVersion}
                onChange={(e) => setForm({ ...form, firmwareVersion: e.target.value })}
              />
            </Field>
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
        message={`Remove "${deleteTarget?.name}" from the local demo inventory?`}
        confirmLabel="Remove"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemoveDevice}
      />
    </div>
  );
}
