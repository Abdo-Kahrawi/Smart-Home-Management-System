import React, { useMemo, useState } from 'react';
import { Plus, Play, Trash2 } from 'lucide-react';
import { useShems } from '../../context/ShemsContext';
import { createId, nowTimestamp } from '../../lib/format';
import { getPermissions } from '../../lib/permissions';
import { ActionType, AutomationAction, AutomationRule, TriggerType } from '../../types/shems';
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

const TRIGGER_TYPES: TriggerType[] = [
  'Time',
  'Device State',
  'Energy Threshold',
  'Tariff Period',
  'Demand-Response Event',
];

export function AutomationsModule() {
  const { db, selectedHome, activeRole, updateDb, addAuditLog, notify } = useShems();
  const perms = getPermissions(activeRole);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AutomationRule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AutomationRule | null>(null);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState<{
    name: string;
    description: string;
    triggerType: TriggerType;
    triggerCondition: string;
    thresholdValue: string;
    actions: { type: ActionType; targetLabel: string; parameter: string }[];
  }>({
    name: '',
    description: '',
    triggerType: 'Energy Threshold',
    triggerCondition: 'Whole-home power > threshold',
    thresholdValue: '6.0 kW',
    actions: [{ type: 'Notification', targetLabel: 'Household Alert', parameter: 'Notify owner' }],
  });

  const rules = useMemo(
    () => db.automationRules.filter((r) => r.homeId === selectedHome.id),
    [db.automationRules, selectedHome.id]
  );
  const executions = useMemo(
    () => db.automationExecutions.filter((e) => e.homeId === selectedHome.id).slice(0, 12),
    [db.automationExecutions, selectedHome.id]
  );

  const openCreate = () => {
    setEditing(null);
    setFormError('');
    setForm({
      name: '',
      description: '',
      triggerType: 'Energy Threshold',
      triggerCondition: 'Whole-home power > threshold',
      thresholdValue: '6.0 kW',
      actions: [{ type: 'Notification', targetLabel: 'Household Alert', parameter: 'Threshold exceeded' }],
    });
    setModalOpen(true);
  };

  const openEdit = (rule: AutomationRule) => {
    setEditing(rule);
    setFormError('');
    setForm({
      name: rule.name,
      description: rule.description,
      triggerType: rule.triggerType,
      triggerCondition: rule.triggerCondition,
      thresholdValue: rule.thresholdValue,
      actions: rule.actions.map((a) => ({ type: a.type, targetLabel: a.targetLabel, parameter: a.parameter })),
    });
    setModalOpen(true);
  };

  const saveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.triggerCondition.trim()) {
      setFormError('Rule name and trigger condition are required.');
      return;
    }
    const builtActions: AutomationAction[] = form.actions
      .filter((a) => a.parameter.trim())
      .map((a, idx) => ({
        id: createId('act'),
        order: idx + 1,
        type: a.type,
        targetId: createId('tgt'),
        targetLabel: a.targetLabel.trim() || a.type,
        parameter: a.parameter.trim(),
      }));

    if (builtActions.length === 0) {
      setFormError('Add at least one action.');
      return;
    }

    if (editing) {
      updateDb((prev) => ({
        ...prev,
        automationRules: prev.automationRules.map((r) =>
          r.id === editing.id
            ? {
                ...r,
                name: form.name.trim(),
                description: form.description.trim(),
                triggerType: form.triggerType,
                triggerCondition: form.triggerCondition.trim(),
                thresholdValue: form.thresholdValue.trim(),
                actions: builtActions,
              }
            : r
        ),
      }));
      addAuditLog({ actionType: 'Automation Updated', entity: form.name.trim(), details: `Trigger: ${form.triggerType}`, status: 'Success' });
      notify(`Updated rule "${form.name.trim()}".`);
    } else {
      const rule: AutomationRule = {
        id: createId('rule'),
        homeId: selectedHome.id,
        name: form.name.trim(),
        description: form.description.trim(),
        enabled: true,
        triggerType: form.triggerType,
        triggerCondition: form.triggerCondition.trim(),
        thresholdValue: form.thresholdValue.trim(),
        actions: builtActions,
        lastTriggeredAt: null,
      };
      updateDb((prev) => ({ ...prev, automationRules: [rule, ...prev.automationRules] }));
      addAuditLog({ actionType: 'Automation Created', entity: rule.name, details: `Trigger: ${rule.triggerType}`, status: 'Success' });
      notify(`Created automation rule "${rule.name}" (demo only).`);
    }
    setModalOpen(false);
  };

  const toggleRule = (rule: AutomationRule, next: boolean) => {
    updateDb((prev) => ({
      ...prev,
      automationRules: prev.automationRules.map((r) => (r.id === rule.id ? { ...r, enabled: next } : r)),
    }));
    addAuditLog({
      actionType: 'Automation Toggled',
      entity: rule.name,
      details: next ? 'Rule enabled (demo)' : 'Rule disabled (demo)',
      status: 'Success',
    });
    notify(`${rule.name} ${next ? 'enabled' : 'disabled'} in demo mode.`);
  };

  const simulateRun = (rule: AutomationRule) => {
    const ts = nowTimestamp();
    const summary = rule.actions.map((a) => `${a.targetLabel}: ${a.parameter}`).join('; ');
    updateDb((prev) => ({
      ...prev,
      automationRules: prev.automationRules.map((r) => (r.id === rule.id ? { ...r, lastTriggeredAt: ts } : r)),
      automationExecutions: [
        {
          id: createId('ex'),
          ruleId: rule.id,
          homeId: rule.homeId,
          ruleName: rule.name,
          timestamp: ts,
          triggerDetail: `Manual demo test (${rule.triggerType})`,
          result: 'Success (Demo)' as const,
          actionsSummary: summary,
        },
        ...prev.automationExecutions,
      ],
    }));
    addAuditLog({ actionType: 'Automation Test', entity: rule.name, details: `Simulated ${rule.actions.length} actions`, status: 'Demo Note' });
    notify(`Simulated execution of "${rule.name}". No real devices were controlled.`, 'info');
  };

  const removeRule = () => {
    if (!deleteTarget) return;
    updateDb((prev) => ({
      ...prev,
      automationRules: prev.automationRules.filter((r) => r.id !== deleteTarget.id),
    }));
    notify(`Deleted rule "${deleteTarget.name}".`);
    setDeleteTarget(null);
  };

  return (
    <div>
      <PageHeader
        title="Automations"
        subtitle="Define demo trigger-condition-action rules. This simulation logs test executions locally and does not control physical devices."
        actions={
          <Button
            variant="primary"
            disabled={!perms.canManageAutomations}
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
              description="Create rules responding to time windows, device states, energy thresholds, tariff periods, or demand-response events."
            />
          </Panel>
        ) : (
          rules.map((rule) => (
            <Panel
              key={rule.id}
              title={rule.name}
              subtitle={`${rule.triggerType} · ${rule.triggerCondition}${rule.thresholdValue ? ` · ${rule.thresholdValue}` : ''}`}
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
                <p className="text-xs font-medium text-slate-700 mb-2">Ordered Actions</p>
                <ol className="space-y-1.5 text-xs text-slate-700">
                  {rule.actions.map((a) => (
                    <li key={a.id} className="flex items-baseline gap-2">
                      <span className="font-mono tabular-nums text-slate-400">{a.order}.</span>
                      <span className="font-medium text-slate-900">{a.type}</span>
                      <span className="text-slate-400" aria-hidden="true">·</span>
                      <span>{a.targetLabel} — {a.parameter}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 font-mono tabular-nums">
                  Last run: {rule.lastTriggeredAt ?? 'Never'}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!perms.canManageAutomations}
                    onClick={() => simulateRun(rule)}
                  >
                    <Play className="w-3 h-3" />
                    Test Run (Demo)
                  </Button>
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

      {/* Execution History */}
      <Panel title="Demo Execution History" subtitle="Simulated trigger events logged locally" noPadding>
        {executions.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No execution entries recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Timestamp</th>
                  <th className="text-left font-medium px-4 py-2.5">Rule</th>
                  <th className="text-left font-medium px-4 py-2.5">Trigger Detail</th>
                  <th className="text-left font-medium px-4 py-2.5">Actions</th>
                  <th className="text-left font-medium px-5 py-2.5">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {executions.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-2.5 font-mono tabular-nums text-slate-500 whitespace-nowrap">{ex.timestamp}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{ex.ruleName}</td>
                    <td className="px-4 py-2.5 text-slate-600">{ex.triggerDetail}</td>
                    <td className="px-4 py-2.5 text-slate-600">{ex.actionsSummary}</td>
                    <td className="px-5 py-2.5"><StatusText status={ex.result} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Trigger Type">
              <select
                className={inputClass}
                value={form.triggerType}
                onChange={(e) => setForm({ ...form, triggerType: e.target.value as TriggerType })}
              >
                {TRIGGER_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Threshold / Window">
              <input
                type="text"
                className={inputClass}
                value={form.thresholdValue}
                onChange={(e) => setForm({ ...form, thresholdValue: e.target.value })}
                placeholder="e.g., 6.5 kW or 17:00 – 21:00"
              />
            </Field>
          </div>
          <Field label="Trigger Condition">
            <input
              type="text"
              className={inputClass}
              value={form.triggerCondition}
              onChange={(e) => setForm({ ...form, triggerCondition: e.target.value })}
              placeholder="Describe when the rule triggers"
            />
          </Field>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">Ordered Actions</span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    actions: [...form.actions, { type: 'Device Command', targetLabel: 'Selected Device', parameter: '' }],
                  })
                }
                className="text-xs font-medium text-teal-700 hover:underline"
              >
                + Add action
              </button>
            </div>
            {form.actions.map((act, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <select
                  aria-label={`Action ${idx + 1} type`}
                  className={`${inputClass} sm:col-span-4`}
                  value={act.type}
                  onChange={(e) => {
                    const next = [...form.actions];
                    next[idx] = { ...next[idx], type: e.target.value as ActionType };
                    setForm({ ...form, actions: next });
                  }}
                >
                  <option value="Device Command">Device Command</option>
                  <option value="Scene Activation">Scene Activation</option>
                  <option value="Notification">Notification</option>
                </select>
                <input
                  type="text"
                  aria-label={`Action ${idx + 1} target`}
                  className={`${inputClass} sm:col-span-3`}
                  placeholder="Target"
                  value={act.targetLabel}
                  onChange={(e) => {
                    const next = [...form.actions];
                    next[idx] = { ...next[idx], targetLabel: e.target.value };
                    setForm({ ...form, actions: next });
                  }}
                />
                <input
                  type="text"
                  aria-label={`Action ${idx + 1} parameter`}
                  className={`${inputClass} sm:col-span-4`}
                  placeholder="Action detail"
                  value={act.parameter}
                  onChange={(e) => {
                    const next = [...form.actions];
                    next[idx] = { ...next[idx], parameter: e.target.value };
                    setForm({ ...form, actions: next });
                  }}
                />
                <button
                  type="button"
                  aria-label="Remove action"
                  disabled={form.actions.length === 1}
                  onClick={() => setForm({ ...form, actions: form.actions.filter((_, i) => i !== idx) })}
                  className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30 sm:col-span-1 justify-self-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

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
        message={`Delete "${deleteTarget?.name}" from local demo state?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={removeRule}
      />
    </div>
  );
}
