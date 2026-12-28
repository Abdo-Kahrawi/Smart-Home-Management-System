import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { RecordOp } from '../../lib/api';
import { ActionDraft, ActionEditor, actionColumns, checkActions, newAction } from '../ui/ActionEditor';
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
const FULL_DAY: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };

const clearSchedule = (id: string): RecordOp[] => ['schedule_day', 'schedule_scene'].map((table) => ({ type: 'delete', table, key: { schedule_id: id }, optional: true }));

export function SchedulesScenesModule() {
  const { db, selectedHome, activeRole, saveRecords, activateSceneById, account } = useShems();
  const perms = getPermissions(activeRole);
  const [tab, setTab] = useState<'scenes' | 'schedules'>('scenes');

  const [sceneModal, setSceneModal] = useState<{ open: boolean; editing: Scene | null }>({ open: false, editing: null });
  const [scheduleModal, setScheduleModal] = useState<{ open: boolean; editing: Schedule | null }>({ open: false, editing: null });
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'scene' | 'schedule'; id: string; name: string } | null>(null);
  const [formError, setFormError] = useState('');

  const [sceneForm, setSceneForm] = useState<{ name: string; description: string; enabled: boolean; actions: ActionDraft[] }>({ name: '', description: '', enabled: true, actions: [] });
  const [scheduleForm, setScheduleForm] = useState<{ name: string; sceneId: string; time: string; endTime: string; days: string[] }>({
    name: '',
    sceneId: '',
    time: '07:00',
    endTime: '07:05',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  });

  const scenes = useMemo(() => db.scenes.filter((s) => s.homeId === selectedHome.id), [db.scenes, selectedHome.id]);
  const schedules = useMemo(() => db.schedules.filter((s) => s.homeId === selectedHome.id), [db.schedules, selectedHome.id]);
  const devices = useMemo(() => db.devices.filter((d) => d.homeId === selectedHome.id && d.capabilities.length > 0), [db.devices, selectedHome.id]);

  const openSceneModal = (editing: Scene | null = null) => {
    setFormError('');
    setSceneForm(editing
      ? { name: editing.name, description: editing.description, enabled: editing.enabled, actions: editing.actions.map((a) => ({ deviceId: a.deviceId, type: a.type, value: a.type === 'SET' ? a.value : '' })) }
      : { name: '', description: '', enabled: true, actions: [newAction(devices)] });
    setSceneModal({ open: true, editing });
  };

  const saveScene = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = !sceneForm.name.trim() ? 'Scene name is required.' : checkActions(sceneForm.actions, devices);
    if (problem) {
      setFormError(problem);
      return;
    }
    const { editing } = sceneModal;
    const scene = { scene_name: sceneForm.name.trim(), description: sceneForm.description.trim(), status: sceneForm.enabled ? 'Active' : 'Disabled' };
    const sceneId = editing ? editing.id : { ref: 0, column: 'scene_id' };
    const actions: RecordOp[] = sceneForm.actions.map((a, i) => ({ type: 'insert', table: 'scene_action', values: { scene_id: sceneId, scene_action_id: i + 1, ...actionColumns(a, i) } }));
    const saved = await saveRecords(editing ? 'Scene updated' : 'Scene created', editing
      ? [{ type: 'update', table: 'scene', key: { scene_id: editing.id }, values: scene }, { type: 'delete', table: 'scene_action', key: { scene_id: editing.id }, optional: true }, ...actions]
      : [{ type: 'insert', table: 'scene', values: { ...scene, home_id: selectedHome.id, created_by: account.id } }, ...actions], `Saved ${scene.scene_name}.`);
    if (saved) setSceneModal({ open: false, editing: null });
  };

  const openScheduleModal = (editing: Schedule | null = null) => {
    setFormError('');
    setScheduleForm(
      editing
        ? { name: editing.name, sceneId: editing.sceneId, time: editing.time, endTime: editing.endTime, days: [...editing.days] }
        : { name: '', sceneId: scenes[0]?.id ?? '', time: '22:00', endTime: '22:05', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] }
    );
    setScheduleModal({ open: true, editing });
  };

  const saveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleForm.name.trim() || !scheduleForm.sceneId || !scheduleForm.time || !scheduleForm.endTime || scheduleForm.days.length === 0) {
      setFormError('Name, times, linked scene and at least one day are required.');
      return;
    }
    const { editing } = scheduleModal;
    const schedule = { schedule_name: scheduleForm.name.trim(), start_time: scheduleForm.time, end_time: scheduleForm.endTime, recurrence_type: scheduleForm.days.length === 7 ? 'Daily' : 'Weekly' };
    const scheduleId = editing ? editing.id : { ref: 0, column: 'schedule_id' };
    const children: RecordOp[] = [
      { type: 'insert', table: 'schedule_scene', values: { schedule_id: scheduleId, scene_id: scheduleForm.sceneId } },
      ...scheduleForm.days.map((d): RecordOp => ({ type: 'insert', table: 'schedule_day', values: { schedule_id: scheduleId, day_of_week: FULL_DAY[d] } })),
    ];
    const saved = await saveRecords(editing ? 'Schedule updated' : 'Schedule created', editing
      ? [{ type: 'update', table: 'schedule', key: { schedule_id: editing.id }, values: schedule }, ...clearSchedule(editing.id), ...children]
      : [{ type: 'insert', table: 'schedule', values: { ...schedule, status: 'Active', home_id: selectedHome.id, created_by: account.id } }, ...children], `Saved ${schedule.schedule_name}.`);
    if (saved) setScheduleModal({ open: false, editing: null });
  };

  const toggleSchedule = (sch: Schedule, next: boolean) =>
    saveRecords('Schedule status', [{ type: 'update', table: 'schedule', key: { schedule_id: sch.id }, values: { status: next ? 'Active' : 'Disabled' } }], `${sch.name} ${next ? 'enabled' : 'disabled'}.`);

  const toggleDay = (day: string) => {
    setScheduleForm((prev) => ({
      ...prev,
      days: prev.days.includes(day) ? prev.days.filter((d) => d !== day) : [...prev.days, day],
    }));
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { kind, id, name } = deleteTarget;
    await saveRecords(kind === 'scene' ? 'Scene deleted' : 'Schedule deleted', kind === 'scene'
      ? [{ type: 'delete', table: 'scene_action', key: { scene_id: id }, optional: true }, { type: 'delete', table: 'scene', key: { scene_id: id } }]
      : [...clearSchedule(id), { type: 'delete', table: 'schedule', key: { schedule_id: id } }], `Deleted ${name}.`);
    setDeleteTarget(null);
  };

  return (
    <div>
      <PageHeader
        title="Schedules & Scenes"
        subtitle="Scenes change several devices at once. Schedules are stored in the database; nothing runs them automatically yet."
        actions={
          tab === 'scenes' ? (
            <Button variant="primary" disabled={!perms.canManageSchedules || devices.length === 0} onClick={() => openSceneModal(null)}>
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
            <EmptyState title="No scenes defined" description="Create a scene to change several devices at once." />
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {scenes.map((scene) => {
              const allowed = canActivateScene(activeRole) && scene.enabled;
              return (
                <Panel
                  key={scene.id}
                  title={scene.name}
                  subtitle={`${scene.actions.length} device actions${scene.enabled ? '' : ' · Disabled'}`}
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
                      title={allowed ? `Activate ${scene.name}` : (scene.enabled ? `Restricted for ${activeRole} role` : 'This scene is disabled')}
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
        <Panel title="Recurring Schedules" subtitle="Each schedule runs one scene on the chosen days" noPadding>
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
                          <p className="text-[11px] font-mono text-slate-400">{sch.recurrence}, until {sch.endTime}</p>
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
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={sceneForm.enabled} onChange={(e) => setSceneForm({ ...sceneForm, enabled: e.target.checked })} />Scene can be activated</label>
          <ActionEditor devices={devices} actions={sceneForm.actions} onChange={(actions) => setSceneForm({ ...sceneForm, actions })} />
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
            <Field label="Starts">
              <input type="time" className={inputClass} value={scheduleForm.time} onChange={(e) => setScheduleForm({ ...scheduleForm, time: e.target.value })} />
            </Field>
            <Field label="Ends"><input type="time" className={inputClass} value={scheduleForm.endTime} onChange={(e) => setScheduleForm({ ...scheduleForm, endTime: e.target.value })} /></Field>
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
        message={`Delete "${deleteTarget?.name}" ? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
