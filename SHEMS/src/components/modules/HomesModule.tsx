import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { createId } from '../../lib/format';
import { getPermissions } from '../../lib/permissions';
import { Floor, Home, Room, Zone } from '../../types/shems';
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
} from '../ui/Primitives';

type SpaceTab = 'floors' | 'zones' | 'homes';

export function HomesModule() {
  const { db, selectedHome, selectHome, activeRole, updateDb, addAuditLog, notify } = useShems();
  const perms = getPermissions(activeRole);
  const [tab, setTab] = useState<SpaceTab>('floors');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

  // Modal states
  const [homeModal, setHomeModal] = useState<{ open: boolean; editing: Home | null }>({ open: false, editing: null });
  const [floorModal, setFloorModal] = useState<{ open: boolean; editing: Floor | null }>({ open: false, editing: null });
  const [roomModal, setRoomModal] = useState<{ open: boolean; editing: Room | null }>({ open: false, editing: null });
  const [zoneModal, setZoneModal] = useState<{ open: boolean; editing: Zone | null }>({ open: false, editing: null });
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'floor' | 'room' | 'zone' | 'home'; id: string; name: string } | null>(null);

  // Form states
  const [homeForm, setHomeForm] = useState({ name: '', address: '', areaSqm: '180', occupants: '2' });
  const [floorForm, setFloorForm] = useState({ name: '', level: '1' });
  const [roomForm, setRoomForm] = useState({ name: '', floorId: '', roomType: 'Living', areaSqm: '20' });
  const [zoneForm, setZoneForm] = useState<{ name: string; description: string; roomIds: string[] }>({ name: '', description: '', roomIds: [] });
  const [formError, setFormError] = useState('');

  const floors = useMemo(
    () => db.floors.filter((f) => f.homeId === selectedHome.id).sort((a, b) => a.level - b.level),
    [db.floors, selectedHome.id]
  );
  const rooms = useMemo(
    () => db.rooms.filter((r) => r.homeId === selectedHome.id),
    [db.rooms, selectedHome.id]
  );
  const zones = useMemo(
    () => db.zones.filter((z) => z.homeId === selectedHome.id),
    [db.zones, selectedHome.id]
  );

  const openHomeModal = (editing: Home | null = null) => {
    setFormError('');
    setHomeForm(
      editing
        ? { name: editing.name, address: editing.address, areaSqm: String(editing.areaSqm), occupants: String(editing.occupants) }
        : { name: '', address: '', areaSqm: '160', occupants: '2' }
    );
    setHomeModal({ open: true, editing });
  };

  const saveHome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!homeForm.name.trim() || !homeForm.address.trim()) {
      setFormError('Home name and address are required.');
      return;
    }
    const area = Math.max(10, Number(homeForm.areaSqm) || 120);
    const occ = Math.max(1, Number(homeForm.occupants) || 1);
    if (homeModal.editing) {
      updateDb((prev) => ({
        ...prev,
        homes: prev.homes.map((h) =>
          h.id === homeModal.editing!.id ? { ...h, name: homeForm.name.trim(), address: homeForm.address.trim(), areaSqm: area, occupants: occ } : h
        ),
      }));
      addAuditLog({ actionType: 'Home Updated', entity: homeForm.name.trim(), details: 'Updated home profile', status: 'Success' });
      notify(`Updated home "${homeForm.name.trim()}".`);
    } else {
      const newId = createId('home');
      const newHome: Home = {
        id: newId,
        name: homeForm.name.trim(),
        address: homeForm.address.trim(),
        timezone: 'America/Los_Angeles',
        areaSqm: area,
        occupants: occ,
        currency: 'USD',
        utilityAccountId: db.utilityAccounts[0]?.id ?? 'util-pacific',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      updateDb((prev) => ({
        ...prev,
        homes: [...prev.homes, newHome],
        selectedHomeId: newId,
        memberships: [
          ...prev.memberships,
          { id: createId('mem'), homeId: newId, userId: prev.activeUserId, role: 'Owner', scopeNote: 'Created in demo', joinedAt: newHome.createdAt },
        ],
      }));
      addAuditLog({ homeId: newId, actionType: 'Home Created', entity: newHome.name, details: 'Added demo home', status: 'Success' });
      notify(`Added home "${newHome.name}".`);
    }
    setHomeModal({ open: false, editing: null });
  };

  const openFloorModal = (editing: Floor | null = null) => {
    setFormError('');
    setFloorForm(editing ? { name: editing.name, level: String(editing.level) } : { name: '', level: String(floors.length + 1) });
    setFloorModal({ open: true, editing });
  };

  const saveFloor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!floorForm.name.trim()) {
      setFormError('Floor name is required.');
      return;
    }
    const level = Number(floorForm.level);
    if (floorModal.editing) {
      updateDb((prev) => ({
        ...prev,
        floors: prev.floors.map((f) => (f.id === floorModal.editing!.id ? { ...f, name: floorForm.name.trim(), level } : f)),
      }));
      notify(`Updated floor "${floorForm.name.trim()}".`);
    } else {
      const f: Floor = { id: createId('fl'), homeId: selectedHome.id, name: floorForm.name.trim(), level };
      updateDb((prev) => ({ ...prev, floors: [...prev.floors, f] }));
      notify(`Added floor "${f.name}".`);
    }
    setFloorModal({ open: false, editing: null });
  };

  const openRoomModal = (editing: Room | null = null, defaultFloorId?: string) => {
    setFormError('');
    setRoomForm(
      editing
        ? { name: editing.name, floorId: editing.floorId, roomType: editing.roomType, areaSqm: String(editing.areaSqm) }
        : { name: '', floorId: defaultFloorId ?? floors[0]?.id ?? '', roomType: 'Living', areaSqm: '20' }
    );
    setRoomModal({ open: true, editing });
  };

  const saveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomForm.name.trim() || !roomForm.floorId) {
      setFormError('Room name and floor are required.');
      return;
    }
    const areaSqm = Math.max(2, Number(roomForm.areaSqm) || 15);
    if (roomModal.editing) {
      updateDb((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === roomModal.editing!.id ? { ...r, name: roomForm.name.trim(), floorId: roomForm.floorId, roomType: roomForm.roomType, areaSqm } : r
        ),
      }));
      notify(`Updated room "${roomForm.name.trim()}".`);
    } else {
      const rm: Room = { id: createId('rm'), homeId: selectedHome.id, floorId: roomForm.floorId, name: roomForm.name.trim(), roomType: roomForm.roomType, areaSqm };
      updateDb((prev) => ({ ...prev, rooms: [...prev.rooms, rm] }));
      notify(`Added room "${rm.name}".`);
    }
    setRoomModal({ open: false, editing: null });
  };

  const openZoneModal = (editing: Zone | null = null) => {
    setFormError('');
    setZoneForm(
      editing
        ? { name: editing.name, description: editing.description, roomIds: [...editing.roomIds] }
        : { name: '', description: '', roomIds: [] }
    );
    setZoneModal({ open: true, editing });
  };

  const saveZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneForm.name.trim()) {
      setFormError('Zone name is required.');
      return;
    }
    if (zoneModal.editing) {
      updateDb((prev) => ({
        ...prev,
        zones: prev.zones.map((z) =>
          z.id === zoneModal.editing!.id
            ? { ...z, name: zoneForm.name.trim(), description: zoneForm.description.trim(), roomIds: zoneForm.roomIds }
            : z
        ),
      }));
      notify(`Updated zone "${zoneForm.name.trim()}".`);
    } else {
      const z: Zone = {
        id: createId('zn'),
        homeId: selectedHome.id,
        name: zoneForm.name.trim(),
        description: zoneForm.description.trim(),
        roomIds: zoneForm.roomIds,
      };
      updateDb((prev) => ({ ...prev, zones: [...prev.zones, z] }));
      setSelectedZoneId(z.id);
      notify(`Added zone "${z.name}".`);
    }
    setZoneModal({ open: false, editing: null });
  };

  const executeDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.kind === 'floor') {
      updateDb((prev) => ({
        ...prev,
        floors: prev.floors.filter((f) => f.id !== confirmDelete.id),
        rooms: prev.rooms.filter((r) => r.floorId !== confirmDelete.id),
      }));
      notify(`Deleted floor "${confirmDelete.name}".`);
    } else if (confirmDelete.kind === 'room') {
      updateDb((prev) => ({
        ...prev,
        rooms: prev.rooms.filter((r) => r.id !== confirmDelete.id),
        zones: prev.zones.map((z) => ({ ...z, roomIds: z.roomIds.filter((rid) => rid !== confirmDelete.id) })),
        devices: prev.devices.map((d) => (d.roomId === confirmDelete.id ? { ...d, roomId: null } : d)),
      }));
      notify(`Deleted room "${confirmDelete.name}".`);
    } else if (confirmDelete.kind === 'zone') {
      updateDb((prev) => ({
        ...prev,
        zones: prev.zones.filter((z) => z.id !== confirmDelete.id),
      }));
      if (selectedZoneId === confirmDelete.id) setSelectedZoneId(null);
      notify(`Deleted zone "${confirmDelete.name}".`);
    } else if (confirmDelete.kind === 'home' && db.homes.length > 1) {
      updateDb((prev) => {
        const remaining = prev.homes.filter((h) => h.id !== confirmDelete.id);
        return {
          ...prev,
          homes: remaining,
          selectedHomeId: prev.selectedHomeId === confirmDelete.id ? remaining[0].id : prev.selectedHomeId,
        };
      });
      notify(`Deleted home "${confirmDelete.name}".`);
    }
    setConfirmDelete(null);
  };

  const toggleZoneRoom = (roomId: string) => {
    setZoneForm((prev) => ({
      ...prev,
      roomIds: prev.roomIds.includes(roomId) ? prev.roomIds.filter((id) => id !== roomId) : [...prev.roomIds, roomId],
    }));
  };

  return (
    <div>
      <PageHeader
        title="Homes & Spaces"
        subtitle={`Organize floors, rooms, and functional zones for ${selectedHome.name}. ${!perms.canManageSpaces ? `Editing is restricted for the ${activeRole} role.` : ''}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={!perms.canManageSpaces}
              onClick={() => openHomeModal(null)}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Home
            </Button>
            {tab === 'floors' && (
              <>
                <Button variant="secondary" disabled={!perms.canManageSpaces} onClick={() => openFloorModal(null)}>
                  <Plus className="w-3.5 h-3.5" />
                  Add Floor
                </Button>
                <Button
                  variant="primary"
                  disabled={!perms.canManageSpaces || floors.length === 0}
                  onClick={() => openRoomModal(null)}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Room
                </Button>
              </>
            )}
            {tab === 'zones' && (
              <Button variant="primary" disabled={!perms.canManageSpaces} onClick={() => openZoneModal(null)}>
                <Plus className="w-3.5 h-3.5" />
                Add Zone
              </Button>
            )}
          </div>
        }
      />

      <div className="mb-5">
        <SegmentedTabs
          ariaLabel="Spaces view selector"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'floors', label: 'Floors & Rooms', count: rooms.length },
            { value: 'zones', label: 'Zones', count: zones.length },
            { value: 'homes', label: 'All Homes', count: db.homes.length },
          ]}
        />
      </div>

      {tab === 'floors' && (
        <div className="space-y-6">
          {floors.length === 0 ? (
            <Panel>
              <EmptyState
                title="No floors configured"
                description="Add a floor to start organizing rooms and assigning smart devices."
                action={
                  perms.canManageSpaces ? (
                    <Button variant="primary" onClick={() => openFloorModal(null)}>
                      Add first floor
                    </Button>
                  ) : undefined
                }
              />
            </Panel>
          ) : (
            floors.map((floor) => {
              const floorRooms = rooms.filter((r) => r.floorId === floor.id);
              return (
                <Panel
                  key={floor.id}
                  title={floor.name}
                  subtitle={`Level ${floor.level} · ${floorRooms.length} rooms`}
                  noPadding
                  actions={
                    perms.canManageSpaces ? (
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openRoomModal(null, floor.id)}>
                          <Plus className="w-3.5 h-3.5" />
                          Room
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openFloorModal(floor)} aria-label={`Edit ${floor.name}`}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDelete({ kind: 'floor', id: floor.id, name: floor.name })}
                          aria-label={`Delete ${floor.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        </Button>
                      </div>
                    ) : undefined
                  }
                >
                  {floorRooms.length === 0 ? (
                    <p className="p-5 text-sm text-slate-500">No rooms on this floor yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                          <tr>
                            <th className="text-left font-medium px-5 py-2.5">Room</th>
                            <th className="text-left font-medium px-4 py-2.5">Type</th>
                            <th className="text-right font-medium px-4 py-2.5">Area</th>
                            <th className="text-left font-medium px-4 py-2.5">Assigned Zones</th>
                            <th className="text-right font-medium px-4 py-2.5">Devices</th>
                            {perms.canManageSpaces && <th className="text-right font-medium px-5 py-2.5">Actions</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {floorRooms.map((room) => {
                            const roomZones = zones.filter((z) => z.roomIds.includes(room.id));
                            const devCount = db.devices.filter((d) => d.roomId === room.id).length;
                            return (
                              <tr key={room.id} className="hover:bg-slate-50/70">
                                <td className="px-5 py-3 font-medium text-slate-900">{room.name}</td>
                                <td className="px-4 py-3 text-slate-600">{room.roomType}</td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{room.areaSqm} m²</td>
                                <td className="px-4 py-3 text-xs text-slate-600">
                                  {roomZones.length > 0 ? roomZones.map((z) => z.name).join(' · ') : 'Unzoned'}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{devCount}</td>
                                {perms.canManageSpaces && (
                                  <td className="px-5 py-3 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => openRoomModal(room)}
                                      className="text-xs font-medium text-teal-700 hover:underline mr-3"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDelete({ kind: 'room', id: room.id, name: room.name })}
                                      className="text-xs font-medium text-rose-600 hover:underline"
                                    >
                                      Delete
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
              );
            })
          )}
        </div>
      )}

      {tab === 'zones' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {zones.length === 0 ? (
            <Panel className="lg:col-span-2">
              <EmptyState
                title="No zones defined"
                description="Group rooms into zones for climate control, lighting, or demand-response management."
              />
            </Panel>
          ) : (
            zones.map((zone) => {
              const memberRooms = rooms.filter((r) => zone.roomIds.includes(r.id));
              const isSelected = selectedZoneId === zone.id;
              return (
                <Panel
                  key={zone.id}
                  title={zone.name}
                  subtitle={`${memberRooms.length} rooms assigned`}
                  actions={
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedZoneId(isSelected ? null : zone.id)}
                        className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap"
                      >
                        {isSelected ? 'Hide rooms' : 'View rooms'}
                      </button>
                      {perms.canManageSpaces && (
                        <>
                          <button
                            type="button"
                            onClick={() => openZoneModal(zone)}
                            className="text-xs font-medium text-slate-600 hover:text-slate-900"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'zone', id: zone.id, name: zone.name })}
                            className="text-xs font-medium text-rose-600 hover:underline"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  }
                >
                  <p className="text-sm text-slate-600">{zone.description || 'No description provided.'}</p>
                  {isSelected && (
                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-700 mb-2">Rooms in this zone</p>
                      {memberRooms.length === 0 ? (
                        <p className="text-xs text-slate-500">No rooms currently linked to this zone.</p>
                      ) : (
                        <ul className="divide-y divide-slate-100 text-xs">
                          {memberRooms.map((rm) => {
                            const fl = floors.find((f) => f.id === rm.floorId);
                            const devCount = db.devices.filter((d) => d.roomId === rm.id).length;
                            return (
                              <li key={rm.id} className="py-2 flex items-center justify-between gap-2">
                                <span className="font-medium text-slate-800">{rm.name}</span>
                                <span className="text-slate-500">
                                  {fl?.name ?? 'Floor'} · {rm.areaSqm} m² · {devCount} devices
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}
                </Panel>
              );
            })
          )}
        </div>
      )}

      {tab === 'homes' && (
        <Panel noPadding title="Registered Homes" subtitle="Switch between homes or edit demo property details">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Home Name</th>
                  <th className="text-left font-medium px-4 py-2.5">Address</th>
                  <th className="text-right font-medium px-4 py-2.5">Area</th>
                  <th className="text-right font-medium px-4 py-2.5">Occupants</th>
                  <th className="text-right font-medium px-4 py-2.5">Devices</th>
                  <th className="text-right font-medium px-5 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.homes.map((home) => {
                  const devCount = db.devices.filter((d) => d.homeId === home.id).length;
                  const active = home.id === selectedHome.id;
                  return (
                    <tr key={home.id} className={active ? 'bg-teal-50/40' : 'hover:bg-slate-50/70'}>
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {home.name}
                        {active && <span className="ml-2 text-xs text-teal-700 font-normal">Selected</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{home.address}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{home.areaSqm} m²</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{home.occupants}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{devCount}</td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        {!active && (
                          <button
                            type="button"
                            onClick={() => selectHome(home.id)}
                            className="text-xs font-medium text-teal-700 hover:underline mr-3"
                          >
                            Select
                          </button>
                        )}
                        {perms.canManageSpaces && (
                          <>
                            <button
                              type="button"
                              onClick={() => openHomeModal(home)}
                              className="text-xs font-medium text-slate-700 hover:underline mr-3"
                            >
                              Edit
                            </button>
                            {db.homes.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setConfirmDelete({ kind: 'home', id: home.id, name: home.name })}
                                className="text-xs font-medium text-rose-600 hover:underline"
                              >
                                Delete
                              </button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Home Modal */}
      <Modal
        open={homeModal.open}
        onClose={() => setHomeModal({ open: false, editing: null })}
        title={homeModal.editing ? 'Edit Home' : 'Add Home (Demo)'}
      >
        <form onSubmit={saveHome} className="space-y-4">
          <Field label="Home Name" error={formError && !homeForm.name.trim() ? formError : undefined}>
            <input
              type="text"
              className={inputClass}
              value={homeForm.name}
              onChange={(e) => setHomeForm({ ...homeForm, name: e.target.value })}
              placeholder="e.g., Oak Creek Cottage"
            />
          </Field>
          <Field label="Address">
            <input
              type="text"
              className={inputClass}
              value={homeForm.address}
              onChange={(e) => setHomeForm({ ...homeForm, address: e.target.value })}
              placeholder="e.g., 210 Oak Creek Rd"
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Floor Area (m²)">
              <input
                type="number"
                min={10}
                className={inputClass}
                value={homeForm.areaSqm}
                onChange={(e) => setHomeForm({ ...homeForm, areaSqm: e.target.value })}
              />
            </Field>
            <Field label="Occupants">
              <input
                type="number"
                min={1}
                className={inputClass}
                value={homeForm.occupants}
                onChange={(e) => setHomeForm({ ...homeForm, occupants: e.target.value })}
              />
            </Field>
          </div>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setHomeModal({ open: false, editing: null })}>Cancel</Button>
            <Button type="submit" variant="primary">Save Home</Button>
          </div>
        </form>
      </Modal>

      {/* Floor Modal */}
      <Modal
        open={floorModal.open}
        onClose={() => setFloorModal({ open: false, editing: null })}
        title={floorModal.editing ? 'Edit Floor' : 'Add Floor'}
      >
        <form onSubmit={saveFloor} className="space-y-4">
          <Field label="Floor Name">
            <input
              type="text"
              className={inputClass}
              value={floorForm.name}
              onChange={(e) => setFloorForm({ ...floorForm, name: e.target.value })}
              placeholder="e.g., Basement"
            />
          </Field>
          <Field label="Level Number">
            <input
              type="number"
              className={inputClass}
              value={floorForm.level}
              onChange={(e) => setFloorForm({ ...floorForm, level: e.target.value })}
            />
          </Field>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setFloorModal({ open: false, editing: null })}>Cancel</Button>
            <Button type="submit" variant="primary">Save Floor</Button>
          </div>
        </form>
      </Modal>

      {/* Room Modal */}
      <Modal
        open={roomModal.open}
        onClose={() => setRoomModal({ open: false, editing: null })}
        title={roomModal.editing ? 'Edit Room' : 'Add Room'}
      >
        <form onSubmit={saveRoom} className="space-y-4">
          <Field label="Room Name">
            <input
              type="text"
              className={inputClass}
              value={roomForm.name}
              onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
              placeholder="e.g., Laundry Room"
            />
          </Field>
          <Field label="Floor">
            <select
              className={inputClass}
              value={roomForm.floorId}
              onChange={(e) => setRoomForm({ ...roomForm, floorId: e.target.value })}
            >
              {floors.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Room Type">
              <select
                className={inputClass}
                value={roomForm.roomType}
                onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })}
              >
                {['Living', 'Kitchen', 'Bedroom', 'Office', 'Utility', 'Hallway', 'Bathroom'].map((rt) => (
                  <option key={rt} value={rt}>{rt}</option>
                ))}
              </select>
            </Field>
            <Field label="Area (m²)">
              <input
                type="number"
                min={2}
                className={inputClass}
                value={roomForm.areaSqm}
                onChange={(e) => setRoomForm({ ...roomForm, areaSqm: e.target.value })}
              />
            </Field>
          </div>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setRoomModal({ open: false, editing: null })}>Cancel</Button>
            <Button type="submit" variant="primary">Save Room</Button>
          </div>
        </form>
      </Modal>

      {/* Zone Modal */}
      <Modal
        open={zoneModal.open}
        onClose={() => setZoneModal({ open: false, editing: null })}
        title={zoneModal.editing ? 'Edit Zone' : 'Add Zone'}
      >
        <form onSubmit={saveZone} className="space-y-4">
          <Field label="Zone Name">
            <input
              type="text"
              className={inputClass}
              value={zoneForm.name}
              onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
              placeholder="e.g., Nighttime Quiet Zone"
            />
          </Field>
          <Field label="Description">
            <textarea
              rows={2}
              className={inputClass}
              value={zoneForm.description}
              onChange={(e) => setZoneForm({ ...zoneForm, description: e.target.value })}
              placeholder="Describe the zone purpose"
            />
          </Field>
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">Assign Rooms</span>
            {rooms.length === 0 ? (
              <p className="text-xs text-slate-500">Add rooms first to assign them to this zone.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto border border-slate-200 rounded-md p-3">
                {rooms.map((rm) => (
                  <label key={rm.id} className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={zoneForm.roomIds.includes(rm.id)}
                      onChange={() => toggleZoneRoom(rm.id)}
                      className="rounded border-slate-300 text-teal-700"
                    />
                    <span>{rm.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setZoneModal({ open: false, editing: null })}>Cancel</Button>
            <Button type="submit" variant="primary">Save Zone</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={`Delete ${confirmDelete?.kind ?? 'item'}?`}
        message={`Are you sure you want to remove "${confirmDelete?.name}" from local demo data?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
