import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { createId } from '../../lib/format';
import { canActivateScene, getPermissions } from '../../lib/permissions';
import { Scene, Schedule } from '../../types/shems';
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

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function SchedulesScenesModule() {
  const { db, selectedHome, activeRole, updateDb, activateSceneById, addAuditLog, notify } = useShems();
  const perms = getPermissions(activeRole);
  const [tab, setTab] = useState<'scenes' | 'schedules'>('scenes');

  const [sceneModal, setSceneModal] = useState<{ open: boolean; editing: Scene | null }>({ open: false, editing: null });
  const [scheduleModal, setScheduleModal] = useState<{ open: boolean; editing: Schedule | null }>({ open: false, editing: null });
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'scene' | 'schedule'; id: string; name: string } | null>(null);
  const [formError, setFormError] = useState('');

  const [sceneForm, setSceneForm] = useState({ name: '', description: '', deviceId: '', summary: 'Turn On · 50%' });
  const [scheduleForm, setScheduleForm] = useState<{ name: string; sceneId: string; time: string; days: string[] }>({
    name: '',
    sceneId: '',
    time: '07:00',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  });

  const scenes = useMemo(() => db.scenes.filter((s) => s.homeId === selectedHome.id), [db.scenes, selectedHome.id]);
  const schedules = useMemo(() => db.schedules.filter((s) => s.homeId === selectedHome.id), [db.schedules, selectedHome.id]);
  const devices = useMemo(() => db.devices.filter((d) => d.homeId === selectedHome.id), [db.devices, selectedHome.id]);

  const openSceneModal = (editing: Scene | null = null) => {
    setFormError('');
    setSceneForm(
      editing
        ? {
            name: editing.name,
            description: editing.description,
            deviceId: editing.actions[0]?.deviceId ?? devices[0]?.id ?? '',
            summary: editing.actions[0]?.summary ?? 'Turn On',
          }
        : { name: '', description: '', deviceId: devices[0]?.id ?? '', summary: 'Turn On · 60%' }
    );
    setSceneModal({ open: true, editing });
  };

  const saveScene = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sceneForm.name.trim()) {
      setFormError('Scene name is required.');
      return;
    }
    const dev = devices.find((d) => d.id === sceneForm.deviceId);
    if (sceneModal.editing) {
      updateDb((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) =>
          s.id === sceneModal.editing!.id
            ? { ...s, name: sceneForm.name.trim(), description: sceneForm.description.trim() }
            : s
        ),
      }));
      notify(`Updated scene "${sceneForm.name.trim()}".`);
    } else {
      const sc: Scene = {
        id: createId('sc'),
        homeId: selectedHome.id,
        name: sceneForm.name.trim(),
        description: sceneForm.description.trim() || 'Custom household scene.',
        presetKey: 'Custom',
        lastActivatedAt: null,
        actions: dev
          ? [{ deviceId: dev.id, deviceLabel: dev.name, summary: sceneForm.summary.trim() || 'On', patch: { powerOn: true } }]
          : [],
      };
      updateDb((prev) => ({ ...prev, scenes: [...prev.scenes, sc] }));
      addAuditLog({ actionType: 'Scene Created', entity: sc.name, details: 'Added custom demo scene', status: 'Success' });
      notify(`Created scene "${sc.name}".`);
    }
    setSceneModal({ open: false, editing: null });
  };

  const openScheduleModal = (editing: Schedule | null = null) => {
    setFormError('');
    setScheduleForm(
      editing
        ? { name: editing.name, sceneId: editing.sceneId, time: editing.time, days: [...editing.days] }
        : { name: '', sceneId: scenes[0]?.id ?? '', time: '22:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] }
    );
    setScheduleModal({ open: true, editing });
  };

  const saveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleForm.name.trim() || !scheduleForm.sceneId || scheduleForm.days.length === 0) {
      setFormError('Name, linked scene, and at least one day are required.');
      return;
    }
    if (scheduleModal.editing) {
      updateDb((prev) => ({
        ...prev,
        schedules: prev.schedules.map((s) =>
          s.id === scheduleModal.editing!.id
            ? { ...s, name: scheduleForm.name.trim(), sceneId: scheduleForm.sceneId, time: scheduleForm.time, days: scheduleForm.days }
            : s
        ),
      }));
      notify(`Updated schedule "${scheduleForm.name.trim()}".`);
    } else {
      const sch: Schedule = {
        id: createId('sch'),
        homeId: selectedHome.id,
        name: scheduleForm.name.trim(),
        sceneId: scheduleForm.sceneId,
        time: scheduleForm.time,
        days: scheduleForm.days,
        enabled: true,
        lastRunAt: null,
      };
      updateDb((prev) => ({ ...prev, schedules: [...prev.schedules, sch] }));
      addAuditLog({ actionType: 'Schedule Created', entity: sch.name, details: `${sch.time} (${sch.days.join(', ')})`, status: 'Success' });
      notify(`Added schedule "${sch.name}".`);
    }
    setScheduleModal({ open: false, editing: null });
  };

  const toggleSchedule = (sch: Schedule, next: boolean) => {
    updateDb((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) => (s.id === sch.id ? { ...s, enabled: next } : s)),
    }));
    notify(`Schedule "${sch.name}" ${next ? 'enabled' : 'disabled'}.`);
  };

  const toggleDay = (day: string) => {
    setScheduleForm((prev) => ({
      ...prev,
      days: prev.days.includes(day) ? prev.days.filter((d) => d !== day) : [...prev.days, day],
    }));
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'scene') {
      updateDb((prev) => ({
        ...prev,
        scenes: prev.scenes.filter((s) => s.id !== deleteTarget.id),
        schedules: prev.schedules.filter((sch) => sch.sceneId !== deleteTarget.id),
      }));
      notify(`Deleted scene "${deleteTarget.name}".`);
    } else {
      updateDb((prev) => ({
        ...prev,
        schedules: prev.schedules.filter((s) => s.id !== deleteTarget.id),
      }));
      notify(`Deleted schedule "${deleteTarget.name}".`);
    }
    setDeleteTarget(null);
  };

  return (
    <div>
      <PageHeader
        title="Schedules & Scenes"
        subtitle="Activate multi-device presets in demo mode and manage recurring time schedules."
        actions={
          tab === 'scenes' ? (
            <Button variant="primary" disabled={!perms.canManageSchedules} onClick={() => openSceneModal(null)}>
              <Plus className="w-3.5 h-3.5" />
              New Scene
            </Button>
          ) : (
            <Button
              variant="primary"
              disabled={!perms.canManageSchedules || scenes.length === 0}
              onClick={() => openScheduleModal(null)}
            >
              <Plus className="w-3.5 h-3.5" />
              New Schedule
            </Button>
          )
        }
      />

      <div className="mb-5">
        <SegmentedTabs
          ariaLabel="Schedules and scenes tabs"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'scenes', label: 'Scenes', count: scenes.length },
            { value: 'schedules', label: 'Schedules', count: schedules.length },
          ]}
        />
      </div>

      {tab === 'scenes' ? (
        scenes.length === 0 ? (
          <Panel>
            <EmptyState title="No scenes defined" description="Create a scene preset such as Home, Away, Sleep, Movie, or Eco." />
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {scenes.map((scene) => {
              const allowed = canActivateScene(activeRole, scene.presetKey);
              return (
                <Panel
                  key={scene.id}
                  title={scene.name}
                  subtitle={`${scene.actions.length} device actions · ${scene.lastActivatedAt ? `Last run ${scene.lastActivatedAt}` : 'Not activated yet'}`}
                >
                  <p className="text-sm text-slate-600">{scene.description}</p>
                  <ul className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                    {scene.actions.map((act, i) => (
                      <li key={`${act.deviceId}-${i}`} className="flex items-center justify-between gap-2">
                        <span className="text-slate-700 truncate">{act.deviceLabel}</span>
                        <span className="font-mono text-slate-500 shrink-0">{act.summary}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={!allowed}
                      title={allowed ? `Activate ${scene.name}` : `Restricted for ${activeRole} role`}
                      onClick={() => activateSceneById(scene.id)}
                    >
                      Activate Scene
                    </Button>
                    {perms.canManageSchedules && (
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openSceneModal(scene)}>Edit</Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteTarget({ kind: 'scene', id: scene.id, name: scene.name })}
                          aria-label={`Delete ${scene.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        </Button>
                      </div>
                    )}
                  </div>
                </Panel>
              );
            })}
          </div>
        )
      ) : (
        <Panel title="Recurring Schedules" subtitle="Demo schedule entries linked to household scenes" noPadding>
          {schedules.length === 0 ? (
            <EmptyState title="No schedules created" description="Add a recurring schedule to automatically apply a scene on selected days." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="text-left font-medium px-5 py-2.5">Schedule</th>
                    <th className="text-left font-medium px-4 py-2.5">Time</th>
                    <th className="text-left font-medium px-4 py-2.5">Days</th>
                    <th className="text-left font-medium px-4 py-2.5">Linked Scene</th>
                    <th className="text-left font-medium px-4 py-2.5">Status</th>
                    <th className="text-right font-medium px-5 py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schedules.map((sch) => {
                    const scene = scenes.find((s) => s.id === sch.sceneId);
                    return (
                      <tr key={sch.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <p className="font-medium text-slate-900">{sch.name}</p>
                          <p className="text-[11px] font-mono text-slate-400">Last run: {sch.lastRunAt ?? 'Never'}</p>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-slate-800">{sch.time}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{sch.days.join(', ')}</td>
                        <td className="px-4 py-3 text-xs font-medium text-teal-700">{scene?.name ?? 'Removed'}</td>
                        <td className="px-4 py-3 text-xs"><StatusText status={sch.enabled ? 'Enabled' : 'Disabled'} /></td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-3">
                            <ToggleSwitch
                              checked={sch.enabled}
                              disabled={!perms.canManageSchedules}
                              label={`Toggle ${sch.name}`}
                              onChange={(next) => toggleSchedule(sch, next)}
                            />
                            {perms.canManageSchedules && (
                              <>
                                <button type="button" onClick={() => openScheduleModal(sch)} className="text-xs font-medium text-slate-700 hover:underline">
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget({ kind: 'schedule', id: sch.id, name: sch.name })}
                                  className="text-xs font-medium text-rose-600 hover:underline"
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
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

      {/* Scene Modal */}
      <Modal
        open={sceneModal.open}
        onClose={() => setSceneModal({ open: false, editing: null })}
        title={sceneModal.editing ? 'Edit Scene' : 'New Scene'}
      >
        <form onSubmit={saveScene} className="space-y-4">
          <Field label="Scene Name">
            <input type="text" className={inputClass} value={sceneForm.name} onChange={(e) => setSceneForm({ ...sceneForm, name: e.target.value })} placeholder="e.g., Reading Evening" />
          </Field>
          <Field label="Description">
            <textarea rows={2} className={inputClass} value={sceneForm.description} onChange={(e) => setSceneForm({ ...sceneForm, description: e.target.value })} />
          </Field>
          {!sceneModal.editing && devices.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Initial Device">
                <select className={inputClass} value={sceneForm.deviceId} onChange={(e) => setSceneForm({ ...sceneForm, deviceId: e.target.value })}>
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Action Summary">
                <input type="text" className={inputClass} value={sceneForm.summary} onChange={(e) => setSceneForm({ ...sceneForm, summary: e.target.value })} />
              </Field>
            </div>
          )}
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setSceneModal({ open: false, editing: null })}>Cancel</Button>
            <Button type="submit" variant="primary">Save Scene</Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Modal */}
      <Modal
        open={scheduleModal.open}
        onClose={() => setScheduleModal({ open: false, editing: null })}
        title={scheduleModal.editing ? 'Edit Schedule' : 'New Schedule'}
      >
        <form onSubmit={saveSchedule} className="space-y-4">
          <Field label="Schedule Name">
            <input type="text" className={inputClass} value={scheduleForm.name} onChange={(e) => setScheduleForm({ ...scheduleForm, name: e.target.value })} placeholder="e.g., Late Night Eco" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Time">
              <input type="time" className={inputClass} value={scheduleForm.time} onChange={(e) => setScheduleForm({ ...scheduleForm, time: e.target.value })} />
            </Field>
            <Field label="Linked Scene">
              <select className={inputClass} value={scheduleForm.sceneId} onChange={(e) => setScheduleForm({ ...scheduleForm, sceneId: e.target.value })}>
                {scenes.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">Repeat Days</span>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((day) => {
                const selected = scheduleForm.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                      selected
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setScheduleModal({ open: false, editing: null })}>Cancel</Button>
            <Button type="submit" variant="primary">Save Schedule</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind}?`}
        message={`Delete "${deleteTarget?.name}" from local demo storage?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
