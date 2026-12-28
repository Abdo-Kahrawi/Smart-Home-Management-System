import React, { useState } from 'react';
import { useShems } from '../../context/ShemsContext';
import { Account, api, messageOf } from '../../lib/api';
import { Button, Field, inputClass, Modal } from '../ui/Primitives';
import { FormError, PasswordInput } from './AuthScreens';

export function AccountDialog({ onClose }: { onClose: () => void }) {
  const { account, setAccount, notify } = useShems();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [mfaPassword, setMfaPassword] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState({ password: '', mfa: '' });
  const [busy, setBusy] = useState(false);

  const run = (area: 'password' | 'mfa', work: () => Promise<void>) => async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({ password: '', mfa: '' });
    try {
      await work();
    } catch (error) {
      setErrors({ password: '', mfa: '', [area]: messageOf(error) });
    }
    setBusy(false);
  };

  const changePassword = run('password', async () => {
    await api('/auth/password', { currentPassword: current, newPassword: next });
    setCurrent('');
    setNext('');
    notify('Password changed. Other devices were signed out.');
  });

  const submitMfa = run('mfa', async () => {
    if (account.mfaEnabled) {
      setAccount((await api<{ user: Account }>('/auth/mfa/disable', { currentPassword: mfaPassword })).user);
      notify('Two-step verification is off.');
    } else if (!secret) {
      setSecret((await api<{ secret: string }>('/auth/mfa/setup', { currentPassword: mfaPassword })).secret);
    } else {
      setAccount((await api<{ user: Account }>('/auth/mfa/enable', { code: code.trim() })).user);
      setSecret('');
      setCode('');
      notify('Two-step verification is on.');
    }
    setMfaPassword('');
  });

  return (
    <Modal open onClose={onClose} title="Account security" subtitle={account.email}>
      <form onSubmit={changePassword} className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-900">Change password</h3>
        <Field label="Current password"><PasswordInput required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
        <Field label="New password" hint="At least 8 characters, with a letter and a number."><PasswordInput required minLength={8} maxLength={128} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
        <FormError message={errors.password} />
        <Button type="submit" variant="primary" disabled={busy}>Change password</Button>
      </form>

      <form onSubmit={submitMfa} className="space-y-4 border-t border-slate-200 mt-6 pt-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Two-step verification is {account.mfaEnabled ? 'on' : 'off'}</h3>
          <p className="text-sm text-slate-600 mt-1">{account.mfaEnabled ? 'Signing in asks for a code from your authenticator app.' : 'Ask for a code from an authenticator app each time you sign in.'}</p>
        </div>
        {secret ? (
          <>
            <div className="text-sm text-slate-700">
              <p>In your authenticator app, choose to enter a setup key, then type this key:</p>
              <p className="mt-2 font-mono text-slate-900 bg-slate-100 rounded-md px-3 py-2 break-all select-all">{secret.match(/.{1,4}/g)!.join(' ')}</p>
            </div>
            <Field label="6-digit code from the app"><input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" className={`${inputClass} font-mono`} value={code} onChange={(e) => setCode(e.target.value)} /></Field>
          </>
        ) : (
          <Field label="Current password"><PasswordInput required autoComplete="current-password" value={mfaPassword} onChange={(e) => setMfaPassword(e.target.value)} /></Field>
        )}
        <FormError message={errors.mfa} />
        <Button type="submit" variant={account.mfaEnabled ? 'danger' : 'primary'} disabled={busy}>
          {account.mfaEnabled ? 'Turn off' : secret ? 'Confirm and turn on' : 'Set up'}
        </Button>
      </form>
    </Modal>
  );
}
