import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { messageOf } from '../../lib/api';
import { today } from '../../lib/format';
import { ALL_ROLES, getPermissions } from '../../lib/permissions';
import { GrantScopeType, UserRole } from '../../types/shems';
import { Button, ConfirmDialog, EmptyState, Field, inputClass, Modal, PageHeader, Panel, StatusText } from '../ui/Primitives';

export function MembersModule() {
  const { db, account, selectedHome, activeRole, save, notify } = useShems();
  const perms = getPermissions(activeRole);
  const base = `/homes/${selectedHome.id}`;

  const [dialog, setDialog] = useState<'member' | 'grant' | null>(null);
  const [removing, setRemoving] = useState<{ userId: string; name: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [member, setMember] = useState({ email: '', role: 'Resident' as UserRole, validUntil: '' });
  const [grant, setGrant] = useState({ userId: '', scopeType: 'Room' as GrantScopeType, scopeId: '', validFrom: today(), validUntil: today() });

  const members = db.memberships.filter((m) => m.homeId === selectedHome.id);
  const grants = db.accessGrants.filter((g) => g.homeId === selectedHome.id);
  const person = (id: string) => db.users.find((u) => u.id === id);
  const limited = members.filter((m) => m.status === 'Active' && (m.role === 'Guest' || m.role === 'Child'));

  const scopes = (type: GrantScopeType) =>
    type === 'Home' ? [{ id: selectedHome.id, name: selectedHome.name }] : (type === 'Zone' ? db.zones : db.rooms).filter((x) => x.homeId === selectedHome.id);

  const open = (kind: 'member' | 'grant') => {
    setError('');
    if (kind === 'member') setMember({ email: '', role: 'Resident', validUntil: '' });
    else setGrant({ userId: limited[0]?.userId ?? '', scopeType: 'Room', scopeId: scopes('Room')[0]?.id ?? '', validFrom: today(), validUntil: today() });
    setDialog(kind);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (dialog === 'member') await save(`${base}/members`, { ...member, validUntil: member.validUntil || undefined }, 'POST', 'Member added.');
      else await save(`${base}/grants`, grant, 'POST', 'Access granted.');
      setDialog(null);
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  const run = (path: string, body: unknown, method: string, success: string) => save(path, body, method, success).catch((err) => notify(messageOf(err), 'error'));

  return (
    <div>
      <PageHeader
        title="Members & Access"
        subtitle="Owners and Residents see the whole home. Guests and Children see only the rooms granted to them. PostgreSQL enforces these rules on every query."
        actions={perms.canManageMembers && (
          <>
            <Button disabled={!limited.length} title={limited.length ? undefined : 'Add a Guest or Child first'} onClick={() => open('grant')}>Grant room access</Button>
            <Button variant="primary" onClick={() => open('member')}><Plus className="w-4 h-4" />Add member</Button>
          </>
        )}
      />

      <Panel title="Members" noPadding className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Member</th>
                <th className="text-left font-medium px-4 py-2.5">Since</th>
                <th className="text-left font-medium px-4 py-2.5">Until</th>
                <th className="text-left font-medium px-4 py-2.5">Status</th>
                <th className="text-left font-medium px-4 py-2.5">Role</th>
                {perms.canManageMembers && <th className="relative px-5 py-2.5"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => {
                const name = person(m.userId)?.fullName ?? 'Unknown';
                const editable = perms.canManageMembers && m.userId !== account.id && m.status === 'Active';
                return (
                  <tr key={m.id}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{name}{m.userId === account.id && ' (you)'}</p>
                      <p className="text-xs text-slate-500">{person(m.userId)?.email}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">{m.joinedAt}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">{m.validUntil ?? 'No end date'}</td>
                    <td className="px-4 py-3"><StatusText status={m.status} /></td>
                    <td className="px-4 py-3">
                      {editable ? (
                        <select aria-label={`Role of ${name}`} className={`${inputClass} max-w-36`} value={m.role} onChange={(e) => run(`${base}/members/${m.userId}`, { role: e.target.value }, 'PATCH', `${name} is now ${e.target.value}.`)}>
                          {ALL_ROLES.map((r) => <option key={r}>{r}</option>)}
                        </select>
                      ) : m.role}
                    </td>
                    {perms.canManageMembers && <td className="px-5 py-3 text-right">{editable && <button type="button" onClick={() => setRemoving({ userId: m.userId, name })} className="font-medium text-rose-600 hover:underline">Remove</button>}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Room access" noPadding>
        {grants.length === 0 ? <EmptyState title="No access grants" description="A grant lets a Guest or Child see a room, a zone or the whole home between two dates." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Person</th>
                  <th className="text-left font-medium px-4 py-2.5">Can see</th>
                  <th className="text-left font-medium px-4 py-2.5">Dates</th>
                  <th className="text-left font-medium px-4 py-2.5">Status</th>
                  {perms.canManageMembers && <th className="relative px-5 py-2.5"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grants.map((g) => (
                  <tr key={g.id}>
                    <td className="px-5 py-3 font-medium text-slate-900">{person(g.userId)?.fullName ?? 'Unknown'}</td>
                    <td className="px-4 py-3 text-slate-700">{g.scopeLabel} <span className="text-slate-500">({g.scopeType.toLowerCase()})</span></td>
                    <td className="px-4 py-3 tabular-nums text-slate-600 whitespace-nowrap">{g.startsAt} to {g.endsAt}</td>
                    <td className="px-4 py-3"><StatusText status={g.status} /></td>
                    {perms.canManageMembers && <td className="px-5 py-3 text-right">{(g.status === 'Active' || g.status === 'Scheduled') && <button type="button" onClick={() => run(`${base}/grants/${g.id}`, undefined, 'DELETE', 'Access revoked.')} className="font-medium text-rose-600 hover:underline">Revoke</button>}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal open={dialog !== null} onClose={() => setDialog(null)} title={dialog === 'grant' ? 'Grant room access' : 'Add member'}>
        <form onSubmit={submit} className="space-y-4">
          {dialog === 'member' ? (
            <>
              <Field label="Email" hint="The person needs a SHEMS account first."><input type="email" required className={inputClass} value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} /></Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Role"><select className={inputClass} value={member.role} onChange={(e) => setMember({ ...member, role: e.target.value as UserRole })}>{ALL_ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
                <Field label="Until (optional)"><input type="date" min={today()} className={inputClass} value={member.validUntil} onChange={(e) => setMember({ ...member, validUntil: e.target.value })} /></Field>
              </div>
            </>
          ) : (
            <>
              <Field label="Person"><select className={inputClass} value={grant.userId} onChange={(e) => setGrant({ ...grant, userId: e.target.value })}>{limited.map((m) => <option key={m.id} value={m.userId}>{person(m.userId)?.fullName} ({m.role})</option>)}</select></Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Access to"><select className={inputClass} value={grant.scopeType} onChange={(e) => { const scopeType = e.target.value as GrantScopeType; setGrant({ ...grant, scopeType, scopeId: scopes(scopeType)[0]?.id ?? '' }); }}><option value="Room">One room</option><option value="Zone">A zone</option><option value="Home">Whole home</option></select></Field>
                <Field label="Which"><select required className={inputClass} value={grant.scopeId} onChange={(e) => setGrant({ ...grant, scopeId: e.target.value })}>{scopes(grant.scopeType).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
                <Field label="From"><input type="date" required className={inputClass} value={grant.validFrom} onChange={(e) => setGrant({ ...grant, validFrom: e.target.value })} /></Field>
                <Field label="Until"><input type="date" required min={grant.validFrom} className={inputClass} value={grant.validUntil} onChange={(e) => setGrant({ ...grant, validUntil: e.target.value })} /></Field>
              </div>
            </>
          )}
          {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button onClick={() => setDialog(null)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={busy}>{dialog === 'grant' ? 'Grant access' : 'Add member'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.name}?`}
        message="They lose access to this home immediately. Their account and history are kept."
        confirmLabel="Remove member"
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={() => { if (removing) void run(`${base}/members/${removing.userId}`, undefined, 'DELETE', `${removing.name} removed.`); setRemoving(null); }}
      />
    </div>
  );
}
