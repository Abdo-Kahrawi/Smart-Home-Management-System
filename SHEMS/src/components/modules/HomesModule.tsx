import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { api, messageOf, RecordOp, Statement } from '../../lib/api';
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

const EMPTY_HOME = { name: '', address: '', homeType: 'Residential', status: 'Active', city: '', postalCode: '', country: 'Egypt' };
const ROOM_TYPES = ['Living Room', 'Kitchen', 'Bedroom', 'Study', 'Bathroom', 'Hallway', 'Utility', 'Outdoor'];

export function HomesModule() {
  const { db, selectedHome, account, selectHome, activeRole, saveRecords, reload, logSql, notify } = useShems();
  const perms = getPermissions(activeRole);
  const [tab, setTab] = useState<SpaceTab>('floors');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

  // Modal states
  const [homeModal, setHomeModal] = useState<{ open: boolean; editing: Home | null }>({ open: false, editing: null });
  const [floorModal, setFloorModal] = useState<{ open: boolean; editing: Floor | null }>({ open: false, editing: null });
  const [roomModal, setRoomModal] = useState<{ open: boolean; editing: Room | null }>({ open: false, editing: null });
  const [zoneModal, setZoneModal] = useState<{ open: boolean; editing: Zone | null }>({ open: false, editing: null });
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'floor' | 'room' | 'zone'; id: string; name: string } | null>(null);

  // Form states
  const [homeForm, setHomeForm] = useState(EMPTY_HOME);
  const [floorForm, setFloorForm] = useState({ name: '', level: '1' });
  const [roomForm, setRoomForm] = useState({ name: '', floorId: '', roomType: 'Living Room' });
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
    setHomeForm(editing ? { ...EMPTY_HOME, name: editing.name, address: editing.street, homeType: editing.homeType, status: editing.status } : EMPTY_HOME);
    setHomeModal({ open: true, editing });
  };

  const saveHome = async (e: React.FormEvent) => {
    e.preventDefault();
    const { editing } = homeModal;
    if (editing) {
      const values = { home_name: homeForm.name.trim(), address: homeForm.address.trim(), home_type: homeForm.homeType, status: homeForm.status };
      if (await saveRecords('Home updated', [{ type: 'update', table: 'home', key: { home_id: editing.id }, values }], `Updated ${values.home_name}.`, editing.id)) setHomeModal({ open: false, editing: null });
      return;
    }
    try {
      const { homeId, statements } = await api<{ homeId: string; statements: Statement[] }>('/homes', homeForm);
      logSql('Home created', statements);
      setHomeModal({ open: false, editing: null });
      await reload();
      selectHome(homeId);
      notify(`Added ${homeForm.name.trim()}. You are its owner.`);
    } catch (error) {
      setFormError(messageOf(error));
    }
  };

  const openFloorModal = (editing: Floor | null = null) => {
    setFormError('');
    setFloorForm(editing ? { name: editing.name, level: String(editing.level) } : { name: '', level: String(Math.max(-1, ...floors.map((f) => f.level)) + 1) });
    setFloorModal({ open: true, editing });
  };

  const saveFloor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!floorForm.name.trim() || !/^-?\d+$/.test(floorForm.level)) {
      setFormError('Enter a floor name and a whole number for the level.');
      return;
    }
    const values = { floor_name: floorForm.name.trim(), floor_number: Number(floorForm.level) };
    const saved = floorModal.editing
      ? await saveRecords('Floor updated', [{ type: 'update', table: 'floor', key: { floor_id: floorModal.editing.id }, values }], `Updated ${values.floor_name}.`)
      : await saveRecords('Floor added', [{ type: 'insert', table: 'floor', values: { ...values, home_id: selectedHome.id } }], `Added ${values.floor_name}.`);
    if (saved) setFloorModal({ open: false, editing: null });
  };

  const openRoomModal = (editing: Room | null = null, defaultFloorId?: string) => {
    setFormError('');
    setRoomForm(
      editing
        ? { name: editing.name, floorId: editing.floorId, roomType: editing.roomType }
        : { name: '', floorId: defaultFloorId ?? floors[0]?.id ?? '', roomType: 'Living Room' }
    );
    setRoomModal({ open: true, editing });
  };

  const saveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomForm.name.trim() || !roomForm.floorId) {
      setFormError('Room name and floor are required.');
      return;
    }
    const values = { room_name: roomForm.name.trim(), room_type: roomForm.roomType, floor_id: roomForm.floorId };
    const saved = roomModal.editing
      ? await saveRecords('Room updated', [{ type: 'update', table: 'room', key: { room_id: roomModal.editing.id }, values }], `Updated ${values.room_name}.`)
      : await saveRecords('Room added', [{ type: 'insert', table: 'room', values: { ...values, status: 'Active' } }], `Added ${values.room_name}.`);
    if (saved) setRoomModal({ open: false, editing: null });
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

  const saveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneForm.name.trim()) {
      setFormError('Zone name is required.');
      return;
    }
    const { editing } = zoneModal;
    const values = { zone_name: zoneForm.name.trim(), description: zoneForm.description.trim() };
    const zoneId = editing ? editing.id : { ref: 0, column: 'zone_id' };
    const links: RecordOp[] = zoneForm.roomIds.map((id) => ({ type: 'insert', table: 'zone_room', values: { zone_id: zoneId, room_id: id } }));
    const saved = await saveRecords(editing ? 'Zone updated' : 'Zone added', editing
      ? [{ type: 'update', table: 'zone', key: { zone_id: editing.id }, values }, { type: 'delete', table: 'zone_room', key: { zone_id: editing.id }, optional: true }, ...links]
      : [{ type: 'insert', table: 'zone', values: { ...values, home_id: selectedHome.id } }, ...links], `Saved ${values.zone_name}.`);
    if (saved) setZoneModal({ open: false, editing: null });
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    const { kind, id, name } = confirmDelete;
    const ops: Record<typeof kind, RecordOp[]> = {
      floor: [{ type: 'delete', table: 'floor', key: { floor_id: id } }],
      room: [{ type: 'delete', table: 'zone_room', key: { room_id: id }, optional: true }, { type: 'delete', table: 'room', key: { room_id: id } }],
      zone: [{ type: 'delete', table: 'zone_room', key: { zone_id: id }, optional: true }, { type: 'delete', table: 'zone', key: { zone_id: id } }],
    };
    await saveRecords(`${kind[0].toUpperCase()}${kind.slice(1)} deleted`, ops[kind], `Deleted ${name}.`);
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
                                  {fl?.name ?? 'Floor'} · {devCount} devices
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
        <Panel noPadding title="Registered Homes" subtitle="Homes where you are a member">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Home Name</th>
                  <th className="text-left font-medium px-4 py-2.5">Address</th>
                  <th className="text-right font-medium px-4 py-2.5">Type</th>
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
                        {home.name}{home.status === 'Inactive' && <span className="ml-2 text-xs text-slate-500 font-normal">Inactive</span>}
                        {active && <span className="ml-2 text-xs text-teal-700 font-normal">Selected</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{home.address}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{home.homeType}</td>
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
                        {db.memberships.some((m) => m.homeId === home.id && m.userId === account.id && m.role === 'Owner') && (
                          <>
                            <button
                              type="button"
                              onClick={() => openHomeModal(home)}
                              className="text-xs font-medium text-slate-700 hover:underline mr-3"
                            >
                              Edit
                            </button>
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
        title={homeModal.editing ? 'Edit Home' : 'Add Home'}
      >
        <form onSubmit={saveHome} className="space-y-4">
          <Field label="Home Name" error={formError && !homeForm.name.trim() ? formError : undefined}>
            <input
              type="text"
              className={inputClass}
              required
              value={homeForm.name}
              onChange={(e) => setHomeForm({ ...homeForm, name: e.target.value })}
              placeholder="e.g., Family House"
            />
          </Field>
          <Field label="Address">
            <input
              type="text"
              className={inputClass}
              required
              value={homeForm.address}
              onChange={(e) => setHomeForm({ ...homeForm, address: e.target.value })}
              placeholder="e.g., 12 Tahrir Street"
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Type">
              <select className={inputClass} value={homeForm.homeType} onChange={(e) => setHomeForm({ ...homeForm, homeType: e.target.value })}><option>Residential</option><option>Commercial</option></select>
            </Field>
            {homeModal.editing ? (
              <Field label="Status">
                <select className={inputClass} value={homeForm.status} onChange={(e) => setHomeForm({ ...homeForm, status: e.target.value })}><option>Active</option><option>Inactive</option></select>
              </Field>
            ) : (
              (['city', 'postalCode', 'country'] as const).map((key) => (
                <Field key={key} label={{ city: 'City', postalCode: 'Postal code', country: 'Country' }[key]}>
                  <input required className={inputClass} value={homeForm[key]} onChange={(e) => setHomeForm({ ...homeForm, [key]: e.target.value })} />
                </Field>
              ))
            )}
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
                {(ROOM_TYPES.includes(roomForm.roomType) ? ROOM_TYPES : [roomForm.roomType, ...ROOM_TYPES]).map((rt) => (
                  <option key={rt} value={rt}>{rt}</option>
                ))}
              </select>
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
        message={`Delete "${confirmDelete?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={executeDelete}
      />
    </div>
  );
}
