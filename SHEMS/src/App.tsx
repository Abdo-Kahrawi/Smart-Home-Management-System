import React, { useCallback, useEffect, useState } from 'react';
import { AuthScreens } from './components/auth/AuthScreens';
import { AppShell } from './components/layout/AppShell';
import { AlertsModule } from './components/modules/AlertsModule';
import { AuditModule } from './components/modules/AuditModule';
import { AutomationsModule } from './components/modules/AutomationsModule';
import { BillingModule } from './components/modules/BillingModule';
import { DictionaryModule } from './components/modules/DictionaryModule';
import { DevicesModule } from './components/modules/DevicesModule';
import { EnergyModule } from './components/modules/EnergyModule';
import { HomesModule } from './components/modules/HomesModule';
import { MaintenanceModule } from './components/modules/MaintenanceModule';
import { MembersModule } from './components/modules/MembersModule';
import { OverviewModule } from './components/modules/OverviewModule';
import { RecordsModule } from './components/modules/RecordsModule';
import { SchedulesScenesModule } from './components/modules/SchedulesScenesModule';
import { SolarModule } from './components/modules/SolarModule';
import { Button } from './components/ui/Primitives';
import { ShemsProvider, useShems } from './context/ShemsContext';
import { Account, api, DashboardData, messageOf, SESSION_ENDED } from './lib/api';
import { configurePermissions } from './lib/permissions';

function ModuleRouter() {
  const { activeModule } = useShems();
  switch (activeModule) {
    case 'overview':
      return <OverviewModule />;
    case 'homes':
      return <HomesModule />;
    case 'devices':
      return <DevicesModule />;
    case 'energy':
      return <EnergyModule />;
    case 'automations':
      return <AutomationsModule />;
    case 'schedules':
      return <SchedulesScenesModule />;
    case 'alerts':
      return <AlertsModule />;
    case 'billing':
      return <BillingModule />;
    case 'solar':
      return <SolarModule />;
    case 'maintenance':
      return <MaintenanceModule />;
    case 'members':
      return <MembersModule />;
    case 'audit':
      return <AuditModule />;
    case 'records':
      return <RecordsModule />;
    case 'dictionary':
      return <DictionaryModule />;
    default:
      return <OverviewModule />;
  }
}

type Stage =
  | { name: 'loading' }
  | { name: 'signedOut'; notice?: string }
  | { name: 'ready'; data: DashboardData }
  | { name: 'failed'; message: string };

export default function App() {
  const [stage, setStage] = useState<Stage>({ name: 'loading' });

  const openDashboard = useCallback(async () => {
    try {
      const data = await api<DashboardData>('/dashboard');
      configurePermissions(data.rolePermissions);
      setStage({ name: 'ready', data });
    } catch (error) {
      setStage({ name: 'failed', message: messageOf(error) });
    }
  }, []);

  const start = useCallback(async () => {
    setStage({ name: 'loading' });
    try {
      const { user } = await api<{ user: Account | null }>('/auth/me');
      if (user) await openDashboard();
      else setStage({ name: 'signedOut' });
    } catch (error) {
      setStage({ name: 'failed', message: messageOf(error) });
    }
  }, [openDashboard]);

  useEffect(() => {
    void start();
    const ended = () => window.setTimeout(() => setStage({ name: 'signedOut', notice: 'Your session ended. Sign in again to continue.' }));
    window.addEventListener(SESSION_ENDED, ended);
    return () => window.removeEventListener(SESSION_ENDED, ended);
  }, [start]);

  const signOut = async () => {
    try {
      await api('/auth/logout', {});
      setStage({ name: 'signedOut' });
    } catch (error) {
      setStage({ name: 'failed', message: `You may still be signed in. ${messageOf(error)}` });
    }
  };

  if (stage.name === 'signedOut') return <AuthScreens notice={stage.notice} onSignedIn={() => void openDashboard()} />;
  if (stage.name !== 'ready' || stage.data.db.homes.length === 0) {
    const message = stage.name === 'failed' ? stage.message : stage.name === 'ready'
      ? 'You are not an active member of any home. Ask a Home Owner to add your email address, then try again.' : 'Loading your home';
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-5 p-6 text-center">
        <p role="status" className="text-slate-700 max-w-md">{message}</p>
        {stage.name !== 'loading' && (
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => void start()}>Try again</Button>
            {stage.name === 'ready' && <Button onClick={() => void signOut()}>Sign out</Button>}
          </div>
        )}
      </main>
    );
  }

  return (
    <ShemsProvider key={stage.data.user.id} initial={stage.data}>
      <AppShell onSignOut={signOut}>
        <ModuleRouter />
      </AppShell>
    </ShemsProvider>
  );
}
