import React from 'react';
import { AppShell } from './components/layout/AppShell';
import { AlertsModule } from './components/modules/AlertsModule';
import { AuditModule } from './components/modules/AuditModule';
import { AutomationsModule } from './components/modules/AutomationsModule';
import { BillingModule } from './components/modules/BillingModule';
import { DevicesModule } from './components/modules/DevicesModule';
import { EnergyModule } from './components/modules/EnergyModule';
import { HomesModule } from './components/modules/HomesModule';
import { MaintenanceModule } from './components/modules/MaintenanceModule';
import { MembersModule } from './components/modules/MembersModule';
import { OverviewModule } from './components/modules/OverviewModule';
import { SchedulesScenesModule } from './components/modules/SchedulesScenesModule';
import { SolarModule } from './components/modules/SolarModule';
import { ShemsProvider, useShems } from './context/ShemsContext';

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
    default:
      return <OverviewModule />;
  }
}

export default function App() {
  return (
    <ShemsProvider>
      <AppShell>
        <ModuleRouter />
      </AppShell>
    </ShemsProvider>
  );
}
