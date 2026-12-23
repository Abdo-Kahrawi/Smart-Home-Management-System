import React, { useMemo, useState } from 'react';
import { useShems } from '../../context/ShemsContext';
import { formatCurrency, formatKwh, today } from '../../lib/format';
import { getPermissions } from '../../lib/permissions';
import { EnergyBill } from '../../types/shems';
import { Button, ConfirmDialog, EmptyState, Modal, PageHeader, Panel, StatusText } from '../ui/Primitives';

export function BillingModule() {
  const { db, selectedHome, activeRole, saveRecords } = useShems();
  const perms = getPermissions(activeRole);

  const [selectedBill, setSelectedBill] = useState<EnergyBill | null>(null);
  const [payingBill, setPayingBill] = useState<EnergyBill | null>(null);

  const utility = useMemo(
    () => db.utilityAccounts.find((u) => u.id === selectedHome.utilityAccountId),
    [db.utilityAccounts, selectedHome.utilityAccountId]
  );
  const plan = useMemo(
    () => db.billPlans.find((p) => p.homeId === selectedHome.id),
    [db.billPlans, selectedHome.id]
  );
  const bills = useMemo(
    () => db.energyBills.filter((b) => b.homeId === selectedHome.id),
    [db.energyBills, selectedHome.id]
  );
  const payments = useMemo(
    () => db.payments.filter((p) => p.homeId === selectedHome.id),
    [db.payments, selectedHome.id]
  );

  if (!perms.canViewBilling) {
    return (
      <div>
        <PageHeader
          title="Billing & Tariffs"
          subtitle="Not available for your role in this home."
        />
        <Panel>
          <EmptyState
            title={`Billing access restricted for ${activeRole}`}
            description="Home Owners and Residents can see bills and tariffs."
          />
        </Panel>
      </div>
    );
  }

  const currentBill = bills[0];

  const outstanding = (bill: EnergyBill) => Math.max(0, Math.round((bill.totalUsd - bill.paidUsd) * 100) / 100);

  const recordPayment = async () => {
    if (!payingBill) return;
    const [account, period] = payingBill.id.split('-');
    const key = { utility_account_id: account, period_id: period };
    const numbers = payments.filter((p) => p.billId === payingBill.id).map((p) => Number(p.id.split('-')[2]));
    const saved = await saveRecords('Payment recorded', [
      { type: 'insert', table: 'payment', values: { ...key, payment_id: Math.max(0, ...numbers) + 1, payment_date: today(), amount: outstanding(payingBill), payment_method: 'Cash', transaction_reference: `SHEMS-${payingBill.id}-${Date.now()}`, status: 'Successful' } },
      { type: 'update', table: 'energy_bill', key, values: { status: 'Paid' } },
    ], `Payment recorded for ${payingBill.periodLabel}.`);
    if (saved) {
      setPayingBill(null);
      setSelectedBill(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Billing & Tariffs"
        subtitle="Account, tariff and bills in EGP. Payments recorded here are bookkeeping only; no money moves."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Panel title="Utility account">
          {utility ? (
            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="text-slate-500">Provider</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{utility.providerName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Account Number</dt>
                <dd className="font-mono text-slate-800 mt-0.5">{utility.accountNumber}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Service Address</dt>
                <dd className="text-slate-700 mt-0.5">{utility.serviceAddress}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Contract</dt>
                <dd className="text-slate-800 mt-0.5">{utility.status}, since {utility.contractStart}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs text-slate-500">No utility account linked.</p>
          )}
        </Panel>

        <Panel title="Current tariff plan" className="lg:col-span-2">
          {plan ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <div>
                  <span className="text-sm font-semibold text-slate-900">{plan.planName}</span>
                  <span className="text-slate-400 mx-2">·</span>
                  <span className="font-medium text-teal-700">{plan.rateType}</span>
                </div>
                <span className="text-slate-500 font-mono tabular-nums">
                  Fixed {formatCurrency(plan.fixedMonthlyChargeUsd)}/mo · Tax {plan.taxRatePercent}%
                </span>
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="text-left font-medium px-4 py-2">Period / Tier</th>
                      <th className="text-left font-medium px-4 py-2">Schedule / Range</th>
                      <th className="text-right font-medium px-4 py-2">Rate per kWh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {plan.tiers.map((t) => (
                      <tr key={t.label}>
                        <td className="px-4 py-2 font-medium text-slate-900">{t.label}</td>
                        <td className="px-4 py-2 text-slate-600">{t.windowOrRange}</td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-900">
                          {formatCurrency(t.ratePerKwhUsd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">No tariff plan assigned.</p>
          )}
        </Panel>
      </div>

      {/* Current bill summary bar */}
      {currentBill && (
        <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 mb-6">
          <div className="p-4 border-r lg:border-r-0 border-slate-200">
            <p className="text-xs text-slate-500">Current Period</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{currentBill.periodLabel}</p>
          </div>
          <div className="p-4">
            <p className="text-xs text-slate-500">Total</p>
            <p className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">{formatCurrency(currentBill.totalUsd)}</p>
          </div>
          <div className="p-4 border-r lg:border-r-0 border-slate-200">
            <p className="text-xs text-slate-500">Consumed</p>
            <p className="mt-1 text-sm font-mono tabular-nums text-slate-800">
              {formatKwh(currentBill.consumedKwh)}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-slate-500">Due Date</p>
            <p className="mt-1 text-sm font-mono tabular-nums text-slate-800">{currentBill.dueDate}</p>
          </div>
          <div className="p-4 col-span-2 lg:col-span-1 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <StatusText status={currentBill.status} className="text-sm" />
            </div>
            {currentBill.status !== 'Paid' && (
              <Button
                size="sm"
                variant="primary"
                disabled={!perms.canRecordPayment}
                title={perms.canRecordPayment ? 'Record a payment' : `Restricted for ${activeRole} role`}
                onClick={() => setPayingBill(currentBill)}
              >
                Record payment
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Bills List */}
      <Panel title="Energy Bills" subtitle="Select any bill to view energy cost, tax and fixed charges." noPadding className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Billing Period</th>
                <th className="text-right font-medium px-4 py-2.5">Consumed</th>
                <th className="text-left font-medium px-4 py-2.5">Due Date</th>
                <th className="text-right font-medium px-4 py-2.5">Total</th>
                <th className="text-left font-medium px-4 py-2.5">Status</th>
                <th className="text-right font-medium px-5 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bills.map((bill) => (
                <tr key={bill.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-medium text-slate-900">{bill.periodLabel}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-slate-700">{formatKwh(bill.consumedKwh)}</td>
                  <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-600">{bill.dueDate}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-xs font-semibold text-slate-900">{formatCurrency(bill.totalUsd)}</td>
                  <td className="px-4 py-3 text-xs"><StatusText status={bill.status} /></td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedBill(bill)}
                      className="text-xs font-medium text-teal-700 hover:underline mr-3"
                    >
                      View Detail
                    </button>
                    {bill.status !== 'Paid' && perms.canRecordPayment && (
                      <button
                        type="button"
                        onClick={() => setPayingBill(bill)}
                        className="text-xs font-medium text-slate-700 hover:underline"
                      >
                        Record payment
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Payment Ledger */}
      <Panel title="Payments" noPadding>
        {payments.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No payments for this home yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Paid At</th>
                  <th className="text-left font-medium px-4 py-2.5">Reference</th>
                  <th className="text-left font-medium px-4 py-2.5">Method</th>
                  <th className="text-left font-medium px-4 py-2.5">Status</th>
                  <th className="text-right font-medium px-5 py-2.5">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-2.5 font-mono tabular-nums text-slate-600">{p.paidAt}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-800">{p.reference}</td>
                    <td className="px-4 py-2.5 text-slate-600">{p.method}</td>
                    <td className="px-4 py-2.5"><StatusText status={p.status} /></td>
                    <td className="px-5 py-2.5 text-right font-mono tabular-nums font-medium text-slate-900">{formatCurrency(p.amountUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Bill Detail Modal */}
      <Modal
        open={Boolean(selectedBill)}
        onClose={() => setSelectedBill(null)}
        title={selectedBill?.periodLabel ?? 'Bill Detail'}
        subtitle={selectedBill ? `${selectedBill.periodStart} to ${selectedBill.periodEnd} · Due ${selectedBill.dueDate}` : undefined}
      >
        {selectedBill && (
          <div className="space-y-4 text-sm">
            <dl className="divide-y divide-slate-100 border border-slate-200 rounded-md">
              <div className="px-4 py-2.5 flex justify-between">
                <dt className="text-slate-600">Energy Cost ({formatKwh(selectedBill.consumedKwh)})</dt>
                <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(selectedBill.energyCostUsd)}</dd>
              </div>
              <div className="px-4 py-2.5 flex justify-between">
                <dt className="text-slate-600">Fixed Monthly Charges</dt>
                <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(selectedBill.fixedChargesUsd)}</dd>
              </div>
              <div className="px-4 py-2.5 flex justify-between">
                <dt className="text-slate-600">Tax</dt>
                <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(selectedBill.taxUsd)}</dd>
              </div>
              <div className="px-4 py-3 flex justify-between bg-slate-50 font-semibold">
                <dt className="text-slate-900">Total{selectedBill.paidUsd > 0 && ` (${formatCurrency(selectedBill.paidUsd)} paid)`}</dt>
                <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(selectedBill.totalUsd)}</dd>
              </div>
            </dl>
            <div className="flex items-center justify-between pt-2">
              <StatusText status={selectedBill.status} className="text-xs" />
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setSelectedBill(null)}>Close</Button>
                {selectedBill.status !== 'Paid' && perms.canRecordPayment && (
                  <Button variant="primary" onClick={() => setPayingBill(selectedBill)}>Record payment</Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(payingBill)}
        title="Record payment?"
        message={payingBill ? `This records a cash payment of ${formatCurrency(outstanding(payingBill))} and marks ${payingBill.periodLabel} as paid. No real payment is made.` : ''}
        confirmLabel="Record payment"
        onCancel={() => setPayingBill(null)}
        onConfirm={recordPayment}
      />
    </div>
  );
}
