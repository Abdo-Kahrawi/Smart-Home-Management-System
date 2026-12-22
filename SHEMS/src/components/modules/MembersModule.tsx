import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { createId } from '../../lib/format';
import { ALL_ROLES, getPermissions } from '../../lib/permissions';
import { GrantScopeType, UserRole } from '../../types/shems';
import {
  Button,
  EmptyState,
  Field,
  inputClass,
  Modal,
  PageHeader,
  Panel,
  StatusText,
} from '../ui/Primitives';

export function MembersModule() {
  const { db, selectedHome, activeRole, roleOverride, setRoleOverride, updateDb, addAuditLog, notify } = useShems();
  const perms = getPermissions(activeRole);

  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [grantForm, setGrantForm] = useState({
    userId: db.users[3]?.id ?? db.users[0]?.id ?? '',
    role: 'Guest' as UserRole,
    scopeType: 'Zone' as GrantScopeType,
    scopeId: '',
    startsAt: '2026-12-22 09:00',
    endsAt: '2026-12-24 18:00',
    reason: '',
  });

  const memberships = useMemo(
    () => db.memberships.filter((m) => m.homeId === selectedHome.id),
    [db.memberships, selectedHome.id]
  );
  const grants = useMemo(
    () => db.accessGrants.filter((g) => g.homeId === selectedHome.id),
    [db.accessGrants, selectedHome.id]
  );
  const rooms = useMemo(() => db.rooms.filter((r) => r.homeId === selectedHome.id), [db.rooms, selectedHome.id]);
  const zones = useMemo(() => db.zones.filter((z) => z.homeId === selectedHome.id), [db.zones, selectedHome.id]);

  const scopeOptions = useMemo(() => {
    if (grantForm.scopeType === 'Home') return [{ id: selectedHome.id, label: selectedHome.name }];
    if (grantForm.scopeType === 'Zone') return zones.map((z) => ({ id: z.id, label: z.name }));
    if (grantForm.scopeType === 'Room') return rooms.map((r) => ({ id: r.id, label: r.name }));
    return db.floors.filter((f) => f.homeId === selectedHome.id).map((f) => ({ id: f.id, label: f.name }));
  }, [grantForm.scopeType, selectedHome, zones, rooms, db.floors]);

  const openGrantModal = () => {
    setFormError('');
    setGrantForm({
      userId: db.users[3]?.id ?? db.users[0]?.id ?? '',
      role: 'Guest',
      scopeType: 'Zone',
      scopeId: zones[0]?.id ?? '',
      startsAt: '2026-12-22 09:00',
      endsAt: '2026-12-24 18:00',
      reason: '',
    });
    setGrantModalOpen(true);
  };

  const changeMemberRole = (membershipId: string, nextRole: UserRole) => {
    const mem = memberships.find((m) => m.id === membershipId);
    const usr = db.users.find((u) => u.id === mem?.userId);
    updateDb((prev) => ({
      ...prev,
      memberships: prev.memberships.map((m) => (m.id === membershipId ? { ...m, role: nextRole } : m)),
    }));
    addAuditLog({
      actionType: 'Role Updated',
      entity: usr?.fullName ?? membershipId,
      details: `Changed demo role to ${nextRole}`,
      status: 'Success',
    });
    notify(`Updated ${usr?.fullName ?? 'member'} to ${nextRole} (demo simulation).`);
  };

  const saveGrant = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenScope = scopeOptions.find((o) => o.id === grantForm.scopeId) ?? scopeOptions[0];
    if (!chosenScope || !grantForm.reason.trim()) {
      setFormError('Scope and reason are required.');
      return;
    }
    const usr = db.users.find((u) => u.id === grantForm.userId);
    updateDb((prev) => ({
      ...prev,
      accessGrants: [
        {
          id: createId('ag'),
          homeId: selectedHome.id,
          userId: grantForm.userId,
          role: grantForm.role,
          scopeType: grantForm.scopeType,
          scopeId: chosenScope.id,
          scopeLabel: chosenScope.label,
          startsAt: grantForm.startsAt,
          endsAt: grantForm.endsAt,
          status: 'Scheduled',
          reason: grantForm.reason.trim(),
        },
        ...prev.accessGrants,
      ],
    }));
    addAuditLog({
      actionType: 'Access Grant Created',
      entity: usr?.fullName ?? grantForm.userId,
      details: `${grantForm.role} on ${grantForm.scopeType}: ${chosenScope.label}`,
      status: 'Success',
    });
    notify(`Created time-limited access grant for ${usr?.fullName ?? 'user'}.`);
    setGrantModalOpen(false);
  };

  const revokeGrant = (id: string) => {
    updateDb((prev) => ({
      ...prev,
      accessGrants: prev.accessGrants.map((g) => (g.id === id ? { ...g, status: 'Revoked' } : g)),
    }));
    notify('Access grant revoked in demo state.');
  };

  return (
    <div>
      <PageHeader
        title="Members & Access"
        subtitle="Role-based UI simulation only — does not provide real authentication, passwords, or backend security."
        actions={
          <Button
            variant="primary"
            disabled={!perms.canManageMembers}
            title={perms.canManageMembers ? 'Grant temporary access' : `Restricted for ${activeRole} role`}
            onClick={openGrantModal}
          >
            <Plus className="w-3.5 h-3.5" />
            New Access Grant
          </Button>
        }
      />

      {/* Interactive Role Preview Strip */}
      <Panel
        className="mb-6"
        title="Interactive Role Simulation"
        subtitle="Preview how SHEMS restricts or enables controls for each role in this home."
      >
        <div className="flex flex-wrap items-center gap-2">
          {ALL_ROLES.map((r) => {
            const active = activeRole === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRoleOverride(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Preview {r}
              </button>
            );
          })}
          {roleOverride && (
            <button
              type="button"
              onClick={() => setRoleOverride(null)}
              className="text-xs text-slate-500 hover:text-slate-800 underline ml-2"
            >
              Reset to membership role
            </button>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-600">
          Active role: <span className="font-semibold text-teal-700">{activeRole}</span> — {perms.summary}
        </p>
      </Panel>

      {/* Members Table */}
      <Panel title={`Home Members — ${selectedHome.name}`} subtitle="Users may hold different roles in different homes." noPadding className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Member</th>
                <th className="text-left font-medium px-4 py-2.5">Scope</th>
                <th className="text-left font-medium px-4 py-2.5">Joined</th>
                <th className="text-right font-medium px-5 py-2.5">Role in Home</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {memberships.map((mem) => {
                const usr = db.users.find((u) => u.id === mem.userId);
                return (
                  <tr key={mem.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{usr?.fullName ?? mem.userId}</p>
                      <p className="text-xs text-slate-500">{usr?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{mem.scopeNote}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-500">{mem.joinedAt}</td>
                    <td className="px-5 py-3 text-right">
                      <select
                        aria-label={`Role for ${usr?.fullName ?? mem.userId}`}
                        disabled={!perms.canManageMembers}
                        value={mem.role}
                        onChange={(e) => changeMemberRole(mem.id, e.target.value as UserRole)}
                        className="text-xs bg-white border border-slate-300 rounded-md px-2.5 py-1.5 disabled:bg-slate-100 disabled:text-slate-500"
                      >
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Time-limited Access Grants */}
      <Panel title="Time-Limited Access Grants" subtitle="Scoped to Home, Floor, Room, or Zone (demo records)" noPadding>
        {grants.length === 0 ? (
          <EmptyState title="No temporary access grants" description="Create a time-limited grant scoped to a room, zone, or whole home." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">User</th>
                  <th className="text-left font-medium px-4 py-2.5">Role & Scope</th>
                  <th className="text-left font-medium px-4 py-2.5">Valid Window</th>
                  <th className="text-left font-medium px-4 py-2.5">Reason</th>
                  <th className="text-left font-medium px-4 py-2.5">Status</th>
                  {perms.canManageMembers && <th className="text-right font-medium px-5 py-2.5">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {grants.map((g) => {
                  const usr = db.users.find((u) => u.id === g.userId);
                  return (
                    <tr key={g.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-medium text-slate-900">{usr?.fullName ?? g.userId}</td>
                      <td className="px-4 py-3 text-slate-700">
                        <span className="font-medium">{g.role}</span> · {g.scopeType}: {g.scopeLabel}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                        {g.startsAt} → {g.endsAt}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{g.reason}</td>
                      <td className="px-4 py-3"><StatusText status={g.status} /></td>
                      {perms.canManageMembers && (
                        <td className="px-5 py-3 text-right">
                          {g.status === 'Active' || g.status === 'Scheduled' ? (
                            <button
                              type="button"
                              onClick={() => revokeGrant(g.id)}
                              className="font-medium text-rose-600 hover:underline"
                            >
                              Revoke
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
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

      <Modal open={grantModalOpen} onClose={() => setGrantModalOpen(false)} title="Create Time-Limited Access Grant">
        <form onSubmit={saveGrant} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="User">
              <select className={inputClass} value={grantForm.userId} onChange={(e) => setGrantForm({ ...grantForm, userId: e.target.value })}>
                {db.users.map((u) => (
                  <option key={u.id} value={u.id}>{u.fullName}</option>
                ))}
              </select>
            </Field>
            <Field label="Role">
              <select className={inputClass} value={grantForm.role} onChange={(e) => setGrantForm({ ...grantForm, role: e.target.value as UserRole })}>
                {['Guest', 'Installer', 'Child', 'Resident'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Scope Type">
              <select
                className={inputClass}
                value={grantForm.scopeType}
                onChange={(e) => setGrantForm({ ...grantForm, scopeType: e.target.value as GrantScopeType, scopeId: '' })}
              >
                <option value="Home">Home</option>
                <option value="Floor">Floor</option>
                <option value="Room">Room</option>
                <option value="Zone">Zone</option>
              </select>
            </Field>
            <Field label="Target Scope">
              <select className={inputClass} value={grantForm.scopeId} onChange={(e) => setGrantForm({ ...grantForm, scopeId: e.target.value })}>
                {scopeOptions.map((o) => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Start Window">
              <input type="text" className={inputClass} value={grantForm.startsAt} onChange={(e) => setGrantForm({ ...grantForm, startsAt: e.target.value })} />
            </Field>
            <Field label="End Window">
              <input type="text" className={inputClass} value={grantForm.endsAt} onChange={(e) => setGrantForm({ ...grantForm, endsAt: e.target.value })} />
            </Field>
          </div>
          <Field label="Reason">
            <input type="text" className={inputClass} value={grantForm.reason} onChange={(e) => setGrantForm({ ...grantForm, reason: e.target.value })} placeholder="e.g., Weekend visit or inverter service" />
          </Field>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setGrantModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Grant</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
