import { Trash2 } from 'lucide-react';
import { ActionType, Device } from '../../types/shems';
import { inputClass } from './Primitives';

export interface ActionDraft {
  deviceId: string;
  type: ActionType;
  value: string;
}

export const newAction = (devices: Device[]): ActionDraft => ({ deviceId: devices[0]?.id ?? '', type: 'ON', value: '' });

/** Explains what is wrong with the list, or returns an empty string. */
export function checkActions(actions: ActionDraft[], devices: Device[]): string {
  if (!actions.length) return 'Add at least one device action.';
  for (const a of actions) {
    const device = devices.find((d) => d.id === a.deviceId);
    if (!device) return 'Choose a device for every action.';
    if (a.type !== 'SET') continue;
    const [min, max] = device.capabilities.includes('thermostat') ? [16, 30] : [0, 100];
    const value = Number(a.value);
    if (a.value.trim() === '' || !Number.isInteger(value) || value < min || value > max) return `${device.name}: enter a whole number from ${min} to ${max}.`;
  }
  return '';
}

export const actionColumns = (a: ActionDraft, index: number) => ({
  action_type: a.type, action_value: a.type === 'SET' ? a.value.trim() : a.type, execution_order: index + 1, device_id: a.deviceId,
});

export function ActionEditor({ devices, actions, onChange }: { devices: Device[]; actions: ActionDraft[]; onChange: (next: ActionDraft[]) => void }) {
  const patch = (index: number, change: Partial<ActionDraft>) => onChange(actions.map((a, i) => (i === index ? { ...a, ...change } : a)));
  return (
    <fieldset className="space-y-2.5">
      <legend className="text-sm font-medium text-slate-700 mb-1">Device actions, in order</legend>
      {actions.map((a, i) => {
        const settable = devices.find((d) => d.id === a.deviceId)?.capabilities.some((c) => c !== 'on_off') ?? false;
        return (
          <div key={i} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <select
              aria-label={`Action ${i + 1} device`}
              className={inputClass}
              value={a.deviceId}
              onChange={(e) => patch(i, { deviceId: e.target.value, type: a.type === 'SET' ? 'ON' : a.type, value: '' })}
            >
              {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select aria-label={`Action ${i + 1} type`} className={`${inputClass} sm:max-w-36`} value={a.type} onChange={(e) => patch(i, { type: e.target.value as ActionType })}>
              <option value="ON">Turn on</option>
              <option value="OFF">Turn off</option>
              {settable && <option value="SET">Set to</option>}
            </select>
            {a.type === 'SET' && <input aria-label={`Action ${i + 1} value`} inputMode="numeric" className={`${inputClass} sm:max-w-24`} value={a.value} onChange={(e) => patch(i, { value: e.target.value })} />}
            <button type="button" aria-label={`Remove action ${i + 1}`} disabled={actions.length === 1} onClick={() => onChange(actions.filter((_, x) => x !== i))} className="p-2.5 text-slate-500 hover:text-rose-600 disabled:opacity-30">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}
      <button type="button" onClick={() => onChange([...actions, newAction(devices)])} className="text-sm font-medium text-teal-700 hover:underline">Add another action</button>
    </fieldset>
  );
}
