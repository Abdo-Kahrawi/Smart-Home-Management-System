import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { RecordOp } from '../../lib/api';
import { ActionDraft, ActionEditor, actionColumns, checkActions, newAction } from '../ui/ActionEditor';
import { getPermissions } from '../../lib/permissions';
import { AutomationRule, TriggerType } from '../../types/shems';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
  Modal,
  PageHeader,
  Panel,
  StatusText,
  ToggleSwitch,
} from '../ui/Primitives';

interface RuleForm {
  name: string;
  description: string;
  triggerType: TriggerType;
  operator: string;
  threshold: string;
  time: string;
  actions: ActionDraft[];
}

const describeTrigger = (f: RuleForm) => (f.triggerType === 'Time' ? `Time = ${f.time}` : f.triggerType === 'Energy' ? `Home power ${f.operator} ${f.threshold} W` : `Device state ${f.operator} ${f.threshold}`);

// Children first: ACTION_TRIGGER refers to both AUTOMATION_ACTION and AUTOMATION_TRIGGER.
const clearRule = (id: string): RecordOp[] => ['action_trigger', 'automation_action', 'automation_trigger'].map((table) => ({ type: 'delete', table, key: { rule_id: id }, optional: true }));

export function AutomationsModule() {
  const { db, selectedHome, activeRole, saveRecords, account } = useShems();
  const perms = getPermissions(activeRole);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AutomationRule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AutomationRule | null>(null);
  const [formError, setFormError] = useState('');

  const devices = useMemo(() => db.devices.filter((d) => d.homeId === selectedHome.id && d.capabilities.length > 0), [db.devices, selectedHome.id]);
  const [form, setForm] = useState<RuleForm>({ name: '', description: '', triggerType: 'Time', operator: '>', threshold: '2000', time: '18:00', actions: [] });

  const rules = useMemo(
    () => db.automationRules.filter((r) => r.homeId === selectedHome.id),
    [db.automationRules, selectedHome.id]
  );
  const openCreate = () => {
    setEditing(null);
    setFormError('');
    setForm({ name: '', description: '', triggerType: 'Time', operator: '>', threshold: '2000', time: '18:00', actions: [newAction(devices)] });
    setModalOpen(true);
  };

  const openEdit = (rule: AutomationRule) => {
    setEditing(rule);
    setFormError('');
    setForm({
      name: rule.name, description: rule.description, triggerType: rule.triggerType, operator: rule.operator, threshold: String(rule.thresholdValue ?? 2000), time: rule.triggerTime || '18:00',
      actions: rule.actions.map((a) => ({ deviceId: a.targetId, type: a.type, value: a.type === 'SET' ? a.value : '' })),
    });
    setModalOpen(true);
  };

  const saveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const timed = form.triggerType === 'Time';
    const problem = !form.name.trim() ? 'Rule name is required.' : timed && !form.time ? 'Choose a time.' : !timed && (form.threshold.trim() === '' || !Number.isFinite(Number(form.threshold))) ? 'Threshold must be a number.' : checkActions(form.actions, devices);
    if (problem) {
      setFormError(problem);
      return;
    }
    const rule = { automation_name: form.name.trim(), description: form.description.trim(), condition: describeTrigger(form) };
    const ruleId = editing ? editing.id : { ref: 0, column: 'rule_id' };
    const saved = await saveRecords(editing ? 'Automation updated' : 'Automation created', [
      editing ? { type: 'update', table: 'automation_rule', key: { rule_id: editing.id }, values: rule } : { type: 'insert', table: 'automation_rule', values: { ...rule, status: 'Active', home_id: selectedHome.id, created_by: account.id } },
      ...(editing ? clearRule(editing.id) : []),
      { type: 'insert', table: 'automation_trigger', values: { rule_id: ruleId, trigger_id: 1, trigger_type: form.triggerType, operator: timed ? '=' : form.operator, threshold_value: timed ? null : Number(form.threshold), trigger_time: timed ? form.time : null } },
      ...form.actions.flatMap((a, i): RecordOp[] => [
        { type: 'insert', table: 'automation_action', values: { rule_id: ruleId, action_num: i + 1, ...actionColumns(a, i) } },
        { type: 'insert', table: 'action_trigger', values: { rule_id: ruleId, trigger_id: 1, action_num: i + 1 } },
      ]),
    ], `Saved ${rule.automation_name}.`);
    if (saved) setModalOpen(false);
  };

  const toggleRule = (rule: AutomationRule, next: boolean) =>
    saveRecords('Automation status', [{ type: 'update', table: 'automation_rule', key: { rule_id: rule.id }, values: { status: next ? 'Active' : 'Disabled' } }], `${rule.name} ${next ? 'enabled' : 'disabled'}.`);

  const removeRule = async () => {
    if (!deleteTarget) return;
    await saveRecords('Automation deleted', [...clearRule(deleteTarget.id), { type: 'delete', table: 'automation_rule', key: { rule_id: deleteTarget.id } }], `Deleted ${deleteTarget.name}.`);
    setDeleteTarget(null);
  };

  return (
    <div>
      <PageHeader
        title="Automations"
        subtitle="Rules that act on devices when a condition is met. Rules are stored in the database; nothing runs them automatically yet."
        actions={
          <Button
            variant="primary"
            disabled={!perms.canManageAutomations || devices.length === 0}
            title={perms.canManageAutomations ? 'Create automation rule' : `Restricted for ${activeRole} role`}
            onClick={openCreate}
          >
            <Plus className="w-3.5 h-3.5" />
            New Rule
          </Button>
        }
      />

      <div className="space-y-4 mb-8">
        {rules.length === 0 ? (
          <Panel>
            <EmptyState
              title="No automation rules configured"
              description="Create a rule that starts at a time, at a power level, or on a device state."
            />
          </Panel>
        ) : (
          rules.map((rule) => (
            <Panel
              key={rule.id}
              title={rule.name}
              subtitle={`When ${rule.triggerCondition}`}
              actions={
                <div className="flex items-center gap-3">
                  <StatusText status={rule.enabled ? 'Enabled' : 'Disabled'} className="text-xs" />
                  <ToggleSwitch
                    checked={rule.enabled}
                    disabled={!perms.canManageAutomations}
                    label={`Toggle ${rule.name}`}
                    onChange={(next) => toggleRule(rule, next)}
                  />
                </div>
              }
            >
              <p className="text-sm text-slate-600">{rule.description}</p>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-700 mb-2">Actions</p>
                <ol className="space-y-1.5 text-xs text-slate-700">
                  {rule.actions.map((a) => (
                    <li key={a.id} className="flex items-baseline gap-2">
                      <span className="font-mono tabular-nums text-slate-400">{a.order}.</span>
                      <span className="font-medium text-slate-900">{a.targetLabel}</span>
                      <span className="text-slate-400" aria-hidden="true">·</span>
                      <span>{a.parameter}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="mt-4 flex justify-end">
                <div className="flex items-center gap-2">
                  {perms.canManageAutomations && (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => openEdit(rule)}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(rule)} aria-label={`Delete ${rule.name}`}>
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </Panel>
          ))
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Automation Rule' : 'New Automation Rule'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={saveRule} className="space-y-4">
          <Field label="Rule Name">
            <input
              type="text"
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Off-Peak Dishwasher Delay"
            />
          </Field>
          <Field label="Description">
            <input
              type="text"
              className={inputClass}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Explain what this automation achieves"
            />
          </Field>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Starts on">
              <select className={inputClass} value={form.triggerType} onChange={(e) => setForm({ ...form, triggerType: e.target.value as TriggerType })}><option>Time</option><option>Energy</option><option>Device State</option></select>
            </Field>
            {form.triggerType === 'Time' ? (
              <Field label="Time"><input type="time" className={inputClass} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></Field>
            ) : (
              <>
                <Field label="Comparison">
                  <select className={inputClass} value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value })}><option value=">">More than</option><option value="<">Less than</option><option value="=">Equal to</option></select>
                </Field>
                <Field label={form.triggerType === 'Energy' ? 'Power (W)' : 'Value'}><input inputMode="decimal" className={inputClass} value={form.threshold} onChange={(e) => setForm({ ...form, threshold: e.target.value })} /></Field>
              </>
            )}
          </div>
          <ActionEditor devices={devices} actions={form.actions} onChange={(actions) => setForm({ ...form, actions })} />

          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Rule</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete automation rule?"
        message={`Delete "${deleteTarget?.name}" and its triggers and actions?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={removeRule}
      />
    </div>
  );
}
