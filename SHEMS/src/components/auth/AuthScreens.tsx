import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Zap } from 'lucide-react';
import { Account, api, ApiError, messageOf } from '../../lib/api';
import { Button, Field, inputClass } from '../ui/Primitives';

type Mode = 'login' | 'mfa' | 'register';

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <input {...props} type={visible ? 'text' : 'password'} className={`${inputClass} pr-11`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 w-11 inline-flex items-center justify-center text-slate-500 hover:text-slate-900"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </span>
  );
}

export function FormError({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="text-sm text-rose-900 bg-rose-50 border border-rose-300 rounded-md px-3 py-2">{message}</p>
  ) : null;
}

/** Cutaway house: the same room-by-room picture the overview draws from live data. */
function HouseCutaway() {
  const room = (x: number, y: number, w: number, lit: boolean) => (
    <rect key={`${x}-${y}`} x={x} y={y} width={w} height={74} rx={3} fill={lit ? 'var(--color-lit)' : 'var(--color-rail-raised)'} stroke="var(--color-rail-line)" strokeWidth={2} />
  );
  return (
    <svg viewBox="0 0 420 330" className="w-full max-w-md" aria-hidden="true">
      <path d="M30 118 L210 22 L390 118 Z" fill="var(--color-rail-raised)" stroke="var(--color-rail-line)" strokeWidth={2} strokeLinejoin="round" />
      <path d="M252 45 L340 92 L326 100 L238 53 Z" fill="#7fb8ae" opacity={0.55} />
      {room(50, 126, 100, true)}
      {room(156, 126, 120, false)}
      {room(282, 126, 88, false)}
      {room(50, 206, 150, true)}
      {room(206, 206, 70, true)}
      {room(282, 206, 88, false)}
      <path d="M20 288 H400" stroke="var(--color-rail-text)" strokeWidth={2} strokeLinecap="round" />
      <path d="M125 206 v18 M115 224 h20 l-4 9 h-12 z" fill="#5c4205" stroke="#5c4205" strokeWidth={2} />
      <path d="M100 126 v14 M91 140 h18 l-4 8 h-10 z" fill="#5c4205" stroke="#5c4205" strokeWidth={2} />
      <rect x={228} y={232} width={26} height={48} rx={2} fill="#5c4205" opacity={0.75} />
    </svg>
  );
}

export function AuthScreens({ onSignedIn, notice }: { onSignedIn: (user: Account) => void; notice?: string }) {
  const [mode, setMode] = useState<Mode>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [field, setField] = useState<string | undefined>();
  const [form, setForm] = useState({
    email: '', password: '', code: '', firstName: '', lastName: '', phone: '',
    homeName: '', homeType: 'Residential', address: '', city: '', postalCode: '', country: 'Egypt',
  });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) firstRender.current = false;
    else if (mode !== 'mfa') headingRef.current?.focus();
  }, [mode]);

  const go = (next: Mode) => {
    setError('');
    setField(undefined);
    setForm((f) => ({ ...f, code: '', password: next === 'mfa' ? '' : f.password }));
    setMode(next);
  };
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    'aria-invalid': field === key || undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setField(undefined);
    try {
      const body = mode === 'login' ? { email: form.email, password: form.password } : mode === 'mfa' ? { code: form.code.replace(/\s/g, '') } : form;
      const result = await api<{ user?: Account; mfaRequired?: boolean }>(`/auth/${mode}`, body);
      if (result.mfaRequired) go('mfa');
      else if (result.user) return onSignedIn(result.user);
    } catch (err) {
      if (err instanceof ApiError && err.restart) go('login');
      setError(messageOf(err));
      if (err instanceof ApiError) setField(err.field);
      setForm((f) => ({ ...f, code: '' }));
    }
    setBusy(false);
  };

  const title = { login: 'Sign in', mfa: 'Enter your verification code', register: 'Create your account' }[mode];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] bg-slate-50">
      <aside className="on-rail bg-rail text-rail-text px-6 py-5 lg:p-12 flex lg:flex-col lg:justify-between items-center lg:items-start gap-8">
        <span className="flex items-center gap-2.5 text-[#f3f7f6]">
          <Zap className="w-6 h-6 text-[#ffe7a8]" aria-hidden="true" />
          <span className="font-display text-xl font-bold">SHEMS</span>
        </span>
        <div className="hidden lg:block w-full">
          <HouseCutaway />
          <p className="font-display text-2xl font-semibold text-[#f3f7f6] mt-8 max-w-md leading-snug">See which rooms are using power, and switch off what you don&apos;t need.</p>
        </div>
        <p className="text-sm ml-auto lg:ml-0">Smart Home Energy Management System</p>
      </aside>

      <main className="flex items-start lg:items-center justify-center px-5 py-10">
        <form onSubmit={submit} className={`w-full ${mode === 'register' ? 'max-w-xl' : 'max-w-sm'} space-y-5`}>
          <div>
            <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-slate-900 outline-none">{title}</h1>
            {mode === 'mfa' && <p className="mt-2 text-sm text-slate-600">Open your authenticator app and type the 6-digit code for SHEMS.</p>}
            {mode === 'register' && <p className="mt-2 text-sm text-slate-600">You&apos;ll be the Home Owner of the home you add here. To join an existing home, sign up first and then ask its owner to add your email.</p>}
          </div>

          {mode === 'login' && notice && !error && <p role="status" className="text-sm text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3 py-2">{notice}</p>}

          {mode === 'login' && (
            <>
              <Field label="Email"><input type="email" required autoFocus autoComplete="username" maxLength={254} className={inputClass} {...bind('email')} /></Field>
              <Field label="Password"><PasswordInput required autoComplete="current-password" maxLength={128} {...bind('password')} /></Field>
            </>
          )}

          {mode === 'mfa' && (
            <Field label="6-digit code">
              <input required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} className={`${inputClass} font-mono text-xl tracking-widest`} {...bind('code')} />
            </Field>
          )}

          {mode === 'register' && (
            <>
              <fieldset className="space-y-4">
                <legend className="text-sm font-semibold text-slate-900 mb-3">About you</legend>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="First name"><input required autoComplete="given-name" maxLength={100} className={inputClass} {...bind('firstName')} /></Field>
                  <Field label="Last name"><input required autoComplete="family-name" maxLength={100} className={inputClass} {...bind('lastName')} /></Field>
                  <Field label="Email"><input type="email" required autoComplete="username" maxLength={254} className={inputClass} {...bind('email')} /></Field>
                  <Field label="Phone (optional)"><input type="tel" autoComplete="tel" maxLength={32} className={inputClass} {...bind('phone')} /></Field>
                </div>
                <Field label="Password" hint="At least 8 characters, with a letter and a number."><PasswordInput required minLength={8} maxLength={128} autoComplete="new-password" {...bind('password')} /></Field>
              </fieldset>
              <fieldset className="border-t border-slate-200 pt-5">
                <legend className="sr-only">Your home</legend>
                <p className="text-sm font-semibold text-slate-900 mb-3" aria-hidden="true">Your home</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Home name"><input required maxLength={100} className={inputClass} {...bind('homeName')} /></Field>
                  <Field label="Type"><select className={inputClass} {...bind('homeType')}><option>Residential</option><option>Commercial</option></select></Field>
                  <Field label="Street address"><input required autoComplete="street-address" maxLength={200} className={inputClass} {...bind('address')} /></Field>
                  <Field label="City"><input required autoComplete="address-level2" maxLength={100} className={inputClass} {...bind('city')} /></Field>
                  <Field label="Postal code"><input required autoComplete="postal-code" maxLength={20} className={inputClass} {...bind('postalCode')} /></Field>
                  <Field label="Country"><input required autoComplete="country-name" maxLength={100} className={inputClass} {...bind('country')} /></Field>
                </div>
              </fieldset>
            </>
          )}

          <FormError message={error} />
          <Button type="submit" variant="primary" disabled={busy} className="w-full min-h-[44px]">
            {busy ? 'Please wait' : { login: 'Sign in', mfa: 'Verify', register: 'Create account' }[mode]}
          </Button>

          {mode === 'login' ? (
            <p className="text-sm text-slate-600">New to SHEMS? <button type="button" onClick={() => go('register')} className="font-semibold text-teal-700 underline underline-offset-2">Create an account</button></p>
          ) : (
            <button type="button" onClick={() => go('login')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700"><ArrowLeft className="w-4 h-4" />Back to sign in</button>
          )}
        </form>
      </main>
    </div>
  );
}
